"use client";

import { Compass, LayoutDashboard, LogOut, Menu, Settings, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CoachIcon } from "@/components/coaches/CoachIcon";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { buttonClasses } from "@/components/ui/Button";
import { COACH_CATALOG } from "@/lib/coaches/catalog";

export function NavbarClientActions({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <nav
        aria-label="Primary navigation"
        className="hidden items-center gap-1 md:flex"
      >
        <Link
          href="/coaches"
          className="rounded-md px-3 py-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
        >
          AI Coaches
        </Link>
        <Link
          href="/setup"
          className="rounded-md px-3 py-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
        >
          Interview Coach
        </Link>
        {isAuthenticated && (
          <Link
            href="/dashboard"
            className="rounded-md px-3 py-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
          >
            Dashboard
          </Link>
        )}
      </nav>

      <div className="flex items-center gap-2">
        {isAuthenticated ? (
          <>
            <Link
              href="/dashboard"
              className={`hidden sm:inline-flex ${buttonClasses({
                variant: "secondary",
                size: "sm",
              })}`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              Dashboard
            </Link>
            <Link
              href="/setup"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              Start Coaching
            </Link>
            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className="hidden h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--border-hover)] hover:text-[var(--text)] sm:inline-flex"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Link>
            <ThemeToggle />
            <form action="/auth/signout" method="post" className="hidden sm:block">
              <button
                type="submit"
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--danger)] hover:text-[var(--danger)]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </>
        ) : (
          <>
            <Link
              href="/login"
              className="hidden rounded-md px-3 py-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text)] sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              Get Started
            </Link>
            <ThemeToggle />
          </>
        )}

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] md:hidden"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Menu className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-x-0 top-14 z-50 max-h-[calc(100vh-3.5rem)] overflow-y-auto border-b border-[var(--border)] bg-[var(--bg)]/95 p-4 backdrop-blur-md md:hidden">
          <div className="space-y-4">
            <div className="grid gap-1.5">
              <Link
                href="/coaches"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-semibold"
              >
                <Compass className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                Explore All 10 AI Coaches
              </Link>
              {isAuthenticated ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Dashboard
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    Settings
                  </Link>
                  <form action="/auth/signout" method="post">
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className={buttonClasses({ variant: "secondary", size: "md" })}
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileOpen(false)}
                    className={buttonClasses({ variant: "primary", size: "md" })}
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>

            <div className="space-y-1.5 border-t border-[var(--border)] pt-3">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Coaches
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {COACH_CATALOG.map((coach) => (
                  <Link
                    key={coach.slug}
                    href={coach.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text)]"
                  >
                    <CoachIcon
                      slug={coach.slug}
                      className="h-3.5 w-3.5 text-[var(--accent)]"
                    />
                    <span className="truncate">{coach.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
