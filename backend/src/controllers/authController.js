import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import {
  hashPassword,
  verifyPassword,
  generateVerificationCode,
  generateResetToken,
  hashCode,
  codesMatch,
} from '../utils/password.js';
import { signToken, revokeToken } from '../utils/token.js';
import { toAccount, toProfile } from '../utils/serializers.js';
import { createUser, findUserByEmail, verifyUser } from '../services/userService.js';
import { getProfile } from '../services/profileService.js';
import {
  findUserWithSecrets,
  setVerificationCode,
  setPasswordResetCode,
  setPasswordHash,
} from '../services/authService.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../utils/mailer.js';

// The reset link should open the site the request came from. Only origins
// allowed by CORS (CLIENT_ORIGIN) are trusted; anything else gets FRONTEND_URL.
const allowedOrigins = env.clientOrigin.split(',').map((origin) => origin.trim().replace(/\/+$/, ''));
function frontendUrlFor(req) {
  const origin = req.get('origin');
  return origin && allowedOrigins.includes(origin) ? origin : env.frontendUrl;
}

const EMAIL_FAILED = 'We could not send the email right now. Please try again in a few minutes';

// Sends an email and reports whether it worked, so one failed email does not
// crash the request. The error is logged for the server owner.
async function trySend(send) {
  try {
    await send();
    return true;
  } catch (error) {
    console.error('Email could not be sent:', error.message);
    return false;
  }
}

// Creates a new verification code and emails it to the user. Outside
// production the code is also returned in the response, so the front end,
// Postman, and the smoke test can use it without opening an inbox.
async function issueVerificationCode(user) {
  const code = generateVerificationCode();
  const expiresAt = new Date(Date.now() + env.verificationCodeMinutes * 60 * 1000);
  await setVerificationCode(user._id, hashCode(code), expiresAt);

  const emailSent = await trySend(() => sendVerificationEmail(user, code));

  const verification = { expiresAt };
  if (!env.isProduction) {
    verification.devCode = code;
  }
  return { verification, emailSent };
}

// POST /api/auth/signup
export async function signup(req, res) {
  const { name, email, password } = req.validated.body;

  if (await findUserByEmail(email)) {
    throw ApiError.conflict('This email is already registered');
  }

  const user = await createUser({ name, email, passwordHash: await hashPassword(password) });
  const { verification, emailSent } = await issueVerificationCode(user);

  // The account exists either way; if the email failed, the student can use
  // "Resend code" once the email service is back.
  sendCreated(res, {
    message: emailSent
      ? 'Account created. Enter the verification code sent to your email'
      : 'Account created, but we could not send the verification email. Use "Resend code" to try again',
    data: { user: toAccount(user), verification },
  });
}

// POST /api/auth/verify
export async function verifyEmail(req, res) {
  const { email, code } = req.validated.body;
  const user = await findUserWithSecrets(email);

  if (!user) {
    throw new ApiError(400, 'The email or code is not correct');
  }
  if (user.isVerified) {
    throw ApiError.conflict('This email is already verified');
  }
  if (!user.verificationExpiresAt || user.verificationExpiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'This code has expired. Request a new code');
  }
  if (!codesMatch(code, user.verificationCodeHash)) {
    throw new ApiError(400, 'The email or code is not correct');
  }

  const verifiedUser = await verifyUser(user._id);

  sendSuccess(res, {
    message: 'Email verified',
    data: { token: signToken(verifiedUser), user: toAccount(verifiedUser), hasProfile: false },
  });
}

// POST /api/auth/resend-code
// Replies the same way whether or not the email exists, so it cannot be
// used to check which emails are registered.
export async function resendCode(req, res) {
  const { email } = req.validated.body;
  const user = await findUserByEmail(email);

  let verification;
  if (user && !user.isVerified && user.accountStatus === 'active') {
    const issued = await issueVerificationCode(user);
    if (!issued.emailSent) {
      throw ApiError.internal(EMAIL_FAILED);
    }
    verification = issued.verification;
  }

  sendSuccess(res, {
    message: 'If this email is waiting for verification, a new code has been sent',
    data: verification && !env.isProduction ? { verification } : null,
  });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.validated.body;
  const user = await findUserWithSecrets(email);

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError(401, 'The email or password is not correct');
  }
  if (user.accountStatus === 'suspended') {
    throw new ApiError(403, 'This account is suspended');
  }
  if (!user.isVerified) {
    throw new ApiError(403, 'Verify your email before signing in');
  }

  const profile = await getProfile(user._id);

  sendSuccess(res, {
    message: 'Signed in',
    data: { token: signToken(user), user: toAccount(user), hasProfile: Boolean(profile) },
  });
}

// POST /api/auth/logout
export async function logout(req, res) {
  revokeToken(req.auth);
  sendSuccess(res, { message: 'Signed out' });
}

// GET /api/auth/me
export async function me(req, res) {
  const profile = await getProfile(req.user._id);
  sendSuccess(res, { data: { user: toAccount(req.user), profile: toProfile(profile) } });
}

// POST /api/auth/forgot-password
// Emails a password reset link that stays valid for PASSWORD_RESET_MINUTES.
// Outside production the token is also returned in the response.
// Replies the same way whether or not the email exists.
export async function forgotPassword(req, res) {
  const { email } = req.validated.body;
  const user = await findUserByEmail(email);

  let reset = null;
  if (user && user.accountStatus === 'active') {
    const token = generateResetToken();
    const expiresAt = new Date(Date.now() + env.passwordResetMinutes * 60 * 1000);
    await setPasswordResetCode(user._id, hashCode(token), expiresAt);

    if (!(await trySend(() => sendPasswordResetEmail(user, token, frontendUrlFor(req))))) {
      throw ApiError.internal(EMAIL_FAILED);
    }
    if (!env.isProduction) {
      reset = { expiresAt, devToken: token };
    }
  }

  sendSuccess(res, {
    message: 'If an account exists for this email, a password reset link has been sent',
    data: reset,
  });
}

// POST /api/auth/reset-password
export async function resetPassword(req, res) {
  const { email, token, password } = req.validated.body;
  const user = await findUserWithSecrets(email);

  if (!user || !codesMatch(token, user.passwordResetCodeHash)) {
    throw ApiError.badRequest('This reset link is not valid');
  }
  if (!user.passwordResetExpiresAt || user.passwordResetExpiresAt.getTime() < Date.now()) {
    throw ApiError.badRequest('This reset link has expired. Request a new one');
  }
  if (user.accountStatus === 'suspended') {
    throw ApiError.forbidden('This account is suspended');
  }

  await setPasswordHash(user._id, await hashPassword(password));

  // Opening the reset link proves the student owns the email.
  if (!user.isVerified) {
    await verifyUser(user._id);
  }

  sendSuccess(res, { message: 'Password updated. You can now sign in with your new password' });
}
