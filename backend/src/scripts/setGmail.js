// Saves the Gmail (Apps Script) email settings in the database, so the
// deployed server sends verification codes and reset links from the project's
// Gmail account. It checks the script, sends a test email, then saves.
//
//   npm run set-gmail -- <web-app-url> <secret> [test-email]
//
// The test email goes to test-email if given (use a KFUPM address to check
// the university accepts it), otherwise to the Gmail account itself.
// See apps-script/Code.gs for how to create the web app.
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import { saveEmailSettings } from '../services/settingsService.js';
import { appsScriptTransport } from '../utils/mailer.js';

const [scriptUrl, secret, testEmail] = process.argv.slice(2);

if (!scriptUrl || !secret || !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(scriptUrl)) {
  console.error('Usage: npm run set-gmail -- <web-app-url> <secret> [test-email]');
  console.error('The web app URL looks like https://script.google.com/macros/s/.../exec');
  process.exit(1);
}

async function ping() {
  const response = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ secret, action: 'ping' }),
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  const body = await response.json().catch(() => null);
  if (!body) {
    throw new Error('The URL did not answer like the KFUPM Circle script. Check that it is the web app URL and that access is set to Anyone.');
  }
  if (!body.ok) {
    throw new Error(`The script answered: ${body.error}`);
  }
  return body;
}

try {
  const info = await ping();
  console.log(`Script works. It sends from ${info.email} (${info.remaining} emails left today).`);

  const mailFrom = `KFUPM Circle <${info.email}>`;
  const to = testEmail || info.email;
  await appsScriptTransport(scriptUrl, secret).sendMail({
    from: mailFrom,
    to,
    subject: 'KFUPM Circle email is working',
    text: 'This test email confirms that KFUPM Circle can send verification codes and password reset links.',
    html: '<p>This test email confirms that KFUPM Circle can send verification codes and password reset links.</p>',
  });
  console.log(`Test email sent to ${to}.`);

  await connectDB();
  await saveEmailSettings({ scriptUrl, secret, mailFrom });
  console.log('Email settings saved in the database. The deployed server uses them within a minute.');
} catch (error) {
  console.error(`Email settings were not saved: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
