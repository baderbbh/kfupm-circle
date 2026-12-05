import User from '../models/User.js';

// Database operations the auth routes need on top of userService.js.
// passwordHash and the code hashes are hidden by default (select: false),
// so these functions ask for them explicitly.

// find a user together with the password, verification, and reset hashes
async function findUserWithSecrets(email) {
  return await User.findOne({ email: email.toLowerCase().trim() })
    .select('+passwordHash +verificationCodeHash +passwordResetCodeHash')
    .exec();
}

// save a new email verification code
async function setVerificationCode(userId, codeHash, expiresAt) {
  return await User.findByIdAndUpdate(
    userId,
    { $set: { verificationCodeHash: codeHash, verificationExpiresAt: expiresAt } },
    { returnDocument: 'after', runValidators: true },
  ).exec();
}

// save a new password reset code
async function setPasswordResetCode(userId, codeHash, expiresAt) {
  return await User.findByIdAndUpdate(
    userId,
    { $set: { passwordResetCodeHash: codeHash, passwordResetExpiresAt: expiresAt } },
    { returnDocument: 'after', runValidators: true },
  ).exec();
}

// set a new password and clear any password reset code
async function setPasswordHash(userId, passwordHash) {
  return await User.findByIdAndUpdate(
    userId,
    {
      $set: { passwordHash },
      $unset: { passwordResetCodeHash: 1, passwordResetExpiresAt: 1 },
    },
    { returnDocument: 'after', runValidators: true },
  ).exec();
}

export { findUserWithSecrets, setVerificationCode, setPasswordResetCode, setPasswordHash };
