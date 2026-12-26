/**
 * Canonical AAA facts — the single source of truth.
 *
 * Why this file exists: an Aug 2026 audit found the site stating NINE different
 * values for "countries served" (30, 35, 40+, 53+, 57, 58, 60, 60+, 70) — three
 * of them on one page. Beyond looking careless, contradictory numbers are the
 * single biggest blocker to being cited by AI answer engines: a model that
 * cannot resolve a fact will not repeat it.
 *
 * The canonical figures below are taken from the two most recent
 * client-approved pages (/programs/iso-17021, Aug 2026, and
 * /programs/smes-accreditation-program, July 2026), which both said 58. The
 * client raised it to 59 in the Oct 2026 "Website corrections" document,
 * alongside the list of countries drawn on the world map (WorldMap.tsx).
 *
 * Import these instead of hardcoding. If the client updates a number, it
 * changes here and everywhere at once.
 */

export const FACTS = {
  /** Countries in which AAA-accredited organizations operate. */
  countries: 59,
  countriesLabel: "59 countries",
  countriesPlus: "59+",

  /** Organizations holding a live AAA accreditation. */
  organizations: "200+",
  organizationsLabel: "200+ accredited organizations",

  /** Assessors and technical experts on the AAA panel (client site content, Oct 2026). */
  assessors: "287",
  assessorsLabel: "287 assessors & experts",

  /** Accredited certificates issued under AAA-accredited bodies (client site content, Oct 2026). */
  certificates: "20,162",
  certificatesLabel: "20,162 accredited certificates",

  /** AAA's healthcare standards are assessed by ISQua's External Evaluation Association. */
  recognition: "ISQua EEA assessed",

  /** Accreditation cycle. */
  cycleYears: 3,
  cycleLabel: "3-year accreditation cycle",
  surveillanceLabel: "Annual surveillance",
} as const;

export const CONTACT = {
  email: "info@aaa-accreditation.org",
  phone: "+1 (571) 601 2616",
  phoneHref: "tel:+15716012616",
  whatsapp: "+1 (571) 630-2066",
  whatsappHref: "https://wa.me/15716302066",
  street: "8609 Westwood Center Drive",
  city: "Tysons Corner",
  region: "VA",
  postalCode: "22182",
  country: "USA",
  addressLine: "8609 Westwood Center Drive, Tysons Corner, VA 22182, USA",
  /** General / CAB consultations (Adam). Program pages book their own advisor — see `CONSULT`. */
  consultationUrl: "https://calendly.com/accreditationaaa/consultation-call-am",
  /** The enquiry form on /contact. Every "talk to us" CTA lands here (Oct 2026). */
  formHref: "/contact#enquiry",
  /** Same form with "Quote request" pre-selected — the separate /quote page was retired (Oct 2026). */
  quoteHref: "/contact?topic=quote#enquiry",
} as const;

/**
 * The two memberships as they are sold: fee, term and Stripe payment link
 * (client, Dec 2026). The link is offered only once an application has been
 * sent, on the thank-you page and in the applicant's email, always through
 * `membershipPayHref()` (lib/membership.ts). The billing differs: Stripe runs
 * the individual link as a subscription and the organizational one as a single
 * payment. Keep `billing` in step with the links.
 */
export const MEMBERSHIP_PLANS = {
  individual: {
    key: "individual",
    name: "Individual Membership",
    price: "$350",
    term: "2 years",
    billing: "Billed every 2 years. Renews automatically until you cancel.",
    payUrl: "https://buy.stripe.com/7sYbJ1eno9OifZh0072B21j",
    includes: [
      "Validated membership certificate",
      "One complimentary training course a year",
      "Listing in the American Directory for Competent Persons",
    ],
    documents: ["Your updated CV", "Your university degree", "Evidence of competency and qualifications"],
    documentsSubject: "Individual membership: supporting documents",
    quote: "your full name",
  },
  organizational: {
    key: "organizational",
    name: "Organizational Membership",
    price: "$500",
    term: "1 year",
    billing: "One-time payment for one year. No automatic renewal.",
    payUrl: "https://buy.stripe.com/14kg1zdty2Uefh66or",
    includes: [
      "Validated certificate and AAA Membership Logo licence",
      "Directory enrolment for two members of staff",
      "Fee deducted from accreditation fees if you apply in your first year",
    ],
    documents: ["A copy of your organization's legal status document"],
    documentsSubject: "Organizational membership: legal status document",
    quote: "your organization name",
  },
} as const;

export type MembershipPlanKey = keyof typeof MEMBERSHIP_PLANS;

/**
 * The advisors visitors can book a 30-minute consultation with, and their
 * Calendly pages (client "AAA New Website" feedback, Nov 2026). Every
 * "Book a consultation" link reads `CONSULT` below rather than a hardcoded URL.
 */
export const ADVISORS = [
  {
    key: "adam",
    name: "Adam",
    area: "Training & Education Providers",
    url: "https://calendly.com/accreditationaaa/consultation-call-am",
  },
  {
    key: "sara",
    name: "Sara",
    area: "Healthcare",
    url: "https://calendly.com/aaa-accreditation/30min",
  },
  {
    key: "babita",
    name: "Babita",
    area: "TEPA, SMEs & Memberships",
    url: "https://calendly.com/babita-s/30min",
  },
] as const;

const advisorUrl = (key: (typeof ADVISORS)[number]["key"]) => ADVISORS.find((a) => a.key === key)!.url;

/**
 * Which advisor's calendar each part of the site books. Conformity assessment
 * bodies have no named advisor in the client's list, so they keep the general
 * calendar (Adam's), like every page without a program.
 */
export const CONSULT = {
  general: advisorUrl("adam"),
  training: advisorUrl("adam"),
  cab: advisorUrl("adam"),
  healthcare: advisorUrl("sara"),
  sme: advisorUrl("babita"),
  membership: advisorUrl("babita"),
} as const;

/**
 * The /apply form with its program pre-selected (Nov 2026 client feedback: a
 * visitor arriving from the TEPA page should not face a list of every program).
 * Keys are read by app/apply/ApplyForm.tsx (`APPLY_PROGRAMS[].keys`).
 */
export type ApplyProgram =
  | "healthcare"
  | "training"
  | "sme"
  | "medical-labs"
  | "testing-labs"
  | "calibration-labs"
  | "inspection"
  | "management-systems"
  | "product"
  | "personnel"
  | "proficiency-testing";

export const applyHref = (program?: ApplyProgram) => (program ? `/apply?program=${program}#start` : "/apply");

/**
 * Official AAA social profiles, taken from the live site (Aug 2026). The
 * rebuild previously rendered every social icon as `href="#"`, which is both a
 * dead link and a missed `sameAs` signal for search engines and AI answer
 * engines trying to confirm the organisation's identity.
 */
export const SOCIAL = [
  { name: "LinkedIn", icon: "linkedin", href: "https://www.linkedin.com/company/aaa-accreditation/" },
  { name: "Facebook", icon: "facebook", href: "https://www.facebook.com/AAA.Accreditations/" },
  { name: "Instagram", icon: "instagram", href: "https://www.instagram.com/aaa.accreditations/" },
  { name: "X (Twitter)", icon: "twitter", href: "https://twitter.com/AAAccreditation" },
] as const;

/**
 * Program names, in the client's approved wording.
 *
 * `iso17021` was renamed from "System Certification Bodies" to
 * "Management Systems Certification Bodies Accreditation" (Aug 2026) — use
 * `PROGRAMS.iso17021.label` rather than writing the old name anywhere.
 */
export const PROGRAMS = {
  healthcare: {
    href: "/programs/healthcare",
    label: "Healthcare Accreditation",
    standard: "ISQua EEA Recognized",
  },
  cab: {
    href: "/programs/conformity-assessment-bodies",
    label: "Conformity Assessment Bodies Accreditation",
    standard: "8 Programs",
  },
  training: {
    href: "/programs/training-education",
    label: "Training & Education Providers Accreditation",
    standard: "Worldwide",
  },
  sme: {
    href: "/programs/smes-accreditation-program",
    label: "SMEs Accreditation Program",
    standard: "Funding-Ready in 30 Days",
  },
  school: {
    href: "/programs/school-accreditation",
    label: "School Accreditation",
    standard: "K–12 institutions",
  },
  iso17021: {
    href: "/programs/iso-17021",
    label: "Management Systems Certification Bodies Accreditation",
    shortLabel: "Management Systems Certification Bodies",
    standard: "ISO/IEC 17021-1",
  },
  iso17020: {
    href: "/programs/iso-17020",
    label: "Inspection Bodies Accreditation",
    shortLabel: "Inspection Bodies",
    standard: "ISO/IEC 17020",
  },
  iso17024: {
    href: "/programs/iso-17024",
    label: "Personnel Certification Bodies Accreditation",
    shortLabel: "Personnel Certification Bodies",
    standard: "ISO/IEC 17024",
  },
  iso17025: {
    href: "/programs/iso-17025",
    label: "Testing & Calibration Laboratories Accreditation",
    shortLabel: "Testing & Calibration Laboratories",
    standard: "ISO/IEC 17025",
  },
  testingLabs: {
    href: "/programs/testing-laboratories",
    label: "Testing Laboratories Accreditation",
    shortLabel: "Testing Laboratories",
    standard: "ISO/IEC 17025",
  },
  calibrationLabs: {
    href: "/programs/calibration-laboratories",
    label: "Calibration Laboratories Accreditation",
    shortLabel: "Calibration Laboratories",
    standard: "ISO/IEC 17025",
  },
  iso15189: {
    href: "/programs/iso-15189",
    label: "Medical Laboratories Accreditation",
    shortLabel: "Medical Laboratories",
    standard: "ISO 15189",
  },
  iso17065: {
    href: "/programs/iso-17065",
    label: "Product Certification Bodies Accreditation",
    shortLabel: "Product Certification Bodies",
    standard: "ISO/IEC 17065",
  },
  iso17043: {
    href: "/programs/iso-17043",
    label: "Proficiency Testing Providers Accreditation",
    shortLabel: "Proficiency Testing Providers",
    standard: "ISO/IEC 17043",
  },
  astm: {
    href: "/programs/astm-e2659",
    label: "Certificate Programs Accreditation",
    shortLabel: "Certificate Programs",
    standard: "ASTM E2659",
  },
} as const;

/**
 * The eight conformity-assessment programs, in the order the client's CAB hub
 * lists them (Oct 2026 site package). ISO/IEC 17025 is split into Testing and
 * Calibration Laboratories; ASTM E2659 is not part of the client's hub and is
 * reachable from the sitemap only.
 */
export const CAB_SCHEMES = [
  PROGRAMS.testingLabs,
  PROGRAMS.calibrationLabs,
  PROGRAMS.iso17020,
  PROGRAMS.iso17021,
  PROGRAMS.iso17024,
  PROGRAMS.iso15189,
  PROGRAMS.iso17065,
  PROGRAMS.iso17043,
] as const;

/**
 * Off-site destinations used by the main navigation. Items marked TODO have no
 * confirmed URL from the client yet (Oct 2026) and point at the closest
 * on-site page until one is supplied.
 */
export const EXTERNAL = {
  accreditedPersonnel: "https://adcp.aaa-accreditation.org",
  /** The AAA Academy of Accreditation site (Nov 2026: was a placeholder link to /about-accreditation). */
  academy: "https://academy.aaa-accreditation.org",
  /** TODO(client): client portal login URL. */
  clientPortal: "/contact",
} as const;
