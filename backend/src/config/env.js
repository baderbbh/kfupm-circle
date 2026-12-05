import 'dotenv/config';

// All environment settings are read here once, so the rest of the code
// imports them from this file instead of reading process.env directly.
const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5001,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI,

  // Sign-in tokens
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',

  // Email verification codes and password reset links
  verificationCodeMinutes: Number(process.env.VERIFICATION_CODE_MINUTES) || 15,
  passwordResetMinutes: Number(process.env.PASSWORD_RESET_MINUTES) || 30,
};

env.isProduction = env.nodeEnv === 'production';
env.isTest = env.nodeEnv === 'test';

// The server must never sign tokens with a guessable secret in production.
if (!env.jwtSecret) {
  if (env.isProduction) {
    throw new Error('JWT_SECRET is missing. Add it to backend/.env.');
  }
  env.jwtSecret = 'development-only-secret-change-me';
  if (!env.isTest) {
    console.warn('JWT_SECRET is not set. Using a development-only secret.');
  }
}

export default env;
