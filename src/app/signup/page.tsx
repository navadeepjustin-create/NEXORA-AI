import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { EnvBanner } from "@/components/common/EnvBanner";
import { validateClientEnv } from "@/lib/env";
import { isGoogleAuthConfigured } from "@/lib/supabase/auth-config";

export const metadata: Metadata = {
  title: "Sign Up",
};

async function SignupContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const envReady = validateClientEnv().ok;
  const googleEnabled = await isGoogleAuthConfigured();

  return (
    <div className="coach-subtle-grid relative flex min-h-[calc(100vh-3.5rem)] flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <div className="relative z-10 w-full max-w-md space-y-6">
        <EnvBanner />
        <AuthForm
          mode="signup"
          googleEnabled={googleEnabled}
          envReady={envReady}
          nextPath={params.next}
          initialError={params.error}
        />
      </div>
    </div>
  );
}

export default function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="h-96 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      }
    >
      <SignupContent searchParams={searchParams} />
    </Suspense>
  );
}
