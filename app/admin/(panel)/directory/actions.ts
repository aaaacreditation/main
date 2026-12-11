"use server";

import { revalidatePath } from "next/cache";
import { notifySearchEngines, refreshSitemaps } from "@/lib/search-engines";
import { redirect } from "next/navigation";
import { ContentStatus, TermKind } from "@prisma/client";
import { prisma } from "@/lib/db";
import { audit, int, requireArea, str } from "@/lib/admin";
import { parseExpiry } from "@/lib/directory";
import { slugify } from "@/lib/slug";
import { profilePath } from "@/lib/org-profiles";
import { recordSlugChange } from "@/lib/seo-overrides";
import { ensureTerms, parseNames, termSlug } from "@/lib/taxonomy";
import { ACCREDITATION_STATUSES, REGISTER_TYPES, isRegisterType } from "@/app/_data/accredited-organizations";
import { lockRegisterSequence, placeInRegister, writeRegisterSequence } from "@/lib/register-order";

/**
 * Directory admin server actions: save (create / update) and delete an
 * accredited organization with its accreditation records.
 *
 * Every field is stored as typed — descriptions are the organization's own
 * wording and record fields the register's own wording; nothing is rewritten
 * to match AAA's figures. `expiresOn` is parsed from the published expiry
 * text for renewal alerts only.
 *
 * Register order (lib/register-order.ts): a new organization goes in at position 1 (or
 * the position typed on the form); editing one moves it only when its
 * "Register position" was changed on the form, so an unrelated edit never
 * shifts a card.
 */

const MAX_RECORDS = 30;

type RecordRow = {
  accreditedAs: string;
  number: string;
  scope: string;
  expiry: string;
  status: string;
};

/** Collapses internal whitespace runs inside a single-line field. */
const oneLine = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
const multiLine = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Parses the repeater's JSON. Returns an error code instead of throwing. */
function parseRecords(raw: string): { rows: RecordRow[] } | { error: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw || "[]");
  } catch {
    return { error: "records" };
  }
  if (!Array.isArray(data)) return { error: "records" };
  const rows: RecordRow[] = [];
  for (const item of data) {
    if (!item || typeof item !== "object") return { error: "records" };
    const r = item as Record<string, unknown>;
    const row: RecordRow = {
      accreditedAs: oneLine(r.accreditedAs, 300),
      number: oneLine(r.number, 120),
      scope: multiLine(r.scope, 4000),
      expiry: oneLine(r.expiry, 60),
      status: (ACCREDITATION_STATUSES as readonly string[]).includes(String(r.status))
        ? String(r.status)
        : "Accredited",
    };
    // A row left completely blank is ignored rather than rejected.
    if (!row.accreditedAs && !row.number && !row.scope && !row.expiry) continue;
    if (!row.accreditedAs) return { error: "accreditedAs" };
    rows.push(row);
  }
  if (rows.length > MAX_RECORDS) return { error: "too-many" };
  return { rows };
}

/** Site-relative paths and the hosts next/image is configured for. */
function validLogo(v: string): boolean {
  if (!v) return true;
  if (v.startsWith("/") && !v.startsWith("//")) return true;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && (u.hostname === "aaa-accreditation.org" || u.hostname === "www.aaa-accreditation.org");
  } catch {
    return false;
  }
}

/** An http(s) URL, with https:// assumed when the scheme is missing; null when invalid. */
function normalizeWebsite(v: string): string | null | false {
  if (!v) return null;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    if (!u.hostname.includes(".")) return false;
    return u.toString();
  } catch {
    return false;
  }
}

async function uniqueOrgSlug(base: string, excludeId?: string) {
  let slug = base;
  for (let i = 2; ; i++) {
    const clash = await prisma.organization.findUnique({ where: { slug }, select: { id: true } });
    if (!clash || clash.id === excludeId) return slug;
    slug = `${base}-${i}`.slice(0, 120);
  }
}

function revalidateDirectory(profiles: string[] = []) {
  revalidatePath("/directory/accredited-organizations");
  // Every organization's page (/accredited-organizations/<slug>/) — their
  // "more organizations" links read the whole register.
  revalidatePath("/accredited-organizations/[slug]", "page");
  revalidatePath("/admin/directory");
  // Profiles are listed in custom_box-sitemap.xml (the old Yoast file name).
  refreshSitemaps();
  notifySearchEngines(["/directory/accredited-organizations", ...profiles]);
}

export async function saveOrganization(formData: FormData) {
  const session = await requireArea("directory");

  const id = str(formData, "id", 64);
  const back = (code: string) => (id ? `/admin/directory/${id}?error=${code}` : `/admin/directory/new?error=${code}`);

  const name = oneLine(str(formData, "name", 300), 300);
  if (!name) redirect(back("name"));
  // The public page address is the name, slugified (lib/org-profiles.ts), so
  // two organizations may not share one — the second would have no page.
  const others = await prisma.organization.findMany({ where: id ? { id: { not: id } } : {}, select: { name: true } });
  if (others.some((o) => profilePath(o) === profilePath({ name }))) redirect(back("name-taken"));
  const location = oneLine(str(formData, "location", 200), 200);
  const country = oneLine(str(formData, "country", 120), 120);
  if (!country) redirect(back("country"));
  const description = str(formData, "description", 8000);

  const logo = str(formData, "logo", 600);
  if (!validLogo(logo)) redirect(back("logo"));
  const flag = str(formData, "flag", 600);
  if (!validLogo(flag)) redirect(back("flag"));

  const website = normalizeWebsite(str(formData, "website", 500));
  if (website === false) redirect(back("website"));

  const status = str(formData, "status") === "DRAFT" ? ContentStatus.DRAFT : ContentStatus.PUBLISHED;
  // "Accredited as" tags: the built-in type ids in the register's order, then
  // the custom register tags (Admin → Categories & Tags), then any typed in
  // "Add new tags", which join that list. Unknown values are dropped.
  const ticked = new Set(formData.getAll("tags").map(String));
  const custom = await prisma.term.findMany({ where: { kind: TermKind.ORG_TAG }, orderBy: [{ order: "asc" }, { name: "asc" }] });
  const added = await ensureTerms(
    TermKind.ORG_TAG,
    parseNames(str(formData, "newTags", 300), 10).filter((n) => !isRegisterType(termSlug(n)))
  );
  const tags = [
    ...REGISTER_TYPES.filter((t) => ticked.has(t)),
    ...custom.filter((t) => ticked.has(t.slug)).map((t) => t.slug),
    ...added.map((t) => t.slug),
  ].filter((t, i, all) => all.indexOf(t) === i);

  const parsed = parseRecords(str(formData, "accreditations", 400_000));
  if ("error" in parsed) redirect(back(parsed.error));
  const rows = parsed.rows;
  if (status === ContentStatus.PUBLISHED && rows.length === 0) redirect(back("no-records"));

  const records = rows.map((r, i) => ({ ...r, expiresOn: parseExpiry(r.expiry), order: i }));
  const requestedSlug = slugify(str(formData, "slug", 200) || `${name}-${country}`);
  const data = {
    name,
    location,
    country,
    description,
    logo: logo || null,
    flag: flag || null,
    website,
    status,
    tags,
  };

  const summary = `${name} — ${records.length} accreditation record${records.length === 1 ? "" : "s"}${
    status === ContentStatus.DRAFT ? " (draft)" : ""
  }`;

  // "Register position": the card's place on the public register. The form
  // also sends the position it showed (`orderShown`); a card moves only when
  // the two differ, so saving a stale form doesn't undo someone else's move.
  const positionField = str(formData, "order", 12);
  const requested = positionField === "" ? NaN : int(formData, "order", NaN);
  const shown = int(formData, "orderShown", NaN);
  const moved = Number.isFinite(requested) && requested !== shown;

  if (id) {
    const existing = await prisma.organization.findUnique({ where: { id }, select: { id: true, name: true, status: true } });
    if (!existing) redirect("/admin/directory?error=notfound");
    const slug = await uniqueOrgSlug(requestedSlug, id);
    await prisma.$transaction(async (tx) => {
      const seq = await lockRegisterSequence(tx);
      await tx.organization.update({ where: { id }, data: { ...data, slug } });
      await tx.accreditation.deleteMany({ where: { organizationId: id } });
      if (records.length > 0) {
        await tx.accreditation.createMany({ data: records.map((r) => ({ ...r, organizationId: id })) });
      }
      const ids = moved ? placeInRegister(seq.rows, id, requested) : seq.rows.map((r) => r.id);
      await writeRegisterSequence(tx, ids, seq.current);
    });
    await audit(session.user.id, "update", "organization", id, moved ? `${summary} — moved to position ${requested}` : summary);
    // The page address comes from the name: a published organization that was
    // renamed keeps its old address working (lib/org-profiles.ts).
    const before = profilePath(existing);
    if (before !== profilePath({ name }) && existing.status === ContentStatus.PUBLISHED && status === ContentStatus.PUBLISHED) {
      await recordSlugChange(before, profilePath({ name }));
    }
  } else {
    const slug = await uniqueOrgSlug(requestedSlug);
    const created = await prisma.$transaction(async (tx) => {
      const seq = await lockRegisterSequence(tx);
      const row = await tx.organization.create({
        data: { ...data, slug, order: 0, accreditations: { create: records } },
        select: { id: true },
      });
      // New entries go on top of the register unless another position was typed.
      const position = Number.isFinite(requested) ? requested : 1;
      await writeRegisterSequence(tx, placeInRegister(seq.rows, row.id, position), seq.current);
      return row;
    });
    await audit(session.user.id, "create", "organization", created.id, summary);
  }

  revalidateDirectory(status === ContentStatus.PUBLISHED ? [profilePath({ name })] : []);
  redirect("/admin/directory?saved=1");
}

export async function deleteOrganization(formData: FormData) {
  const session = await requireArea("directory");
  const id = str(formData, "id", 64);
  if (!id) redirect("/admin/directory");
  // Accreditation records cascade with the organization (schema onDelete).
  const org = await prisma.organization
    .delete({ where: { id }, select: { id: true, name: true } })
    .catch(() => null);
  if (org) await audit(session.user.id, "delete", "organization", org.id, org.name);
  revalidateDirectory();
  redirect("/admin/directory?deleted=1");
}
