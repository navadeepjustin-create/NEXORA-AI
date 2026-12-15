import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  glass?: boolean;
  children: ReactNode;
}

export function Card({
  interactive = false,
  glass = false,
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-xl border border-[var(--border)] shadow-[var(--card-shadow)] ${
        glass ? "nexora-glass" : "bg-[var(--surface)]"
      } ${
        interactive ? "nexora-card-interactive" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
