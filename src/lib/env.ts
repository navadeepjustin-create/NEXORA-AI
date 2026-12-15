import { z } from "zod";

const PLACEHOLDER_FRAGMENTS = [
  "your-project-ref",
  "your-supabase-anon-key",
  "your-gemini-api-key",
  "replace-with",
  "changeme",
];

export const DEPRECATED_GEMINI_MODEL_PATTERN =
  /^(models\/)?gemini-(1\.0|1\.5|2\.0|2\.5)\b/i;

export function isPlaceholderValue(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return PLACEHOLDER_FRAGMENTS.some((fragment) => normalized.includes(fragment));
}

const httpUrlSchema = z
  .string()
  .trim()
  .min(1, "Must be set")
  .refine((value) => !isPlaceholderValue(value), {
    message: "Replace example placeholder with your real project URL",
  })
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

const secretStringSchema = z
  .string()
  .trim()
  .min(1, "Must be set")
  .refine((value) => !isPlaceholderValue(value), {
    message: "Replace example placeholder with your real credential",
  });

export const geminiModelSchema = z
  .string()
  .trim()
  .min(1, "Must be set")
  .refine((value) => !isPlaceholderValue(value), {
    message: "Replace placeholder with a valid Gemini model ID",
  })
  .refine((value) => !DEPRECATED_GEMINI_MODEL_PATTERN.test(value), {
    message:
      "Deprecated legacy Gemini model; use a current model such as gemini-4-hydrogen",
  });

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: httpUrlSchema,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: secretStringSchema,
  NEXT_PUBLIC_SITE_URL: httpUrlSchema,
  NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: z.enum(["true", "false"]).optional(),
});

export const serverEnvSchema = clientEnvSchema.extend({
  GEMINI_API_KEY: secretStringSchema,
  GEMINI_MODEL: geminiModelSchema,
  GEMINI_FALLBACK_MODEL: geminiModelSchema.optional(),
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
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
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
    GEMINI_FALLBACK_MODEL:
      process.env.GEMINI_FALLBACK_MODEL === undefined ||
      process.env.GEMINI_FALLBACK_MODEL.trim() === ""
        ? undefined
        : process.env.GEMINI_FALLBACK_MODEL,
  };
}

function formatValidationFailure<T>(
  raw: Record<string, string | undefined>,
  result: z.ZodSafeParseError<T>
): EnvValidationResult<T> {
  const seenKeys = new Set<string>();
  const errors: EnvFieldError[] = [];

  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "ENV");
    if (seenKeys.has(key)) {
      continue;
    }
    seenKeys.add(key);
    const rawValue = raw[key];
    const isMissing = rawValue === undefined || rawValue.trim() === "";
    errors.push({
      key,
      message: isMissing ? "Missing required environment variable" : issue.message,
    });
  }

  const missing = Array.from(seenKeys);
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

function normalizeRawEnv(
  raw: Record<string, string | undefined>
): Record<string, string | undefined> {
  return {
    ...raw,
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      raw.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      raw.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}

export function validateClientEnv(
  raw: Record<string, string | undefined> = getRawClientEnv()
): EnvValidationResult<ClientEnv> {
  const normalized = normalizeRawEnv(raw);
  const parsed = clientEnvSchema.safeParse(normalized);
  if (parsed.success) {
    return {
      ok: true,
      data: parsed.data,
      missing: [],
      errors: [],
      formattedMessage: null,
    };
  }
  return formatValidationFailure(normalized, parsed);
}

export function validateServerEnv(
  raw: Record<string, string | undefined> = getRawServerEnv()
): EnvValidationResult<ServerEnv> {
  const normalized = normalizeRawEnv(raw);
  const parsed = serverEnvSchema.safeParse(normalized);
  if (parsed.success) {
    return {
      ok: true,
      data: parsed.data,
      missing: [],
      errors: [],
      formattedMessage: null,
    };
  }
  return formatValidationFailure(normalized, parsed);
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
