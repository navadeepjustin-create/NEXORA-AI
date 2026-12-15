import { NextResponse } from "next/server";
import { validateClientEnv, validateServerEnv } from "@/lib/env";

export async function GET() {
  const serverResult = validateServerEnv();
  const clientResult = validateClientEnv();

  return NextResponse.json(
    {
      status: serverResult.ok ? "ok" : "needs_configuration",
      env: {
        valid: serverResult.ok,
        missing: serverResult.missing,
        errors: serverResult.errors,
      },
      siteUrl: clientResult.ok ? clientResult.data.NEXT_PUBLIC_SITE_URL : null,
      model: serverResult.ok ? serverResult.data.GEMINI_MODEL : null,
    },
    { status: serverResult.ok ? 200 : 503 }
  );
}
