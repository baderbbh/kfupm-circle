// Saves the Brevo email settings in the database, so the deployed server can
// send verification codes and reset links without extra environment variables.
// It checks the key and the sender with Brevo first, then sends a test email.
//
//   npm run set-email -- <brevo-api-key> <sender-email>
//
// The sender must be verified in Brevo (Senders, Domains & Dedicated IPs).
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import { saveEmailSettings } from '../services/settingsService.js';
import { brevoTransport } from '../utils/mailer.js';

const [apiKey, senderEmail] = process.argv.slice(2);

if (!apiKey || !senderEmail || !senderEmail.includes('@')) {
  console.error('Usage: npm run set-email -- <brevo-api-key> <sender-email>');
  process.exit(1);
}

async function brevo(path) {
  const response = await fetch(`https://api.brevo.com/v3${path}`, {
    headers: { 'api-key': apiKey, accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Brevo returned ${response.status}: ${body.message || 'unknown error'}`);
  }
  return body;
}

try {
  const account = await brevo('/account');
  console.log(`Brevo key works (account: ${account.email}).`);

  const { senders = [] } = await brevo('/senders');
  const sender = senders.find((s) => s.email.toLowerCase() === senderEmail.toLowerCase());
  if (!sender) {
    throw new Error(`${senderEmail} is not a sender in Brevo. Add and verify it under Senders, Domains & Dedicated IPs.`);
  }
  if (sender.active === false) {
    throw new Error(`${senderEmail} is not verified yet. Click the link Brevo emailed to it, then run this again.`);
  }

  const mailFrom = `KFUPM Circle <${sender.email}>`;
  await brevoTransport(apiKey).sendMail({
    from: mailFrom,
    to: sender.email,
    subject: 'KFUPM Circle email is working',
    text: 'This test email confirms that KFUPM Circle can send verification codes and password reset links.',
    html: '<p>This test email confirms that KFUPM Circle can send verification codes and password reset links.</p>',
  });
  console.log(`Test email sent to ${sender.email}.`);

  await connectDB();
  await saveEmailSettings({ brevoApiKey: apiKey, mailFrom });
  console.log('Email settings saved in the database. The deployed server uses them within a minute.');
} catch (error) {
  console.error(`Email settings were not saved: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
