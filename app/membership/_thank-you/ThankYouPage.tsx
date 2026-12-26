import Glyph, { type GlyphName } from "@/app/_components/site/Glyph";
import NavyCard from "@/app/_components/site/NavyCard";
import SectionHead from "@/app/_components/site/SectionHead";
import WhatsAppIcon from "@/app/_components/WhatsAppIcon";
import { CONSULT, CONTACT, MEMBERSHIP_PLANS, type MembershipPlanKey } from "@/lib/facts";
import CopyEmail from "./CopyEmail";
import ThankYouHero from "./ThankYouHero";
import "./thank-you.css";

/**
 * Shown after a membership application is sent (Dec 2026, client): thank you,
 * complete your payment, send your documents. One page per plan; the forms
 * route here and pass the applicant's details through sessionStorage. Not in
 * the sitemap and noindex: it only makes sense after the form.
 */
export default function ThankYouPage({ plan }: { plan: MembershipPlanKey }) {
  const p = MEMBERSHIP_PLANS[plan];
  const mailto = `mailto:${CONTACT.email}?subject=${encodeURIComponent(p.documentsSubject)}`;
  const next: { icon: GlyphName; title: string; text: string }[] = [
    {
      icon: "lock",
      title: "Complete your payment",
      text: `Pay the ${p.price} fee on the secure Stripe page. It takes a minute or two.`,
    },
    {
      icon: "search-check",
      title: "We review your application",
      text: "The AAA membership team checks your details and documents, and contacts you within two business days.",
    },
    {
      icon: "badge-check",
      title: "Your membership is confirmed",
      text:
        plan === "individual"
          ? "On approval you receive your validated certificate, a QR-coded email signature and your directory listing."
          : "On approval you receive your validated certificate, the AAA Membership Logo licence and directory enrolment for two members of staff.",
    },
  ];

  return (
    <div className="axp mty">
      <ThankYouHero plan={plan} />

      <section className="ax-section">
        <div className="container">
          <SectionHead center eyebrow="What happens next" title="From application to membership" />
          <div className="ax-blue-grid">
            {next.map((s, i) => (
              <NavyCard key={s.title} icon={s.icon} no={String(i + 1).padStart(2, "0")} title={s.title}>
                <p>{s.text}</p>
              </NavyCard>
            ))}
          </div>

          <div className="mty-docs reveal">
            <div>
              <h3>Send us your documents</h3>
              <p>
                If you have not sent them yet, email these in PDF or JPEG format, quoting {p.quote}.
              </p>
              <ul className="ax-checks">
                {p.documents.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="mty-docs-mail">
              <Glyph name="mail" size={26} />
              <a href={mailto}>{CONTACT.email}</a>
              <div>
                <a className="ax-btn ax-btn-blue sm" href={mailto}>
                  Email your documents
                </a>
                <CopyEmail />
              </div>
            </div>
          </div>

          <p className="mty-help reveal">
            <span>Questions about your application or payment?</span>
            <a href={CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon size={17} /> {CONTACT.whatsapp}
            </a>
            <a href={CONTACT.phoneHref}>
              <Glyph name="phone" size={16} /> {CONTACT.phone}
            </a>
            <a href={CONSULT.membership} target="_blank" rel="noopener noreferrer">
              <Glyph name="calendar" size={16} /> Book a call
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
