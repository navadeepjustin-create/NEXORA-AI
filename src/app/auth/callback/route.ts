import { NextResponse, type NextRequest } from "next/server";
import { processAuthCallbackParams } from "@/lib/supabase/auth-callback";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next");

  try {
    const supabase = await createSupabaseServerClient();
    const result = await processAuthCallbackParams({
      supabase,
      code,
      tokenHash,
      type,
      next,
    });

    if (!result.ok) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(result.errorCode)}`
      );
    }

    const forwardedHost = request.headers.get("x-forwarded-host");
    const isLocalEnv = process.env.NODE_ENV === "development";

    if (isLocalEnv) {
      return NextResponse.redirect(`${origin}${result.redirectPath}`);
    }
    if (forwardedHost) {
      return NextResponse.redirect(
        `https://${forwardedHost}${result.redirectPath}`
      );
    }
    return NextResponse.redirect(`${origin}${result.redirectPath}`);
  } catch {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }
}
