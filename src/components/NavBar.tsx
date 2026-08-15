"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { trpc } from "@/lib/trpc";

/** Exact-match by default; `startsWith` lets a parent link (e.g. "/admin")
 * stay highlighted for its sub-pages that don't have their own nav item. */
function navLinkClass(
  pathname: string,
  href: string,
  { matchChildren = false, exclude = [] as string[] } = {},
) {
  const isExcluded = exclude.includes(pathname);
  const active =
    !isExcluded &&
    (href === "/"
      ? pathname === "/"
      : pathname === href || (matchChildren && pathname.startsWith(href + "/")));
  return `nav-link${active ? " nav-link-active" : ""}`;
}

export function NavBar() {
  const router = useRouter();
  const pathname = usePathname();
  const utils = trpc.useUtils();
  const { data: user } = trpc.auth.me.useQuery();
  const { data: unreadCount } = trpc.notifications.unreadCount.useQuery(undefined, {
    enabled: !!user,
    refetchInterval: 30000,
  });

  const logout = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.invalidate();
      router.push("/login");
    },
  });

  return (
    <header className="border-b border-border">
      <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-4">
        <Link href="/" className="font-semibold tracking-tight">
          FlexFit<span style={{ color: "var(--accent)" }}>.</span>
        </Link>

        <Link href="/schedule" className={navLinkClass(pathname, "/schedule")}>
          Schedule
        </Link>

        {user?.role === "member" && (
          <>
            <Link href="/dashboard" className={navLinkClass(pathname, "/dashboard")}>
              My bookings
            </Link>
            <Link href="/waitlist" className={navLinkClass(pathname, "/waitlist")}>
              Waitlist
            </Link>
          </>
        )}

        {user?.role === "trainer" && (
          <Link href="/trainer/schedule" className={navLinkClass(pathname, "/trainer/schedule")}>
            My schedule
          </Link>
        )}

        {user?.role === "admin" && (
          <>
            <Link
              href="/admin"
              className={navLinkClass(pathname, "/admin", {
                matchChildren: true,
                exclude: ["/admin/attendance"],
              })}
            >
              Admin
            </Link>
            <Link href="/admin/attendance" className={navLinkClass(pathname, "/admin/attendance")}>
              Attendance
            </Link>
          </>
        )}

        {(user?.role === "admin" || user?.role === "trainer") && (
          <Link href="/kiosk" className={navLinkClass(pathname, "/kiosk")}>
            Kiosk
          </Link>
        )}

        <div className="ml-auto flex items-center gap-3">
          {user && (
            <Link href="/notifications" className="relative">
              <span className="text-sm">🔔</span>
              {unreadCount && unreadCount > 0 && (
                <span
                  className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>
          )}
          {user ? (
            <>
              <span className="text-sm muted">{user.name}</span>
              <button
                className="btn"
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
              >
                Sign out
              </button>
            </>
          ) : (
            <Link href="/login" className="btn">
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
