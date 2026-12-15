import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

const DEPRECATED_MODEL_RE = /^(models\/)?gemini-(1\.0|1\.5|2\.0|2\.5)\b/i;
const PLACEHOLDER_FRAGMENTS = [
  "your-project-ref",
  "your-supabase-anon-key",
  "your-gemini-api-key",
  "replace-with",
  "changeme",
];

function isValidEnvValue(key, value) {
  if (!value || !value.trim()) {
    return { ok: false, reason: "missing or empty" };
  }
  const lower = value.trim().toLowerCase();
  if (PLACEHOLDER_FRAGMENTS.some((frag) => lower.includes(frag))) {
    return { ok: false, reason: "still contains example placeholder" };
  }
  if (
    key === "NEXT_PUBLIC_SUPABASE_URL" ||
    key === "NEXT_PUBLIC_SITE_URL"
  ) {
    try {
      const parsed = new URL(value.trim());
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { ok: false, reason: "must start with http:// or https://" };
      }
    } catch {
      return { ok: false, reason: "invalid URL" };
    }
  }
  if (key === "GEMINI_MODEL" && DEPRECATED_MODEL_RE.test(value.trim())) {
    return {
      ok: false,
      reason: "deprecated legacy model; use gemini-4-hydrogen",
    };
  }
  return { ok: true };
}

async function verifySupabase(url, anonKey) {
  const baseUrl = url.replace(/\/$/, "");
  const authRes = await fetch(`${baseUrl}/auth/v1/settings`, {
    headers: { apikey: anonKey },
    signal: AbortSignal.timeout(5000),
  });

  if (!authRes.ok) {
    return {
      ok: false,
      error: `Auth settings endpoint returned HTTP ${authRes.status}`,
    };
  }

  const authJson = await authRes.json().catch(() => null);
  const googleEnabled = Boolean(authJson?.external?.google);
  const emailEnabled = authJson?.external?.email !== false;

  const supabase = createClient(baseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const missingTables = [];
  const otherErrors = [];

  for (const table of [
    "profiles",
    "sessions",
    "answers",
    "coach_conversations",
    "coach_messages",
    "coach_progress",
    "user_preferences",
    "usage_events",
    "saved_items",
  ]) {
    const { error } = await supabase.from(table).select("id").limit(1);
    if (error) {
      if (
        error.code === "PGRST205" ||
        error.code === "42P01" ||
        /could not find the table|does not exist/i.test(error.message)
      ) {
        missingTables.push(table);
      } else {
        otherErrors.push(`${table}: ${error.message}`);
      }
    }
  }

  return {
    ok: missingTables.length === 0 && otherErrors.length === 0,
    emailEnabled,
    googleEnabled,
    missingTables,
    error:
      missingTables.length > 0
        ? `Missing table(s) in Supabase public schema: ${missingTables.join(", ")}. Run supabase/schema.sql in Supabase SQL Editor.`
        : otherErrors.length > 0
        ? otherErrors.join("; ")
        : null,
  };
}

async function verifyGemini(apiKey, model, fallbackModel) {
  const ai = new GoogleGenAI({ apiKey });
  const candidates = fallbackModel && fallbackModel !== model ? [model, fallbackModel] : [model];
  let lastError = null;

  for (const target of candidates) {
    try {
      const interaction = await ai.interactions.create(
        {
          model: target,
          input: "Reply with the single word OK.",
          store: false,
        },
        { timeout_ms: 15000, maxRetries: 0, retries: { strategy: "none" } }
      );
      const text = interaction?.output_text?.trim();
      if (text) {
        return {
          ok: true,
          model: target,
          usedFallback: target !== model,
        };
      }
      lastError = "Gemini returned an empty response.";
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  return { ok: false, error: lastError ?? "Gemini check failed." };
}

async function main() {
  const cwd = process.cwd();
  loadEnvFile(path.join(cwd, ".env.local"));
  loadEnvFile(path.join(cwd, ".env"));

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  }

  const requiredKeys = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SITE_URL",
    "GEMINI_API_KEY",
    "GEMINI_MODEL",
  ];

  console.log("=== NEXORA AI Environment & Connection Check ===\n");
  let hasEnvErrors = false;

  for (const key of requiredKeys) {
    const check = isValidEnvValue(key, process.env[key]);
    if (check.ok) {
      console.log(`  [OK]      ${key}`);
    } else {
      hasEnvErrors = true;
      console.log(`  [MISSING] ${key}: ${check.reason}`);
    }
  }

  console.log("");

  const supabaseReady =
    isValidEnvValue("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL).ok &&
    isValidEnvValue("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).ok;

  let allPassed = !hasEnvErrors;

  if (!supabaseReady) {
    console.log("  [SKIP]    Supabase live test (credentials missing)");
    allPassed = false;
  } else {
    try {
      const sb = await verifySupabase(
        process.env.NEXT_PUBLIC_SUPABASE_URL.trim(),
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.trim()
      );
      if (sb.ok) {
        console.log(
          `  [OK]      Supabase connected (email=${sb.emailEnabled}, google=${sb.googleEnabled}, schema=ready)`
        );
      } else {
        allPassed = false;
        if (typeof sb.emailEnabled === "boolean") {
          console.log(
            `  [OK]      Supabase Auth connected (email=${sb.emailEnabled}, google=${sb.googleEnabled})`
          );
        }
        console.log(`  [FAIL]    Supabase Schema: ${sb.error}`);
      }
    } catch (err) {
      allPassed = false;
      console.log(
        `  [FAIL]    Supabase connection failed: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  const geminiReady =
    isValidEnvValue("GEMINI_API_KEY", process.env.GEMINI_API_KEY).ok &&
    isValidEnvValue("GEMINI_MODEL", process.env.GEMINI_MODEL).ok;

  if (!geminiReady) {
    console.log("  [SKIP]    Gemini live test (API key or valid model missing)");
    allPassed = false;
  } else {
    try {
      const gm = await verifyGemini(
        process.env.GEMINI_API_KEY.trim(),
        process.env.GEMINI_MODEL.trim(),
        process.env.GEMINI_FALLBACK_MODEL?.trim()
      );
      if (gm.ok) {
        console.log(
          `  [OK]      Gemini connected (model=${gm.model}${gm.usedFallback ? ", via GEMINI_FALLBACK_MODEL" : ""})`
        );
      } else {
        allPassed = false;
        console.log(`  [FAIL]    Gemini: ${gm.error}`);
      }
    } catch (err) {
      allPassed = false;
      console.log(
        `  [FAIL]    Gemini connection failed: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  console.log("");
  process.exit(allPassed ? 0 : 1);
}

main();
