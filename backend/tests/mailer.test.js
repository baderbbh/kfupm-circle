import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
const { brevoTransport, parseAddress } = await import('../src/utils/mailer.js');

test('sender address parsing', () => {
  assert.deepEqual(parseAddress('KFUPM Circle <circle@example.com>'), { name: 'KFUPM Circle', email: 'circle@example.com' });
  assert.deepEqual(parseAddress('"Circle Team" <team@example.com>'), { name: 'Circle Team', email: 'team@example.com' });
  assert.deepEqual(parseAddress('circle@example.com'), { name: 'KFUPM Circle', email: 'circle@example.com' });
});

test('Brevo API transport sends the email over HTTPS', async () => {
  const calls = [];
  const fakeFetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 201, json: async () => ({ messageId: '<id@brevo>' }) };
  };

  const result = await brevoTransport('test-key', fakeFetch).sendMail({
    from: 'KFUPM Circle <circle@example.com>',
    to: 'student@kfupm.edu.sa',
    subject: 'Your KFUPM Circle verification code',
    text: 'Your code is 123456',
    html: '<p>123456</p>',
  });

  assert.equal(result.messageId, '<id@brevo>');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers['api-key'], 'test-key');
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    sender: { name: 'KFUPM Circle', email: 'circle@example.com' },
    to: [{ email: 'student@kfupm.edu.sa' }],
    subject: 'Your KFUPM Circle verification code',
    textContent: 'Your code is 123456',
    htmlContent: '<p>123456</p>',
  });
});

test('Brevo API errors are reported', async () => {
  const fakeFetch = async () => ({ ok: false, status: 401, json: async () => ({ message: 'Key not found' }) });
  await assert.rejects(
    brevoTransport('wrong-key', fakeFetch).sendMail({ from: 'a@example.com', to: 'b@kfupm.edu.sa', subject: 's', text: 't', html: 'h' }),
    /Brevo returned 401: Key not found/,
  );
});

test('emails use the Gmail script saved in the database', async () => {
  const { mock } = await import('node:test');
  mock.module(new URL('../src/services/settingsService.js', import.meta.url).href, {
    namedExports: { getEmailSettings: async () => ({ scriptUrl: 'https://script.google.com/macros/s/x/exec', secret: 'db-secret', mailFrom: 'KFUPM Circle <kfupmcircle@gmail.com>' }) },
  });
  const mailer = await import(`../src/utils/mailer.js?gmail-settings`);
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  };
  try {
    await mailer.sendVerificationEmail({ name: 'Sara', email: 'sara@kfupm.edu.sa' }, '654321');
  } finally {
    globalThis.fetch = realFetch;
    mock.reset();
  }
  assert.equal(calls[0].url, 'https://script.google.com/macros/s/x/exec');
  const sent = JSON.parse(calls[0].options.body);
  assert.equal(sent.secret, 'db-secret');
  assert.equal(sent.to, 'sara@kfupm.edu.sa');
  assert.ok(sent.text.includes('654321'));
});

test('emails use the Brevo key saved in the database', async () => {
  const { mock } = await import('node:test');
  mock.module(new URL('../src/services/settingsService.js', import.meta.url).href, {
    namedExports: { getEmailSettings: async () => ({ brevoApiKey: 'db-key', mailFrom: 'KFUPM Circle <circle@example.com>' }) },
  });
  const mailer = await import(`../src/utils/mailer.js?db-settings`);

  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 201, json: async () => ({ messageId: '<id@brevo>' }) };
  };
  try {
    await mailer.sendPasswordResetEmail({ name: 'Sara', email: 'sara@kfupm.edu.sa' }, 'abc123', 'https://kfupm-circle.onrender.com');
  } finally {
    globalThis.fetch = realFetch;
  }

  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.headers['api-key'], 'db-key');
  const sent = JSON.parse(calls[0].options.body);
  assert.deepEqual(sent.sender, { name: 'KFUPM Circle', email: 'circle@example.com' });
  assert.deepEqual(sent.to, [{ email: 'sara@kfupm.edu.sa' }]);
  assert.ok(sent.textContent.includes('https://kfupm-circle.onrender.com/?email=sara%40kfupm.edu.sa&token=abc123'));
});

test('Gmail Apps Script transport', async () => {
  const { appsScriptTransport } = await import('../src/utils/mailer.js');
  const calls = [];
  const okFetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  };
  const url = 'https://script.google.com/macros/s/abc/exec';
  await appsScriptTransport(url, 's3cret', okFetch).sendMail({
    from: 'KFUPM Circle <kfupmcircle@gmail.com>', to: 'student@kfupm.edu.sa', subject: 'Code', text: '123456', html: '<p>123456</p>',
  });
  assert.equal(calls[0].url, url);
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    secret: 's3cret', to: 'student@kfupm.edu.sa', subject: 'Code', text: '123456', html: '<p>123456</p>', name: 'KFUPM Circle',
  });

  // the script answers 200 with ok: false when something is wrong
  const refused = async () => ({ ok: true, status: 200, json: async () => ({ ok: false, error: 'Wrong secret' }) });
  await assert.rejects(
    appsScriptTransport(url, 'bad', refused).sendMail({ from: 'a', to: 'b@kfupm.edu.sa', subject: 's', text: 't' }),
    /Gmail script failed: Wrong secret/,
  );
});
