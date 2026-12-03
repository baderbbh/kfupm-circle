import User from '../models/User.js';

// Database operations the auth routes need on top of userService.js.
// passwordHash and the code hashes are hidden by default (select: false),
// so these functions ask for them explicitly.

// find a user together with the password and verification hashes
async function findUserWithSecrets(email) {
  return await User.findOne({ email: email.toLowerCase().trim() })
    .select('+passwordHash +verificationCodeHash')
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

// set a new password, used by the demo account script
async function setPasswordHash(userId, passwordHash) {
  return await User.findByIdAndUpdate(
    userId,
    { $set: { passwordHash } },
    { returnDocument: 'after', runValidators: true },
  ).exec();
}

export { findUserWithSecrets, setVerificationCode, setPasswordHash };
