import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { classes, type GymClass } from "@/db/schema";
import type { db as Db } from "@/db";
import { hoursUntil } from "@/lib/dates";

/**
 * Fetches a class by id or throws NOT_FOUND. `notFoundMessage` lets callers
 * keep their existing wording (e.g. reschedules.ts says "Target class not
 * found." instead of the generic message) without re-implementing the query.
 */
export async function getClassOrThrow(
  db: typeof Db,
  classId: number,
  notFoundMessage = "Class not found.",
): Promise<GymClass> {
  const cls = await db.select().from(classes).where(eq(classes.id, classId)).get();
  if (!cls) {
    throw new TRPCError({ code: "NOT_FOUND", message: notFoundMessage });
  }
  return cls;
}

/**
 * Throws if a class can no longer be booked into (cancelled or already
 * started). Used for both the class being booked (bookings.ts,
 * corporate-bookings.ts) and the target class of a reschedule
 * (reschedules.ts) — the rule is identical in both cases.
 */
export function assertClassIsOpenForBooking(cls: GymClass) {
  if (cls.cancelled) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "This class has been cancelled.",
    });
  }
  if (hoursUntil(cls.startsAt) <= 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "This class has already started.",
    });
  }
}
