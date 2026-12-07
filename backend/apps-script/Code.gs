// KFUPM Circle email sender (Google Apps Script).
//
// Sends the verification and password reset emails from the project's Gmail
// account over HTTPS. University mail filters accept these because they come
// from Gmail itself, and Render's free plan allows HTTPS (it blocks SMTP).
//
// Setup (once), signed in as the project's Gmail account:
// 1. Open script.google.com, create a project, and paste this file.
// 2. Replace CHANGE_ME below with a long random secret.
// 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
// 4. Allow the permissions Google asks for, and copy the web app URL.
// 5. In backend/, run: npm run set-gmail -- <web-app-url> <secret> <your-email>
//
// Gmail allows about 100 emails a day from a free account.

const SECRET = 'CHANGE_ME';

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (error) {
    return reply({ ok: false, error: 'Invalid JSON' });
  }

  if (SECRET === 'CHANGE_ME' || body.secret !== SECRET) {
    return reply({ ok: false, error: 'Wrong secret' });
  }

  // Used by "npm run set-gmail" to check the script before saving it.
  if (body.action === 'ping') {
    return reply({
      ok: true,
      email: Session.getEffectiveUser().getEmail(),
      remaining: MailApp.getRemainingDailyQuota(),
    });
  }

  if (!body.to || !body.subject || !body.text) {
    return reply({ ok: false, error: 'to, subject, and text are required' });
  }

  try {
    MailApp.sendEmail({
      to: body.to,
      subject: body.subject,
      body: body.text,
      htmlBody: body.html || undefined,
      name: body.name || 'KFUPM Circle',
    });
  } catch (error) {
    return reply({ ok: false, error: String(error && error.message ? error.message : error) });
  }
  return reply({ ok: true });
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
