import { MEMBERSHIP_PLANS, type MembershipPlanKey } from "./facts";

/**
 * Membership applications: which plan a form submission is for, and the Stripe
 * link that goes with it. Client-safe: the forms, the thank-you pages and
 * /api/leads all use it, so the page and the email can never disagree.
 */

/** The plan behind a lead, or null when it is not a membership application. */
export function membershipPlanFor(source: string, stage = ""): MembershipPlanKey | null {
  if (source === "membership-individual-application" || source === "membership-individual-rcm") return "individual";
  if (source === "membership-organizational-application") return "organizational";
  // The general form records the chosen type as the lead's stage.
  if (source === "membership-application") {
    if (/^individual/i.test(stage)) return "individual";
    if (/^organi[sz]ational/i.test(stage)) return "organizational";
  }
  return null;
}

/**
 * The plan's Stripe page with the applicant's email filled in and the lead id
 * attached as `client_reference_id`, so a payment in Stripe can be matched to
 * the application in Admin → Leads. Stripe ignores values it cannot read.
 */
export function membershipPayHref(plan: MembershipPlanKey, who: { email?: string; ref?: string } = {}): string {
  const url = new URL(MEMBERSHIP_PLANS[plan].payUrl);
  if (who.email) url.searchParams.set("prefilled_email", who.email);
  if (who.ref && /^[\w-]{1,200}$/.test(who.ref)) url.searchParams.set("client_reference_id", who.ref);
  return url.toString();
}

/** Route path of the plan's thank-you page. */
export const thankYouPath = (plan: MembershipPlanKey) => `/membership/${plan}/thank-you`;
