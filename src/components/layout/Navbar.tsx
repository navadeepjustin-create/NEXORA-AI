import { LayoutDashboard, LogOut, PlusCircle, Settings, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { validateClientEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function NavbarAuthActions() {
  if (!validateClientEnv().ok) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-hover)]"
        >
          Sign in
        </Link>
        <ThemeToggle />
      </div>
    );
  }

  let isAuthenticated = false;
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    isAuthenticated = Boolean(user);
  } catch {
    isAuthenticated = false;
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
        >
          Get started
        </Link>
        <ThemeToggle />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
      >
        <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Dashboard</span>
      </Link>
      <Link
        href="/setup"
        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
      >
        <PlusCircle className="h-4 w-4" aria-hidden="true" />
        <span>Practice</span>
      </Link>
      <Link
        href="/settings"
        aria-label="Settings"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
        title="Settings"
      >
        <Settings className="h-4 w-4" aria-hidden="true" />
      </Link>
      <ThemeToggle />
      <form action="/auth/signout" method="post">
        <button
          type="submit"
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] transition hover:border-[var(--danger)] hover:text-[var(--danger)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-[var(--text)] sm:text-lg"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-sm">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>AI Interview Coach</span>
        </Link>

        <Suspense
          fallback={
            <div className="flex items-center gap-2">
              <div className="h-9 w-20 animate-pulse rounded-lg bg-[var(--surface)]" />
              <ThemeToggle />
            </div>
          }
        >
          <NavbarAuthActions />
        </Suspense>
      </div>
    </header>
  );
}
