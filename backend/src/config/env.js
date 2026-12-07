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

  // Sending emails. The server uses the first of these that is set:
  // 1. BREVO_API_KEY: Brevo's email API over HTTPS (works on hosts that block
  //    SMTP ports, such as Render's free plan).
  // 2. SMTP_HOST: any SMTP provider (Gmail, Brevo, ...).
  // 3. The settings saved in the database with "npm run set-gmail" (Gmail
  //    through Apps Script) or "npm run set-email" (Brevo). This is what the
  //    deployed server uses, so no extra variables are needed there.
  // With none of them, codes and reset links are printed in the console.
  brevoApiKey: process.env.BREVO_API_KEY,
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

env.emailEnabled = Boolean(env.brevoApiKey || env.smtp.host);

export default env;
