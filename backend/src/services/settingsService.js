import mongoose from 'mongoose';

// App settings kept in the database (the "settings" collection), so the
// deployed server can use them without extra environment variables.
// The email settings are one document with _id 'email', either
//   { scriptUrl, secret, mailFrom }  Gmail through Apps Script (npm run set-gmail)
//   { brevoApiKey, mailFrom }        Brevo's email API (npm run set-email)

const CACHE_MS = 60 * 1000;
let cached = null;
let cachedAt = 0;

function settings() {
  return mongoose.connection.collection('settings');
}

// Returns the saved email settings or null. Cached for a minute so every email
// does not need a database read.
export async function getEmailSettings() {
  if (mongoose.connection.readyState !== 1) {
    return null;
  }
  if (Date.now() - cachedAt < CACHE_MS) {
    return cached;
  }
  const doc = await settings().findOne({ _id: 'email' });
  if (doc?.scriptUrl) {
    cached = { scriptUrl: doc.scriptUrl, secret: doc.secret, mailFrom: doc.mailFrom };
  } else if (doc?.brevoApiKey) {
    cached = { brevoApiKey: doc.brevoApiKey, mailFrom: doc.mailFrom };
  } else {
    cached = null;
  }
  cachedAt = Date.now();
  return cached;
}

// Replaces the saved email settings, so switching between Gmail and Brevo
// leaves no old values behind.
export async function saveEmailSettings(values) {
  await settings().replaceOne(
    { _id: 'email' },
    { _id: 'email', ...values, updatedAt: new Date() },
    { upsert: true },
  );
  cachedAt = 0;
}
