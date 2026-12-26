import type { MembershipPlanKey } from "@/lib/facts";

/**
 * What the thank-you page needs from the form that was just sent. Kept in the
 * tab's sessionStorage, not in the URL: the address would otherwise carry the
 * applicant's name and email into analytics, referrers and browser history.
 */
export type ThankYouDetails = {
  plan: MembershipPlanKey;
  /** For the heading, e.g. "Jane". */
  firstName: string;
  /** On the membership card: the person, or the organization. */
  holder: string;
  email: string;
  /** Lead id, attached to the Stripe link. */
  ref: string;
  /** True only when the server confirmed the thank-you email went out. */
  emailed: boolean;
  /** Bank transfer was chosen on the general form. */
  bankTransfer: boolean;
};

const KEY = "aaa-membership-thanks";

export function saveThankYou(details: ThankYouDetails) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(details));
  } catch {
    // Storage blocked: the page shows its general wording and the plain link.
  }
}

/** The raw stored string (stable between reads, as useSyncExternalStore needs). */
export function readThankYou(): string | null {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
