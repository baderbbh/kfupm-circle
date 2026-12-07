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

  // Sending emails over SMTP (Gmail, Brevo, or any SMTP provider).
  // Without SMTP_HOST, codes and reset links are printed in the console instead.
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  mailFrom: process.env.MAIL_FROM || process.env.SMTP_USER,

  // Front-end address used in password reset links
  frontendUrl: process.env.FRONTEND_URL,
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

// Password reset links open the front end (first CLIENT_ORIGIN by default).
env.frontendUrl = (env.frontendUrl || env.clientOrigin.split(',')[0]).trim().replace(/\/+$/, '');

// Accounts cannot be verified in production without sending emails.
env.emailEnabled = Boolean(env.smtp.host);
if (env.isProduction) {
  const missing = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'].filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`${missing.join(', ')} missing. Add the SMTP settings to backend/.env so emails can be sent.`);
  }
}

export default env;
