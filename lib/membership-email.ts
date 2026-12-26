import { CONTACT, MEMBERSHIP_PLANS, type MembershipPlanKey } from "./facts";
import { membershipPayHref } from "./membership";
import { SITE_URL } from "./seo";

/**
 * The thank-you email a membership applicant receives (Dec 2026, client): the
 * application is in, here is the link to complete the payment, here is what to
 * send. Sent by /api/leads through `sendApplicantMail()`.
 *
 * Anyone can type any address into a public form, so the applicant's name is
 * the only thing echoed back, and only when it looks like a name.
 */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Letters, spaces and name punctuation only; no links, no digits, no essays. */
export function greetingName(contact: string): string | null {
  const name = contact.replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 60) return null;
  if (!/^[\p{L}\p{M} .'\u2019-]+$/u.test(name) || /\.\p{L}{2,}/u.test(name)) return null;
  return name;
}

const FONT = "Poppins, 'Segoe UI', Helvetica, Arial, sans-serif";

export function membershipThankYouEmail(
  plan: MembershipPlanKey,
  lead: { id: string; contact: string; email: string },
): { subject: string; text: string; html: string } {
  const p = MEMBERSHIP_PLANS[plan];
  const name = greetingName(lead.contact);
  const hello = name ? `Dear ${name},` : "Dear applicant,";
  const pay = membershipPayHref(plan, { email: lead.email, ref: lead.id });
  const subject = `Thank you for applying. Complete your ${p.name} payment`;
  const thanks = `Thank you for applying for AAA ${p.name}. We have received your application, and one step is left for you: completing your payment.`;
  const review = `Our membership team reviews every application and contacts you within two business days. Your membership is confirmed once that review is complete.`;
  const docs = `If you have not sent them yet, email these to ${CONTACT.email} in PDF or JPEG format, quoting ${p.quote}:`;
  const bank = "Prefer a bank transfer? Reply to this email and we will send you the bank details.";
  const paid = "Already paid? Thank you. You can ignore the payment button.";

  const text = [
    hello,
    thanks,
    `${p.name}: ${p.price} for ${p.term}\n${p.billing}`,
    `Complete your payment (secure Stripe page):\n${pay}`,
    `${paid}\n${bank}`,
    `${docs}\n${p.documents.map((d) => `- ${d}`).join("\n")}`,
    review,
    `American Accreditation Association\n${CONTACT.email}\n${CONTACT.phone}\nWhatsApp ${CONTACT.whatsapp}\n${CONTACT.addressLine}`,
    "You received this email because this address was used to apply for AAA membership on aaa-accreditation.org. If that was not you, please ignore it.",
  ].join("\n\n");

  const para = (s: string, style = "") =>
    `<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.7;color:#475569;${style}">${s}</p>`;
  const tick = (s: string) =>
    `<tr><td width="24" valign="top" style="padding:0 0 9px;font-family:${FONT};font-size:14px;line-height:1.6;font-weight:700;color:#8e6b18;">&#10003;</td><td valign="top" style="padding:0 0 9px;font-family:${FONT};font-size:14px;line-height:1.6;color:#334155;">${esc(s)}</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(subject)}</title>
<style>@media (max-width:620px){.px{padding-left:24px !important;padding-right:24px !important}.h1{font-size:25px !important}.fig{font-size:36px !important}.btn a{display:block !important}}</style>
</head>
<body style="margin:0;padding:0;background-color:#eef2f8;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">We have your application. Complete your ${p.price} payment to finish your part.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef2f8;">
<tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:18px;overflow:hidden;">

<tr><td class="px" align="center" style="padding:34px 44px 38px;background-color:#0b2d50;background-image:linear-gradient(135deg,#061a2c,#0b2d50 45%,#173d73);">
<img src="${SITE_URL}/logo/AAA-Logo.png" width="174" height="70" alt="American Accreditation Association" style="display:block;border:0;width:174px;height:auto;font-family:${FONT};font-size:16px;font-weight:600;color:#ffffff;">
<p style="margin:28px 0 0;font-family:${FONT};font-size:12px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:#f4e7c6;">Application received</p>
<h1 class="h1" style="margin:10px 0 0;font-family:${FONT};font-size:30px;line-height:1.2;font-weight:600;letter-spacing:-0.6px;color:#ffffff;">Thank you for applying.<br><span style="color:#f4e7c6;">One step left.</span></h1>
</td></tr>
<tr><td style="height:4px;line-height:4px;font-size:0;background-color:#b38a2e;">&nbsp;</td></tr>

<tr><td class="px" style="padding:36px 44px 8px;">
${para(esc(hello), "font-weight:600;color:#0f172a;")}
${para(esc(thanks))}
</td></tr>

<tr><td class="px" style="padding:8px 44px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #d7e2f4;border-radius:16px;background-color:#f7faff;">
<tr><td align="center" style="padding:28px 24px 30px;">
<p style="margin:0;font-family:${FONT};font-size:13px;font-weight:600;color:#173d73;">AAA ${esc(p.name)}</p>
<p class="fig" style="margin:8px 0 0;font-family:${FONT};font-size:42px;line-height:1.1;font-weight:700;letter-spacing:-1.4px;color:#173d73;">${p.price}<span style="font-size:15px;font-weight:500;letter-spacing:0;color:#475569;"> / ${p.term}</span></p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px auto 0;"><tr><td class="btn" align="center" bgcolor="#8e6b18" style="border-radius:8px;background-color:#8e6b18;">
<a href="${esc(pay)}" target="_blank" style="display:inline-block;padding:16px 34px;font-family:${FONT};font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">Complete your payment</a>
</td></tr></table>
<p style="margin:16px 0 0;font-family:${FONT};font-size:13px;line-height:1.6;color:#475569;">${esc(p.billing)}<br>Secure payment through Stripe.</p>
</td></tr></table>
</td></tr>

<tr><td class="px" style="padding:12px 44px 8px;">
${para(`${esc(paid)} ${esc(bank)}`, "font-size:14px;")}
</td></tr>

<tr><td class="px" style="padding:0 44px;"><div style="height:1px;line-height:1px;font-size:0;background-color:#e2e8f0;">&nbsp;</div></td></tr>

<tr><td class="px" style="padding:28px 44px 12px;">
<h2 style="margin:0 0 10px;font-family:${FONT};font-size:18px;font-weight:600;color:#173d73;">Send your documents</h2>
${para(esc(docs).replace(esc(CONTACT.email), `<a href="mailto:${CONTACT.email}?subject=${encodeURIComponent(p.documentsSubject)}" style="color:#173d73;font-weight:600;">${CONTACT.email}</a>`), "font-size:14px;margin-bottom:12px;")}
<table role="presentation" cellpadding="0" cellspacing="0" border="0">${p.documents.map(tick).join("")}</table>
</td></tr>

<tr><td class="px" style="padding:12px 44px 34px;">
<h2 style="margin:0 0 10px;font-family:${FONT};font-size:18px;font-weight:600;color:#173d73;">What happens next</h2>
${para(esc(review), "font-size:14px;margin-bottom:0;")}
</td></tr>

<tr><td class="px" align="center" style="padding:26px 44px 28px;background-color:#061a2c;">
<p style="margin:0;font-family:${FONT};font-size:13px;line-height:1.8;color:#ffffff;">American Accreditation Association<br>
<a href="mailto:${CONTACT.email}" style="color:#f4e7c6;text-decoration:none;">${CONTACT.email}</a> &nbsp;&middot;&nbsp; <a href="${CONTACT.phoneHref}" style="color:#f4e7c6;text-decoration:none;">${CONTACT.phone}</a><br>
<a href="${CONTACT.whatsappHref}" style="color:#f4e7c6;text-decoration:none;">WhatsApp ${CONTACT.whatsapp}</a></p>
<p style="margin:14px 0 0;font-family:${FONT};font-size:11.5px;line-height:1.7;color:#b8c4d6;">${esc(CONTACT.addressLine)}<br>You received this email because this address was used to apply for AAA membership on aaa-accreditation.org. If that was not you, please ignore it.</p>
</td></tr>
</table>
</td></tr></table>
</body>
</html>`;

  return { subject, text, html };
}
