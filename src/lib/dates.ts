/**
 * Hours between `now` and the given ISO timestamp. Negative once the
 * timestamp is in the past.
 *
 * Previously copy-pasted, byte-for-byte, in bookings.ts, reschedules.ts,
 * and corporate-bookings.ts. Any change to this math (e.g. accounting for
 * timezones) had to be made in three places by hand. Now there's one.
 */
export function hoursUntil(iso: string, now = new Date()): number {
  return (new Date(iso).getTime() - now.getTime()) / 36e5;
}
