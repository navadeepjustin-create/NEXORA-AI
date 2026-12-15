import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg border border-[var(--border)] bg-[var(--surface)] ${className}`}
    />
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="nexora-card flex flex-col items-center justify-center space-y-4 px-6 py-14 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-muted)]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="max-w-md space-y-1.5">
        <h2 className="font-display text-xl font-bold text-[var(--text)]">
          {title}
        </h2>
        <p className="text-sm text-[var(--text-muted)]">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function PageTransition({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`animate-nexora-enter ${className}`}>{children}</div>;
}
