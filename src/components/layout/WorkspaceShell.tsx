"use client";

import {
  ChevronLeft,
  ChevronRight,
  Compass,
  LayoutDashboard,
  PlayCircle,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CoachIcon } from "@/components/coaches/CoachIcon";
import { PageTransition } from "@/components/ui/States";
import { COACH_CATALOG } from "@/lib/coaches/catalog";

const PRIMARY_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/coaches", label: "Marketplace", icon: Compass },
  { href: "/setup", label: "Interview Setup", icon: PlayCircle },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-0 lg:gap-6 lg:px-6">
      <aside
        aria-label="Workspace sidebar"
        className={`hidden shrink-0 border-r border-[var(--border)] py-6 pr-4 lg:flex lg:flex-col ${
          collapsed ? "w-[74px]" : "w-64"
        } transition-all duration-200`}
      >
        <div className="sticky top-24 flex max-h-[calc(100vh-7rem)] flex-col justify-between gap-6 overflow-y-auto pr-1">
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              {!collapsed && (
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Workspace
                </span>
              )}
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--border-hover)] hover:text-[var(--text)]"
              >
                {collapsed ? (
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            <nav className="space-y-1">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/coaches" &&
                    pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] shadow-xs"
                        : "border border-transparent text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-1.5 border-t border-[var(--border)] pt-4">
              {!collapsed && (
                <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  AI Coaches
                </p>
              )}
              {COACH_CATALOG.map((coach) => {
                const active = pathname === coach.href;
                return (
                  <Link
                    key={coach.slug}
                    href={coach.href}
                    title={collapsed ? coach.name : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] shadow-xs"
                        : "border border-transparent text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
                    }`}
                  >
                    <CoachIcon slug={coach.slug} className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{coach.name}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-12">
        <div className="flex gap-2 overflow-x-auto border-b border-[var(--border)] px-4 py-2.5 lg:hidden">
          {COACH_CATALOG.map((coach) => {
            const active = pathname === coach.href;
            return (
              <Link
                key={coach.slug}
                href={coach.href}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border-[var(--badge-border)] bg-[var(--badge-bg)] text-[var(--badge-text)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
                }`}
              >
                <CoachIcon slug={coach.slug} className="h-3.5 w-3.5" />
                <span>{coach.name.replace(" Coach", "")}</span>
              </Link>
            );
          })}
        </div>
        <PageTransition>{children}</PageTransition>
      </div>
    </div>
  );
}
