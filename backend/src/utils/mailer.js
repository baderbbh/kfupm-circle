import nodemailer from 'nodemailer';
import env from '../config/env.js';

// Sends the account emails over SMTP (Gmail, Brevo, or any SMTP provider).
// Port 465 uses TLS from the start; other ports (587) upgrade with STARTTLS.
// When SMTP_HOST is not set (local development), nothing is sent and the
// code or link is printed in the server console instead.
let transport = env.emailEnabled
  ? nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  })
  : null;

// Lets the automated tests swap in Nodemailer's JSON transport, which builds
// the email without sending it.
export function useTransport(newTransport) {
  transport = newTransport;
}

async function sendEmail({ to, subject, text, html }, consoleNote) {
  if (!transport) {
    if (!env.isTest) {
      console.log(`[email not sent: SMTP_HOST is not set] ${consoleNote}`);
    }
    return null;
  }
  return transport.sendMail({ from: env.mailFrom, to, subject, text, html });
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

export function passwordResetLink(email, token) {
  const query = new URLSearchParams({ email, token });
  return `${env.frontendUrl}/?${query}`;
}

export async function sendPasswordResetEmail(user, token) {
  const link = passwordResetLink(user.email, token);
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
