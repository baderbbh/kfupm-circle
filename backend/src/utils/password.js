import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

// Passwords are stored only as bcrypt hashes, never as plain text.
export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

// Returns false instead of throwing when the stored value is not a bcrypt
// hash (for example the disabled seed accounts).
export async function verifyPassword(password, passwordHash) {
  if (!passwordHash || !passwordHash.startsWith('$2')) {
    return false;
  }
  try {
    return await bcrypt.compare(password, passwordHash);
  } catch {
    return false;
  }
}

// Six-digit email verification code, e.g. "482913"
export function generateVerificationCode() {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

// Random token for password reset links (64 hex characters)
export function generateResetToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Verification codes and reset tokens are short-lived, so a fast SHA-256 hash is enough.
export function hashCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

// Compares two hashes in constant time.
export function codesMatch(code, codeHash) {
  if (!codeHash) {
    return false;
  }
  const a = Buffer.from(hashCode(code));
  const b = Buffer.from(codeHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
