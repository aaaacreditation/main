import { ContentStatus, type Prisma } from "@prisma/client";

/**
 * Register order (Dec 2026, client): the "Register position" an editor types is
 * the card's place on the public register — 1 is the first card on
 * /accredited-organizations/, 4 the fourth. A new organization goes in at 1,
 * and setting a position moves the card there while the others shift by one.
 *
 * Positions count only the cards the public register shows: published
 * organizations with at least one accreditation record (the same rule as
 * getAccreditedOrganizations() in lib/directory.ts). Drafts keep a place in
 * the sequence, and their position is where they will appear once published.
 *
 * `Organization.order` stores the sequence as 1…N over every organization;
 * the position shown to editors is always computed from that sequence, never
 * read straight from the column. Values written before Dec 2026 (seeded
 * 0…140, admin additions −1, −2…) are only relative; the first save after the
 * change rewrites them to 1…N without changing the sequence.
 */

export type SequenceRow = { id: string; public: boolean };

/** The order the public register and the admin list both read the table in. */
export const REGISTER_ORDER_BY = [
  { order: "asc" },
  { createdAt: "desc" },
] satisfies Prisma.OrganizationOrderByWithRelationInput[];

/** Whether the public register shows this organization. */
export function isOnRegister(o: { status: ContentStatus | string; recordCount: number }): boolean {
  return o.status === ContentStatus.PUBLISHED && o.recordCount > 0;
}

/**
 * Each organization's register position. A public card gets its place among
 * public cards; anything else gets the place it would take if it were
 * published now (one after the public cards above it).
 */
export function registerPositions(rows: SequenceRow[]): Map<string, number> {
  const out = new Map<string, number>();
  let seen = 0;
  for (const r of rows) {
    if (r.public) out.set(r.id, ++seen);
    else out.set(r.id, seen + 1);
  }
  return out;
}

/**
 * The ids in their new order with `id` moved to register position `position`
 * (clamped to 1 … public cards + 1). The card goes in right before the public
 * card now at that position, or right after the last public card when the
 * position is past the end. `rows` may or may not already contain `id`.
 */
export function placeInRegister(rows: SequenceRow[], id: string, position: number): string[] {
  const others = rows.filter((r) => r.id !== id);
  const publicIdx: number[] = [];
  others.forEach((r, i) => {
    if (r.public) publicIdx.push(i);
  });
  const n = Math.min(Math.max(1, Math.trunc(position) || 1), publicIdx.length + 1);
  const at = n <= publicIdx.length ? publicIdx[n - 1] : publicIdx.length ? publicIdx[publicIdx.length - 1] + 1 : 0;
  const ids = others.map((r) => r.id);
  ids.splice(at, 0, id);
  return ids;
}

/** The rows of the sequence whose stored `order` must change to make it 1…N. */
export function sequenceUpdates(
  ids: string[],
  current: Map<string, number>
): { ids: string[]; orders: number[] } {
  const out = { ids: [] as string[], orders: [] as number[] };
  ids.forEach((id, i) => {
    if (current.get(id) !== i + 1) {
      out.ids.push(id);
      out.orders.push(i + 1);
    }
  });
  return out;
}

/* ------------------------------------------------------------ database */

/** Any constant: serialises register reorders across concurrent saves. */
const ORDER_LOCK = 172_401;

type Tx = Prisma.TransactionClient;

/** The whole sequence: every organization in register order, and its stored `order`. */
export async function readRegisterSequence(db: Pick<Tx, "organization">) {
  const rows = await db.organization.findMany({
    orderBy: REGISTER_ORDER_BY,
    select: { id: true, order: true, status: true, _count: { select: { accreditations: true } } },
  });
  return {
    rows: rows.map((r) => ({ id: r.id, public: isOnRegister({ status: r.status, recordCount: r._count.accreditations }) })),
    current: new Map(rows.map((r) => [r.id, r.order])),
  };
}

/**
 * Takes the register-order lock for the rest of the transaction, then reads
 * the sequence. Call it before any write that depends on the order, so two
 * editors saving at once can't interleave.
 */
export async function lockRegisterSequence(tx: Tx) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ORDER_LOCK})`;
  return readRegisterSequence(tx);
}

/**
 * Stores `ids` as the register order (1…N) in one statement, touching only
 * the rows whose value changes. Raw SQL on purpose: shifting a card one place
 * down is not an edit of that card, so its `updatedAt` stays as it was.
 */
export async function writeRegisterSequence(tx: Tx, ids: string[], current: Map<string, number>) {
  const u = sequenceUpdates(ids, current);
  if (u.ids.length === 0) return;
  await tx.$executeRaw`
    UPDATE "Organization" AS o
    SET "order" = v.ord
    FROM unnest(${u.ids}::text[], ${u.orders}::int[]) AS v(id, ord)
    WHERE o.id = v.id`;
}
