// ==========================================================
// services/email.service.js
// Transactional email via Resend — replaces the old raw Gmail
// SMTP setup. Why Resend instead of SMTP:
//   - No app-password/SMTP-port fuss, no host-blocks-outbound-25
//     surprises on some VPS providers.
//   - One API key, one HTTP call — easier to reason about than
//     an SMTP connection's auth/TLS negotiation.
//   - Built for exactly this (transactional app email), with
//     proper deliverability (SPF/DKIM) once you verify a domain,
//     which a personal Gmail account never really gives you.
//
// Every email in the app goes through `sendEmail()` below, so
// there's one place that knows how to actually send — the two
// call sites (new-lead notifications, password reset) just build
// a subject/body.
//
// Falls back to console logging if RESEND_API_KEY isn't set, so
// local dev and this sandbox never crash for lack of an API key —
// same "defensive by default" pattern as the rest of the app.
// ==========================================================

import { Resend } from 'resend';
import { company } from '../config/site.js';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

if (!process.env.RESEND_API_KEY) {
  console.warn(
    '⚠️  RESEND_API_KEY not set — emails (lead notifications, password resets) will be logged to the console instead of sent. ' +
    'Get a free key at https://resend.com to enable real delivery.'
  );
}

/**
 * @param {Object} params
 * @param {string} params.to
 * @param {string} params.subject
 * @param {string} params.text - plain-text body
 * @param {string} [params.replyTo]
 */
export const sendEmail = async ({ to, subject, text, replyTo }) => {
  if (!resend) {
    console.log('📧 [Email not sent — RESEND_API_KEY missing] Would have sent:');
    console.log(`   To: ${to}\n   Subject: ${subject}\n   ---\n${text}\n   ---`);
    return { skipped: true };
  }

  const from = process.env.EMAIL_FROM || `${company.name} <onboarding@resend.dev>`;

  try {
    const { data, error } = await resend.emails.send({
      from,
      to,
      subject,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    });
    if (error) throw new Error(error.message || 'Resend API returned an error');
    return { sent: true, id: data?.id };
  } catch (err) {
    console.error('❌ Failed to send email via Resend:', err.message);
    throw err;
  }
};

export const sendNewLeadNotification = async ({ fullName, email, phone, projectType, budgetRange, message }) => {
  const to = process.env.CONTACT_RECEIVER_EMAIL || company.email;
  return sendEmail({
    to,
    replyTo: email,
    subject: `New Quote Request — ${fullName} (${projectType})`,
    text: `New quote request received:

Name: ${fullName}
Email: ${email}
Phone: ${phone}
Project Type: ${projectType}
Budget Range: ${budgetRange}

Message:
${message}

View in dashboard: ${process.env.SITE_URL || ''}/admin/leads`,
  });
};

export const sendPasswordResetEmail = async ({ to, resetUrl, fullName }) => {
  return sendEmail({
    to,
    subject: 'Reset your Graham Construction admin password',
    text: `Hi ${fullName || ''},

Someone (hopefully you) requested a password reset for the Graham Construction admin dashboard.

Reset your password here (this link expires in 1 hour):
${resetUrl}

If you didn't request this, you can safely ignore this email — your password will not change.`,
  });
};

export const sendAdminInviteEmail = async ({ to, resetUrl, fullName, invitedByName }) => {
  return sendEmail({
    to,
    subject: "You've been added to the Graham Construction admin dashboard",
    text: `Hi ${fullName},

${invitedByName || 'A team member'} has added you as an admin on the Graham Construction dashboard.

Set your password to activate your account (this link expires in 1 hour):
${resetUrl}

Once set, log in at: ${process.env.SITE_URL || ''}/admin/login`,
  });
};
