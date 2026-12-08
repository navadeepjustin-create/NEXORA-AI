import { validateServerEnv } from "@/lib/env";

export function register() {
  // Skip startup failure noise during static `next build` on a clean clone
  // without .env.local, while still validating loudly when the server boots.
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return;
  }

  const result = validateServerEnv();
  if (!result.ok) {
    console.warn(`\n[AI Interview Coach] ${result.formattedMessage}\n`);
  }
}
