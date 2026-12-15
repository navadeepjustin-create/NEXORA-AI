"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

type ThemeMode = "dark" | "light";

const STORAGE_KEY = "ai-coach-theme";
const THEME_EVENT = "ai-coach-theme-change";

function getResolvedTheme(): ThemeMode {
  if (typeof document === "undefined") {
    return "dark";
  }
  const explicit = document.documentElement.getAttribute("data-theme");
  if (explicit === "light" || explicit === "dark") {
    return explicit;
  }
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: light)").matches
  ) {
    return "light";
  }
  return "dark";
}

function subscribeToTheme(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", callback);

  const media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: light)")
      : null;
  media?.addEventListener("change", callback);

  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", callback);
    media?.removeEventListener("change", callback);
  };
}

export function ThemeToggle() {
  const resolvedTheme = useSyncExternalStore<ThemeMode | null>(
    subscribeToTheme,
    getResolvedTheme,
    () => null
  );

  function toggleTheme() {
    const current = resolvedTheme ?? "dark";
    const next: ThemeMode = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore private browsing storage errors
    }
    window.dispatchEvent(new Event(THEME_EVENT));
    void fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: next }),
    }).catch(() => {
      // Ignore if unauthenticated or offline
    });
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        resolvedTheme
          ? `Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`
          : "Toggle color theme"
      }
      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--border-hover)] hover:text-[var(--text)]"
      title={resolvedTheme ? `Current: ${resolvedTheme} mode` : "Toggle theme"}
    >
      {resolvedTheme === "light" ? (
        <Moon className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Sun className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
