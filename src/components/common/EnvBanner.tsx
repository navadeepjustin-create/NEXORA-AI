import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { validateServerEnv } from "@/lib/env";

export function EnvBanner() {
  const result = validateServerEnv();
  if (result.ok) {
    return null;
  }

  return (
    <div
      role="alert"
      className="mx-auto my-4 max-w-4xl rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] p-4 text-sm text-[var(--text)]"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warning)]"
          aria-hidden="true"
        />
        <div className="space-y-2">
          <p className="font-semibold">
            Environment setup incomplete — missing or invalid configuration:
          </p>
          <ul className="list-inside list-disc space-y-1 font-mono text-xs text-[var(--text-muted)]">
            {result.errors.map((err) => (
              <li key={err.key}>
                <span className="font-semibold text-[var(--text)]">
                  {err.key}
                </span>
                : {err.message}
              </li>
            ))}
          </ul>
          <p className="text-xs text-[var(--text-muted)]">
            Copy <code className="rounded bg-black/20 px-1 py-0.5">.env.example</code>{" "}
            to <code className="rounded bg-black/20 px-1 py-0.5">.env.local</code>{" "}
            and follow{" "}
            <Link href="/login" className="underline">
              docs/SETUP.md
            </Link>{" "}
            to configure Supabase and Gemini.
          </p>
        </div>
      </div>
    </div>
  );
}
