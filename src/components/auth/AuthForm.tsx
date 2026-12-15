"use client";

import { Eye, EyeOff, KeyRound, Loader2, Mail } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthFormProps {
  mode: "login" | "signup" | "forgot-password";
  googleEnabled: boolean;
  envReady: boolean;
  nextPath?: string;
  initialError?: string | null;
}

export function AuthForm({
  mode,
  googleEnabled,
  envReady,
  nextPath = "/dashboard",
  initialError = null,
}: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(null);

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/dashboard";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!envReady) {
      setError(
        "Supabase environment variables are missing. Configure .env.local first."
      );
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "forgot-password") {
        const { error: resetError } =
          await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/settings")}`,
          });
        if (resetError) {
          setError(resetError.message);
          return;
        }
        setNotice(
          "If an account exists for that email, we sent a password reset link. Open it to continue to Settings and update your password."
        );
        return;
      }

      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        router.push(safeNext);
        router.refresh();
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/dashboard")}`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setNotice(
        "Check your email inbox for a confirmation link to activate your NEXORA AI account, then sign in."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    if (!envReady) {
      setError(
        "Supabase environment variables are missing. Configure .env.local first."
      );
      return;
    }

    setError(null);
    setGoogleLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
        setGoogleLoading(false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to start Google sign-in."
      );
      setGoogleLoading(false);
    }
  }

  const title =
    mode === "login"
      ? "Sign in to NEXORA AI"
      : mode === "signup"
      ? "Create your NEXORA account"
      : "Reset your password";

  const subtitle =
    mode === "login"
      ? "Continue your coaching sessions and track performance."
      : mode === "signup"
      ? "Unlock all 10 AI coaches and personalized progress analytics."
      : "Enter your account email and we will send you a secure reset link.";

  return (
    <div className="nexora-card mx-auto w-full max-w-md space-y-6 p-6 sm:p-8">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text)]">
          {mode === "forgot-password" ? (
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          ) : (
            <BrandMark className="h-5 w-5" />
          )}
        </div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text)]">
          {title}
        </h1>
        <p className="text-sm text-[var(--text-muted)]">{subtitle}</p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--text)]"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-[var(--success)]/40 bg-[var(--success-soft)] px-4 py-3 text-sm text-[var(--text)]"
        >
          {notice}
        </div>
      )}

      {googleEnabled && mode !== "forgot-password" && (
        <>
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading || loading || !envReady}
            className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text)] transition hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {googleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
            )}
            <span>Continue with Google</span>
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[var(--border)]" />
            <span className="mx-3 text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              or with email
            </span>
            <div className="flex-grow border-t border-[var(--border)]" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="auth-email"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
          >
            Email address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="pl-10"
            />
          </div>
        </div>

        {mode !== "forgot-password" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Password
              </label>
              {mode === "login" && (
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative">
              <Input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={loading}
          disabled={googleLoading || !envReady}
          className="w-full"
        >
          {mode === "login"
            ? "Sign in"
            : mode === "signup"
            ? "Create account"
            : "Send reset link"}
        </Button>
      </form>

      <p className="text-center text-sm text-[var(--text-muted)]">
        {mode === "login" ? (
          <>
            Need an account?{" "}
            <Link
              href="/signup"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Sign up
            </Link>
          </>
        ) : mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            Remembered your password?{" "}
            <Link
              href="/login"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Back to sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
