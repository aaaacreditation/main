"use client";

import Image from "next/image";
import { useMemo, useState, useSyncExternalStore } from "react";
import Glyph from "@/app/_components/site/Glyph";
import { CONTACT, MEMBERSHIP_PLANS, type MembershipPlanKey } from "@/lib/facts";
import { membershipPayHref } from "@/lib/membership";
import { readThankYou, type ThankYouDetails } from "./session";

const noSubscription = () => () => {};

/** The details saved by the form, or null on the server / without them. */
function useThankYou(plan: MembershipPlanKey): ThankYouDetails | null {
  const raw = useSyncExternalStore(noSubscription, readThankYou, () => null);
  return useMemo(() => {
    if (!raw) return null;
    try {
      const d = JSON.parse(raw) as ThankYouDetails;
      return d.plan === plan ? d : null;
    } catch {
      return null;
    }
  }, [raw, plan]);
}

/** Thank-you message on the left, the payment on the right. */
export default function ThankYouHero({ plan }: { plan: MembershipPlanKey }) {
  const p = MEMBERSHIP_PLANS[plan];
  const d = useThankYou(plan);
  const [opened, setOpened] = useState(false);
  const pay = membershipPayHref(plan, { email: d?.email, ref: d?.ref });

  return (
    <section className="ax-hero v2 mty-hero">
      <div className="axh-aura" aria-hidden="true">
        <span />
        <span />
      </div>
      <div className="container">
        <div className="ax-hero-grid mty-grid">
          <div className="ax-hero-copy">
            <div className="mty-received axh-in" style={{ "--d": 0 } as React.CSSProperties}>
              <svg className="mty-seal" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <circle className="track" cx="32" cy="32" r="29" />
                <circle className="ring" cx="32" cy="32" r="29" pathLength="1" />
                <path className="check" d="m21 33 8 8 15-17" pathLength="1" />
              </svg>
              <span>Application received</span>
            </div>
            <h1 className="axh-in" data-size="md" style={{ "--d": 1 } as React.CSSProperties}>
              Thank you{d?.firstName ? `, ${d.firstName}` : ""}. <em>One step left.</em>
            </h1>
            <p className="ax-hero-lead axh-in" style={{ "--d": 2 } as React.CSSProperties}>
              We have received your application for AAA {p.name}. Please complete your payment now to
              finish your part. Our membership team will take it from there.
            </p>
            {d?.emailed && (
              <p className="mty-emailed axh-in" style={{ "--d": 3 } as React.CSSProperties}>
                <Glyph name="mail" size={18} />
                <span>
                  We have also sent this payment link to <b>{d.email}</b>, so you can pay later.
                </span>
              </p>
            )}
            <ol className="mty-track axh-in" style={{ "--d": 4 } as React.CSSProperties}>
              <li className="done">
                <i aria-hidden="true">
                  <Glyph name="check" size={14} strokeWidth={2.6} />
                </i>
                <span>
                  <b>Application</b> Sent
                </span>
              </li>
              <li className="now" aria-current="step">
                <i aria-hidden="true">2</i>
                <span>
                  <b>Payment</b> Your next step
                </span>
              </li>
              <li>
                <i aria-hidden="true">3</i>
                <span>
                  <b>Review</b> Two business days
                </span>
              </li>
            </ol>
          </div>

          <div className="mty-checkout axh-in" style={{ "--d": 2 } as React.CSSProperties}>
            <div className="mty-pass">
              <Image className="mty-pass-seal" src="/logo/aaalog.png" alt="" width={220} height={208} />
              <div className="mty-pass-top">
                <span>American Accreditation Association</span>
                <span className="mty-chip">Payment pending</span>
              </div>
              <strong>{p.name}</strong>
              <div className="mty-pass-foot">
                <span>
                  <small>Applicant</small>
                  {d?.holder || (plan === "individual" ? "Individual member" : "Your organization")}
                </span>
                <span>
                  <small>Term</small>
                  {p.term}
                </span>
              </div>
            </div>

            <div className="mty-pay">
              <p className="mty-pay-title">Complete your payment</p>
              <p className="mty-fig">
                <b>{p.price}</b> <span>for {p.term}</span>
              </p>
              <a
                className="ax-btn ax-btn-gold mty-cta"
                href={pay}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpened(true)}
              >
                Pay {p.price} securely
                <Glyph name="arrow-right" size={16} strokeWidth={2} />
              </a>
              <p className="mty-billing">
                <Glyph name="lock" size={15} />
                <span>{p.billing} Payment is handled by Stripe and opens in a new tab.</span>
              </p>
              <p className="mty-opened" role="status">
                {opened && "The payment page is open in a new tab. Once you have paid, you can close this page."}
              </p>
              <ul className="ax-checks mty-includes">
                {p.includes.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <p className="mty-bank">
                {d?.bankTransfer ? "You chose bank transfer. " : "Prefer a bank transfer? "}
                <a href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(`${p.name}: bank transfer details`)}`}>
                  Ask us for the bank details
                </a>
                {d?.bankTransfer && ", or pay by card above."}
              </p>
            </div>
          </div>
        </div>
      </div>
      <span className="axh-rule" aria-hidden="true" />
    </section>
  );
}
