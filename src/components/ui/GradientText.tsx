import type { ReactNode } from "react";

export function GradientText({
  children,
  className = "",
}: {
  children: ReactNode;
  animated?: boolean;
  className?: string;
}) {
  return (
    <span className={`nexora-gradient-text ${className}`}>
      {children}
    </span>
  );
}
