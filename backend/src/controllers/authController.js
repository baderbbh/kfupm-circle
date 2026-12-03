import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import {
  hashPassword,
  verifyPassword,
  generateVerificationCode,
  hashCode,
  codesMatch,
} from '../utils/password.js';
import { signToken, revokeToken } from '../utils/token.js';
import { toAccount, toProfile } from '../utils/serializers.js';
import { createUser, findUserByEmail, verifyUser } from '../services/userService.js';
import { getProfile } from '../services/profileService.js';
import { findUserWithSecrets, setVerificationCode } from '../services/authService.js';

// Creates a new verification code for the user and "sends" it.
// There is no email service yet, so the code is printed in the server
// console, and outside production it is also returned in the response so
// the front end and Postman can use it.
async function issueVerificationCode(user) {
  const code = generateVerificationCode();
  const expiresAt = new Date(Date.now() + env.verificationCodeMinutes * 60 * 1000);
  await setVerificationCode(user._id, hashCode(code), expiresAt);

  if (!env.isProduction && !env.isTest) {
    console.log(`Verification code for ${user.email}: ${code}`);
  }

  const verification = { expiresAt };
  if (!env.isProduction) {
    verification.devCode = code;
  }
  return verification;
}

// POST /api/auth/signup
export async function signup(req, res) {
  const { name, email, password } = req.validated.body;

  if (await findUserByEmail(email)) {
    throw ApiError.conflict('This email is already registered');
  }

  const user = await createUser({ name, email, passwordHash: await hashPassword(password) });
  const verification = await issueVerificationCode(user);

  sendCreated(res, {
    message: 'Account created. Enter the verification code sent to your email',
    data: { user: toAccount(user), verification },
  });
}

// POST /api/auth/verify-email
export async function verifyEmail(req, res) {
  const { email, code } = req.validated.body;
  const user = await findUserWithSecrets(email);

  if (!user) {
    throw new ApiError(400, 'The email or code is not correct', 'INVALID_CODE');
  }
  if (user.isVerified) {
    throw ApiError.conflict('This email is already verified');
  }
  if (!user.verificationExpiresAt || user.verificationExpiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'This code has expired. Request a new code', 'CODE_EXPIRED');
  }
  if (!codesMatch(code, user.verificationCodeHash)) {
    throw new ApiError(400, 'The email or code is not correct', 'INVALID_CODE');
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
    verification = await issueVerificationCode(user);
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
    throw new ApiError(401, 'The email or password is not correct', 'INVALID_CREDENTIALS');
  }
  if (user.accountStatus === 'suspended') {
    throw new ApiError(403, 'This account is suspended', 'ACCOUNT_SUSPENDED');
  }
  if (!user.isVerified) {
    throw new ApiError(403, 'Verify your email before signing in', 'EMAIL_NOT_VERIFIED');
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
