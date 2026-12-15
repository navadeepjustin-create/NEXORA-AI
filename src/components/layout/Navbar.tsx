import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { NavbarClientActions } from "@/components/layout/NavbarClientActions";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { BrandMark } from "@/components/ui/BrandMark";
import { validateClientEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function NavbarAuthState() {
  if (!validateClientEnv().ok) {
    return <NavbarClientActions isAuthenticated={false} />;
  }

  let isAuthenticated = false;
  try {
    await io();
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    isAuthenticated = Boolean(user);
  } catch {
    isAuthenticated = false;
  }

  return <NavbarClientActions isAuthenticated={isAuthenticated} />;
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2 font-display text-sm font-semibold tracking-tight text-[var(--text)] sm:text-base"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] transition-colors group-hover:border-[var(--border-hover)]">
            <BrandMark className="h-4 w-4" />
          </span>
          <span className="tracking-tight">
            NEXORA <span className="text-[var(--text-muted)] font-medium">AI</span>
          </span>
        </Link>

        <Suspense
          fallback={
            <div className="flex items-center gap-2">
              <div className="h-8 w-24 animate-pulse rounded-md bg-[var(--surface)]" />
              <ThemeToggle />
            </div>
          }
        >
          <NavbarAuthState />
        </Suspense>
      </div>
    </header>
  );
}
