import type { Org } from "../app/_data/accredited-organizations";
import { slugify } from "./slug";

/**
 * Accredited-organization profile pages, /accredited-organizations/<slug>/
 * (Dec 11 2026, client): one page per organization, under the register, which
 * its register card's "Learn More" opens.
 *
 * The slug is the organization's name, slugified — the same key the register
 * and the old-site audit use to tell organizations apart. The old WordPress
 * profiles (/custom-box/<slug>/, Nov 2026) permanently redirect here:
 * `profileRedirects()` in next.config.ts, from app/_data/legacy-custom-box.json.
 * Client-safe (no database access).
 */

/** Route path of the profile pages; the register itself is /directory/accredited-organizations. */
export const PROFILE_BASE = "/accredited-organizations";

export const profileSlug = (org: Pick<Org, "name">) => slugify(org.name);

/** Route path of an organization's profile (render through publicPath / SiteLink). */
export const profilePath = (org: Pick<Org, "name">) => `${PROFILE_BASE}/${profileSlug(org)}`;
