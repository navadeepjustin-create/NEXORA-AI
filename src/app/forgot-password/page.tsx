import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { EnvBanner } from "@/components/common/EnvBanner";
import { validateClientEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "Forgot Password",
};

function ForgotPasswordContent() {
  const envReady = validateClientEnv().ok;

  return (
    <div className="coach-subtle-grid relative flex min-h-[calc(100vh-3.5rem)] flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <div className="relative z-10 w-full max-w-md space-y-6">
        <EnvBanner />
        <AuthForm
          mode="forgot-password"
          googleEnabled={false}
          envReady={envReady}
        />
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="h-80 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
