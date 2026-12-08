import { validateClientEnv } from "@/lib/env";

/**
 * Determines whether Google OAuth should be rendered in the login/signup UI.
 * Explicit NEXT_PUBLIC_GOOGLE_AUTH_ENABLED="true" / "false" takes precedence.
 * When unset, safely checks Supabase GoTrue public /auth/v1/settings and
 * defaults to false if unavailable or disabled.
 */
export async function isGoogleAuthConfigured(): Promise<boolean> {
  const explicit = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED;
  if (explicit === "true") {
    return true;
  }
  if (explicit === "false") {
    return false;
  }

  const envCheck = validateClientEnv();
  if (!envCheck.ok) {
    return false;
  }

  try {
    const response = await fetch(
      `${envCheck.data.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "")}/auth/v1/settings`,
      {
        headers: {
          apikey: envCheck.data.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(1500),
      }
    );

    if (!response.ok) {
      return false;
    }

    const payload = (await response.json()) as {
      external?: Record<string, boolean>;
    };
    return payload?.external?.google === true;
  } catch {
    return false;
  }
}
