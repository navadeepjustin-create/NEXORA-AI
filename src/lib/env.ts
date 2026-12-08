import { z } from "zod";

const httpUrlSchema = z
  .string()
  .trim()
  .min(1, "Must be set")
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http:// or https:// URL" }
  );

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: httpUrlSchema,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().trim().min(1, "Must be set"),
  NEXT_PUBLIC_SITE_URL: httpUrlSchema,
  NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: z
    .enum(["true", "false"])
    .optional(),
});

export const serverEnvSchema = clientEnvSchema.extend({
  GEMINI_API_KEY: z.string().trim().min(1, "Must be set"),
  GEMINI_MODEL: z.string().trim().min(1, "Must be set"),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export interface EnvFieldError {
  key: string;
  message: string;
}

export type EnvValidationResult<T> =
  | {
      ok: true;
      data: T;
      missing: string[];
      errors: EnvFieldError[];
      formattedMessage: null;
    }
  | {
      ok: false;
      data: null;
      missing: string[];
      errors: EnvFieldError[];
      formattedMessage: string;
    };

export const REQUIRED_SERVER_ENV_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "NEXT_PUBLIC_SITE_URL",
] as const;

export const REQUIRED_CLIENT_ENV_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SITE_URL",
] as const;

export function getRawClientEnv(): Record<string, string | undefined> {
  return {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_GOOGLE_AUTH_ENABLED:
      process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === undefined ||
      process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === ""
        ? undefined
        : process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED,
  };
}

export function getRawServerEnv(): Record<string, string | undefined> {
  return {
    ...getRawClientEnv(),
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
  };
}

function formatValidationFailure<T>(
  raw: Record<string, string | undefined>,
  result: z.ZodSafeParseError<T>
): EnvValidationResult<T> {
  const errors: EnvFieldError[] = result.error.issues.map((issue) => {
    const key = String(issue.path[0] ?? "ENV");
    const rawValue = raw[key];
    const isMissing = rawValue === undefined || rawValue.trim() === "";
    return {
      key,
      message: isMissing ? "Missing required environment variable" : issue.message,
    };
  });

  const missing = Array.from(new Set(errors.map((e) => e.key)));
  const lines = errors.map((e) => `  - ${e.key}: ${e.message}`);
  const formattedMessage = [
    "Environment validation failed. Please configure the following variable(s) in .env.local (see .env.example and docs/SETUP.md):",
    ...lines,
  ].join("\n");

  return {
    ok: false,
    data: null,
    missing,
    errors,
    formattedMessage,
  };
}

export function validateClientEnv(
  raw: Record<string, string | undefined> = getRawClientEnv()
): EnvValidationResult<ClientEnv> {
  const parsed = clientEnvSchema.safeParse(raw);
  if (parsed.success) {
    return {
      ok: true,
      data: parsed.data,
      missing: [],
      errors: [],
      formattedMessage: null,
    };
  }
  return formatValidationFailure(raw, parsed);
}

export function validateServerEnv(
  raw: Record<string, string | undefined> = getRawServerEnv()
): EnvValidationResult<ServerEnv> {
  const parsed = serverEnvSchema.safeParse(raw);
  if (parsed.success) {
    return {
      ok: true,
      data: parsed.data,
      missing: [],
      errors: [],
      formattedMessage: null,
    };
  }
  return formatValidationFailure(raw, parsed);
}

export class EnvValidationError extends Error {
  readonly missing: string[];
  readonly errors: EnvFieldError[];

  constructor(result: Extract<EnvValidationResult<unknown>, { ok: false }>) {
    super(result.formattedMessage);
    this.name = "EnvValidationError";
    this.missing = result.missing;
    this.errors = result.errors;
  }
}

export function getServerEnv(): ServerEnv {
  const result = validateServerEnv();
  if (!result.ok) {
    throw new EnvValidationError(result);
  }
  return result.data;
}

export function getClientEnv(): ClientEnv {
  const result = validateClientEnv();
  if (!result.ok) {
    throw new EnvValidationError(result);
  }
  return result.data;
}
