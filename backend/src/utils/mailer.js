import nodemailer from 'nodemailer';
import env from '../config/env.js';
import { getEmailSettings } from '../services/settingsService.js';

// Sends the account emails over HTTPS, either through a Google Apps Script
// that sends from the project's Gmail account (see apps-script/Code.gs) or
// through Brevo's email API, or over SMTP. Many free hosts, including Render,
// block SMTP ports, so the HTTPS options are the ones that work there.
// University mail filters drop Brevo's shared sender address, so Gmail through
// Apps Script is the recommended option. See config/env.js for the order.
// With no settings (local development), nothing is sent and the code or link
// is printed in the server console instead.

// Splits "KFUPM Circle <name@example.com>" into a name and an address.
export function parseAddress(value) {
  const match = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(value || '');
  if (match) {
    return { name: match[1].trim() || 'KFUPM Circle', email: match[2].trim() };
  }
  return { name: 'KFUPM Circle', email: String(value || '').trim() };
}

// Sends through Brevo's transactional email API (POST /v3/smtp/email).
export function brevoTransport(apiKey, fetchImpl = fetch) {
  return {
    async sendMail({ from, to, subject, text, html }) {
      const response = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          sender: parseAddress(from),
          to: [{ email: to }],
          subject,
          textContent: text,
          htmlContent: html,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(`Brevo returned ${response.status}: ${body.message || 'unknown error'}`);
      }
      return body;
    },
  };
}

// Sends through the Google Apps Script web app in apps-script/Code.gs, which
// sends the email from the Gmail account that deployed it. The secret stops
// anyone else from using the script.
export function appsScriptTransport(url, secret, fetchImpl = fetch) {
  return {
    async sendMail({ from, to, subject, text, html }) {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ secret, to, subject, text, html, name: parseAddress(from).name }),
        redirect: 'follow',
        signal: AbortSignal.timeout(20000),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.ok) {
        throw new Error(`Gmail script failed: ${body.error || `status ${response.status}`}`);
      }
      return body;
    },
  };
}

function smtpTransport() {
  // Port 465 uses TLS from the start; other ports (587) upgrade with STARTTLS.
  return nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    connectionTimeout: 15000,
  });
}

// Fixed transport from the environment, if any.
let fixedTransport = null;
if (env.brevoApiKey) {
  fixedTransport = brevoTransport(env.brevoApiKey);
} else if (env.smtp.host) {
  fixedTransport = smtpTransport();
}

// Picks the transport and sender for the next email.
async function resolveSender() {
  if (fixedTransport) {
    return { transport: fixedTransport, from: env.mailFrom };
  }
  const saved = await getEmailSettings();
  const from = env.mailFrom || saved?.mailFrom || 'KFUPM Circle';
  if (saved?.scriptUrl) {
    return { transport: appsScriptTransport(saved.scriptUrl, saved.secret), from };
  }
  if (saved?.brevoApiKey) {
    return { transport: brevoTransport(saved.brevoApiKey), from };
  }
  return null;
}

// Lets the automated tests swap in Nodemailer's JSON transport, which builds
// the email without sending it.
export function useTransport(newTransport) {
  fixedTransport = newTransport;
}

async function sendEmail({ to, subject, text, html }, consoleNote) {
  const sender = await resolveSender();
  if (!sender) {
    if (env.isProduction) {
      throw new Error('Email is not set up. Run "npm run set-gmail" to save the email settings.');
    }
    if (!env.isTest) {
      console.log(`[email not sent: email is not set up] ${consoleNote}`);
    }
    return null;
  }
  return sender.transport.sendMail({ from: sender.from, to, subject, text, html });
}

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);

function layout(name, body) {
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#1f2937">
  <h2 style="color:#00704a">KFUPM Circle</h2>
  <p>Hi ${escape(name)},</p>
  ${body}
  <p style="color:#6b7280;font-size:13px">If you did not ask for this, you can ignore this email.</p>
</div>`;
}

export async function sendVerificationEmail(user, code) {
  const minutes = env.verificationCodeMinutes;
  return sendEmail(
    {
      to: user.email,
      subject: 'Your KFUPM Circle verification code',
      text: `Hi ${user.name},\n\nYour KFUPM Circle verification code is ${code}. `
        + `It expires in ${minutes} minutes.\n\nIf you did not create an account, you can ignore this email.`,
      html: layout(user.name, `<p>Your verification code is:</p>
  <p style="font-size:28px;font-weight:bold;letter-spacing:6px">${escape(code)}</p>
  <p>It expires in ${minutes} minutes.</p>`),
    },
    `Verification code for ${user.email}: ${code}`,
  );
}

// frontendUrl is the site the student asked from (see authController), so the
// link opens the deployed site without extra settings.
export function passwordResetLink(email, token, frontendUrl = env.frontendUrl) {
  const query = new URLSearchParams({ email, token });
  return `${frontendUrl.replace(/\/+$/, '')}/?${query}`;
}

export async function sendPasswordResetEmail(user, token, frontendUrl) {
  const link = passwordResetLink(user.email, token, frontendUrl);
  const minutes = env.passwordResetMinutes;
  return sendEmail(
    {
      to: user.email,
      subject: 'Reset your KFUPM Circle password',
      text: `Hi ${user.name},\n\nOpen this link to choose a new password:\n${link}\n\n`
        + `The link works once and expires in ${minutes} minutes.\n\nIf you did not ask for this, you can ignore this email.`,
      html: layout(user.name, `<p>Click the button to choose a new password:</p>
  <p><a href="${escape(link)}" style="background:#00704a;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Reset password</a></p>
  <p>The link works once and expires in ${minutes} minutes.</p>`),
    },
    `Password reset link for ${user.email}: ${link}`,
  );
}
