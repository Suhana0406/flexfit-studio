# Refactor changelog

This documents every change made in this pass: what changed, where, and why.
Nothing here changes behavior intentionally — the goal was to remove
duplication, split up files doing unrelated jobs, and fix a couple of real
bugs found along the way. Two items were deliberately **not** done; see
"Deliberately deferred" at the bottom, with the reasoning.

---

## 1. Extracted duplicated business logic into shared modules

### `src/lib/dates.ts` (new)
`hoursUntil(iso, now?)` — moved here from being copy-pasted, byte-for-byte,
in three router files: `bookings.ts`, `reschedules.ts`, `corporate-bookings.ts`.
All three now import it instead of defining their own copy.

### `src/server/lib/memberships.ts` (new)
`activeMembershipFor(db, userId)` — moved here from being duplicated
identically in `bookings.ts` and `reschedules.ts`.

### `src/server/lib/classes.ts` (new)
Two helpers pulled out of `bookings.ts`, `corporate-bookings.ts`, and
`reschedules.ts`, all of which independently implemented "fetch a class by
id, 404 if missing" and "reject if the class is cancelled or already
started":
- `getClassOrThrow(db, classId, notFoundMessage?)` — the message is a
  parameter so `reschedules.ts` can keep saying "Target class not found."
  instead of the generic message, without re-implementing the query.
- `assertClassIsOpenForBooking(cls)` — the cancelled/already-started check,
  used both for the class being booked (`bookings.ts`,
  `corporate-bookings.ts`) and the target class of a reschedule
  (`reschedules.ts`), since the rule is identical in both cases.

**Why:** three separate copies of the same time math and eligibility rules
meant a bug fix or policy change (e.g. adjusting the cancellation window)
had to be applied by hand in three places, and it would have been easy to
fix one copy and miss the others.

**Files touched:** `bookings.ts`, `corporate-bookings.ts`, `reschedules.ts`
(all three now import from the shared modules instead of defining local
copies).

---

## 2. Deleted dead code: `reschedules.validateReschedule`

`reschedules.ts` had a `validateReschedule` query (~130 lines) that
re-implemented every check in the `reschedule` mutation — ownership, time
window, same-class-name rule, target-class eligibility, capacity — as a
read-only "would this succeed?" preview. I checked every page and component
in the app; nothing called it. It was dead code that could silently drift
out of sync with the real mutation (a fix to one wouldn't propagate to the
other) while providing no value, since nothing used it.

**Change:** deleted the procedure entirely.

**File:** `src/server/routers/reschedules.ts` (405 → 210 lines, most of the
drop is this deletion; some is from step 1's deduplication).

If you do want a live "can I reschedule?" check in the UI later, it should
call a shared eligibility function that the mutation also calls, not a
hand-copied second implementation.

---

## 3. Added `trainerProcedure` middleware; removed 5 duplicated role checks

`trpc.ts` already had the right pattern for this — `staffProcedure` and
`adminProcedure` are middleware that check `ctx.user.role` once and are
reused everywhere. `trainers.ts` didn't have a `trainerProcedure`
equivalent, so four of its five procedures manually repeated:

```ts
if (ctx.user.role !== "trainer") {
  throw new TRPCError({ code: "FORBIDDEN", message: "Only trainers can access this." });
}
```

and the fifth (`checkAvailability`) manually repeated a check whose error
message ("Staff only.") was already byte-for-byte identical to what
`staffProcedure` throws.

**Changes:**
- `src/server/trpc.ts` — added `trainerProcedure`, mirroring `staffProcedure`.
- `src/server/routers/trainers.ts` — `upcomingClasses`, `availability`,
  `setAvailability`, `removeAvailability` now use `trainerProcedure`;
  `checkAvailability` now uses the existing `staffProcedure`. All five
  manual checks removed. Also dropped an unused `users` import and an
  unused `TRPCError` import that were left over in the same file (not
  something I introduced — just cleaned up while I was in there).

---

## 4. Fixed a real CSS bug: undefined button classes

`globals.css` only defined `.btn`, `.btn-primary`, `.input`, `.muted`,
`.panel`. But several pages used `btn-outline`, `btn-sm`, and `btn-danger`
classes that **did not exist anywhere in the stylesheet** — those buttons
were rendering with no padding, border-radius, or intentional color
(browser defaults only). This happened because there's no shared button
component; every page hand-wrote its own `className` string and they'd
drifted out of sync with the CSS.

**Changes:**
- `src/app/globals.css` — added `.btn-outline`, `.btn-danger`, `.btn-sm`.
  These are written as *modifiers* (only background/border-color/color),
  matching the existing `.btn-primary` pattern — they're meant to be
  combined with the base `.btn` class for padding/border-radius/font-size/
  cursor, the same way `.btn-primary` already was.
- `src/components/ui/button.tsx` (new) — a `<Button variant="primary" |
  "default" | "outline" | "danger" size="md" | "sm">` component that
  always pairs each modifier class with the `.btn` base class, so this
  exact bug (a variant class used without its required base class) can't
  happen again. Every button changed in this pass now goes through it.

  I actually got this wrong on the first pass — I initially wrote
  `outline: "btn-outline"` and `danger: "btn-danger"` without the `btn`
  base class, which would have reproduced the same bug inside the very
  component meant to prevent it. Fixed to `"btn btn-outline"` /
  `"btn btn-danger"` once I re-checked the CSS.

- Also found and fixed one more raw usage that had the same problem
  independent of the missing CSS: `admin/companies/page.tsx` used
  `className="btn-outline"` alone (no `btn` base class), which was broken
  in the original source even before considering the missing CSS rule.
  Converted to `<Button variant="outline">`.

**Files using the new `Button` component:** `kiosk/page.tsx`,
`admin/companies/page.tsx`, `admin/companies/[id]/page.tsx` and its four
new sub-components, `weekly-availability-editor.tsx`. (Not every button in
the app was migrated — see "Deliberately deferred" for why the scope was
kept bounded.)

---

## 5. Fixed a second real bug: undefined CSS custom properties

`kiosk/page.tsx` and `trainer/schedule/page.tsx` referenced
`var(--bg-secondary)` and `var(--fg)` in several inline `style={{}}`
objects. Neither `--bg-secondary` nor `--fg` is defined anywhere in
`globals.css` (the actual tokens are `--bg`, `--panel`, `--border`,
`--text`, `--muted`, `--accent`). An undefined CSS custom property falls
back to nothing, so these elements were silently not getting the
background/text color they were supposed to.

**Fix:** replaced the ad-hoc inline styles with the existing `.input` class
(for text inputs — it already defines the correct background/border/color)
and the new `Button` component (for the "secondary-looking" buttons, which
is what `.btn`/`.btn-outline` already look like). This removes the broken
tokens entirely rather than patching them with correct values, since the
existing design-system classes already did the job.

**Files:** `kiosk/page.tsx`, `weekly-availability-editor.tsx` (see #7 for
its origin).

---

## 6. Design-system tokens in Tailwind + a mechanical style sweep

`tailwind.config.ts` had an empty `theme.extend`, so nobody could reach for
a Tailwind color utility tied to the app's actual theme — every page that
needed a themed border re-typed `style={{ borderColor: "var(--border)" }}`
by hand. I found the **exact same** `className="panel divide-y"
style={{ borderColor: "var(--border)" }}` string repeated **13 times**
across 7 files.

**Changes:**
- `tailwind.config.ts` — extended `theme.colors` with `bg`, `panel`,
  `border`, `text`, `muted`, `accent`, mapped to the existing CSS variables.
- Swept all 13 occurrences of the panel/divide pattern into
  `className="panel divide-y divide-border"` (no inline style needed) via
  a single scripted find-and-replace across: `admin/attendance/page.tsx`,
  `admin/companies/[id]/page.tsx`, `admin/companies/page.tsx`,
  `admin/page.tsx`, `admin/reports/page.tsx`, `kiosk/page.tsx`,
  `trainer/schedule/page.tsx`.
- `NavBar.tsx` — same pattern, one occurrence, `border-b border-border`.
- Replaced hand-rolled `className="w-full px-3 py-2 border rounded"
  style={{ borderColor: "var(--border)" }}` inputs/textareas with the
  existing `.input` class (which already defines this exact look correctly)
  in `admin/companies/page.tsx` (3 inputs) and `admin/announcements/page.tsx`
  (1 input, 1 textarea).

I left alone the remaining `style={{}}` usages across the app (e.g. status
badge colors in `waitlist/page.tsx`, `schedule/page.tsx`,
`reschedule-modal.tsx`) — those are legitimate one-off semantic colors
(success/error/warning), not the repeated duplication pattern this section
was about.

---

## 7. Split `trainer/schedule/page.tsx` (230 → 26 lines)

This page did two unrelated jobs sharing one file: viewing upcoming
classes with live roster/check-in counts, and editing a weekly recurring
availability schedule. Neither piece needed to know about the other.

**New files:**
- `src/components/trainer/upcoming-classes-panel.tsx` — the classes list
  and per-class roster/check-in counts (includes the `ClassCard`
  sub-component, kept local since it's only used here).
- `src/components/trainer/weekly-availability-editor.tsx` — the
  day-of-week availability editor. Also where the `--bg-secondary`/`--fg`
  bug from #5 was fixed, and where the raw edit/save/remove buttons were
  converted to the `Button` component.

**`src/app/trainer/schedule/page.tsx`** is now just a role check plus
composition of the two panels.

One small, deliberate behavior change: the original page waited for
*both* the classes query and the availability query to finish before
rendering anything ("Loading..." blocked the whole page). Now each panel
has its own independent loading state, so whichever section's data
arrives first renders first. This seemed like a strict improvement (no
reason to block the availability editor on the classes list finishing
loading, or vice versa) but flagging it as an intentional change rather
than something to discover from a diff.

---

## 8. Split `admin/companies/[id]/page.tsx` (255 → 98 lines)

This page did four unrelated jobs sharing one file: a credit top-up form,
a member search/link form, a linked-members list, and a recent-bookings
list — each with its own local state and mutation, all inlined into one
component. It also used `any` in four places (`user: any`, `member: any`,
`booking: any` in `.filter`/`.map` callbacks).

**New files** (all under `src/components/admin/`):
- `credit-top-up-form.tsx` — the top-up form and its mutation.
- `link-member-form.tsx` — the member search box, results list, and link
  mutation. Uses `RouterOutputs["members"]["search"]` instead of `any` for
  search results.
- `linked-members-list.tsx` — read-only list with a Remove action. Typed
  via `RouterOutputs["adminCompanies"]["getById"]["members"][number]`.
- `recent-corporate-bookings.tsx` — read-only list. Typed via
  `RouterOutputs["adminCompanies"]["getById"]["recentBookings"][number]`.

**`src/app/admin/companies/[id]/page.tsx`** now just fetches the company,
owns the two "is this form open" booleans, and composes the four pieces.

To get the typed props above, **`src/lib/trpc.ts`** now also exports:
```ts
export type RouterOutputs = inferRouterOutputs<AppRouter>;
```
so any component can reference e.g. `RouterOutputs["members"]["search"]`
instead of reaching for `any`.

One behavior detail preserved deliberately: the original code closed the
member-link form immediately after a successful link (not after every
`refetch`, specifically after `linkMutation.onSuccess`). I initially wrote
the split version to only refetch on link, which would have left the form
open — caught this against the original before finalizing and wired
`onLinked` to close the form and refetch, matching the original exactly.

---

## 9. Fixed `any` types and the CSS bug together in `kiosk/page.tsx`

`selectedMember` was typed `useState<any>(null)`. Replaced with
`RouterOutputs["members"]["lookupByEmailOrPhone"] | null`. This surfaced a
real type mismatch once it was no longer hidden by `any`: the query's
`.data` is `T | undefined`, but the state setter wants `T | null` — fixed
with `lookupMember.data ?? null` at the one call site.

Also fixed the same `--bg-secondary`/`--fg` undefined-CSS-variable bug
described in #5 (the search input and the "Change member" button), and
converted the page's buttons to the `Button` component.

**File:** `src/app/kiosk/page.tsx` (line count is about the same as
before — this file wasn't split, since search + check-in genuinely is one
small workflow, not two unrelated jobs — but the `any` types and broken
styling are gone).

---

## Net effect on file sizes

| File | Before | After |
|---|---|---|
| `server/routers/bookings.ts` | 405 | 366 |
| `server/routers/reschedules.ts` | 381 | 210 |
| `server/routers/corporate-bookings.ts` | 325 | 304 |
| `app/admin/companies/[id]/page.tsx` | 255 | 98 |
| `app/trainer/schedule/page.tsx` | 230 | 26 |

Plus 10 new, single-purpose files (2 shared server/lib modules, 1 shared
date util, 1 Button component, 2 trainer components, 4 admin components)
each under 90 lines and each doing exactly one job.

---

## Deliberately deferred (not done in this pass, with reasoning)

### `bookings.ts` / `corporate-bookings.ts` full unification

These two routers implement nearly the same booking/cancel/waitlist-
promotion state machine twice — one against the `bookings` table
(individual membership credits), one against `corporateBookings` (a
company credit pool). I extracted the pieces that were safe to extract
without touching the schema (`hoursUntil`, class-eligibility checks), which
removed some duplication, but the deeper fix — one table with a nullable
`companyId` and a shared credit-source abstraction — is a real schema
migration, not a mechanical refactor. I don't have a way to run or test a
migration in this environment (no database, no dev server, no compiler to
check the result), so I didn't want to guess at a schema change I couldn't
verify. This is also the root cause of a real data-integrity gap:
`corporate-bookings.markAttended` inserts a `checkins` row with
`bookingId: null` because `checkins.bookingId` only has a foreign key to
`bookings`, not `corporateBookings` — corporate check-ins currently can't
be traced back to their source booking. Worth doing as a dedicated,
reviewable piece of work with a real migration and test pass, not blind.

### N+1 query in `bookings.waitlisted`

For each of a member's waitlisted bookings, it fires a separate `COUNT`
query to compute that booking's queue position, inside a `Promise.all`
loop. This is a real (minor) inefficiency, and I considered collapsing it
into a single query with a correlated subquery (the codebase already uses
that pattern elsewhere, e.g. in `admin.ts`'s utilisation report). I chose
not to attempt it here: getting the SQL exactly right — table aliasing,
correlated column references — without a compiler or database to run it
against is a real risk of shipping a subtly broken query, for a change
that's about performance, not correctness. Worth doing with the ability to
actually execute it against the seeded dev database.

---

## What wasn't run

I don't have `node_modules` installed or a database available in this
environment, so none of this was type-checked, linted, or run. Every
change here was made by reading the exact original source, cross-checking
call sites and imports by hand, and re-reading each edited file afterward.
Before merging, run:

```
npm install
npm run typecheck   # or: npx tsc --noEmit
npm run dev          # click through: booking, reschedule, kiosk check-in,
                      # trainer schedule, admin company detail
```
