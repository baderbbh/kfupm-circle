import mongoose from 'mongoose';

// App settings kept in the database (the "settings" collection), so the
// deployed server can use them without extra environment variables.
// The email settings are one document: { _id: 'email', brevoApiKey, mailFrom }.
// Save them with: npm run set-email -- <brevo-api-key> <sender-email>

const CACHE_MS = 60 * 1000;
let cached = null;
let cachedAt = 0;

function settings() {
  return mongoose.connection.collection('settings');
}

// Returns { brevoApiKey, mailFrom } or null. Cached for a minute so every email
// does not need a database read.
export async function getEmailSettings() {
  if (mongoose.connection.readyState !== 1) {
    return null;
  }
  if (Date.now() - cachedAt < CACHE_MS) {
    return cached;
  }
  const doc = await settings().findOne({ _id: 'email' });
  cached = doc?.brevoApiKey ? { brevoApiKey: doc.brevoApiKey, mailFrom: doc.mailFrom } : null;
  cachedAt = Date.now();
  return cached;
}

export async function saveEmailSettings({ brevoApiKey, mailFrom }) {
  await settings().updateOne(
    { _id: 'email' },
    { $set: { brevoApiKey, mailFrom, updatedAt: new Date() } },
    { upsert: true },
  );
  cachedAt = 0;
}
