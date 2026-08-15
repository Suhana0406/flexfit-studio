import { and, desc, eq, sql } from "drizzle-orm";
import { memberships } from "@/db/schema";
import type { db as Db } from "@/db";

/**
 * The caller's current active membership, if any (most-recently-expiring
 * one, in case data ever contains overlapping rows).
 *
 * Previously copy-pasted, byte-for-byte, in bookings.ts and reschedules.ts.
 * Individual-member booking flows (as opposed to corporate ones, which use
 * a company credit pool via getCompanyForMember in corporate-bookings.ts)
 * should call this instead of re-querying.
 */
export async function activeMembershipFor(db: typeof Db, userId: number) {
  const today = new Date().toISOString().slice(0, 10);
  return db
    .select()
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, userId),
        eq(memberships.status, "active"),
        sql`${memberships.endDate} >= ${today}`,
      ),
    )
    .orderBy(desc(memberships.endDate))
    .get();
}
