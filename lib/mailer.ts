import nodemailer from "nodemailer";
import { CONTACT } from "./facts";

// SMTP settings come from the environment (see .env.example). Port 465 uses
// implicit TLS; any other port (587) upgrades with STARTTLS.
const host = process.env.SMTP_HOST;
const port = Number(process.env.SMTP_PORT || 587);
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;

/** Where lead notifications go. Defaults to the public enquiries mailbox. */
export const LEADS_TO = process.env.LEADS_EMAIL_TO || CONTACT.email;

export const mailerConfigured = Boolean(host && user && pass);

const transport = mailerConfigured
  ? nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } })
  : null;

/**
 * Email to a visitor (Dec 2026: the membership thank-you). Goes out through
 * Resend when RESEND_API_KEY is set (`sh deploy/set-resend.sh`); without a key,
 * or if Resend refuses, through the same mailbox as the lead notifications.
 * Returns the channel used; throws when neither could send. `key` stops Resend
 * from sending the same email twice.
 */
export async function sendApplicantMail(mail: {
  to: string;
  subject: string;
  text: string;
  html: string;
  key: string;
}): Promise<"Resend" | "mailbox"> {
  const { to, subject, text, html, key } = mail;
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": key,
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || `American Accreditation Association <${CONTACT.email}>`,
          to: [to],
          reply_to: [CONTACT.email],
          subject,
          text,
          html,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) return "Resend";
      throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
    } catch (err) {
      console.error("Resend send failed:", err);
      if (!transport) throw err;
    }
  }
  if (!transport) throw new Error("No email service is configured");
  await transport.sendMail({
    from: { name: "American Accreditation Association", address: user! },
    to: { name: "", address: to },
    replyTo: CONTACT.email,
    subject,
    text,
    html,
  });
  return "mailbox";
}

/** Sends a plain-text email; throws if SMTP is not configured or the send fails. */
export async function sendMail({ subject, text, replyTo }: { subject: string; text: string; replyTo?: string }) {
  if (!transport) throw new Error("SMTP is not configured");
  await transport.sendMail({
    from: process.env.SMTP_FROM || `"AAA Website" <${user}>`,
    to: LEADS_TO,
    replyTo,
    // Header values must stay on one line.
    subject: subject.replace(/[\r\n]+/g, " "),
    text,
  });
}
