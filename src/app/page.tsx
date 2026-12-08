import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Mic,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EnvBanner } from "@/components/common/EnvBanner";
import { ROLE_OPTIONS } from "@/lib/interview/constants";

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: "Role-Calibrated Questions",
    description:
      "One focused prompt at a time tailored to Frontend, Backend, Full-stack, Data, or DevOps at Easy, Medium, or Hard difficulty.",
  },
  {
    icon: Mic,
    title: "Type or Speak Naturally",
    description:
      "Dictate answers hands-free via Web Speech API where supported, or type comfortably on any browser with zero friction.",
  },
  {
    icon: Timer,
    title: "Real Interview Pacing",
    description:
      "Built-in 3-minute countdown per question (skippable anytime) and automatic session resume if you step away mid-round.",
  },
  {
    icon: BarChart3,
    title: "Structured AI Coaching",
    description:
      "Every answer receives a 1–10 rubric score, concrete strengths, actionable improvements, and an ideal model answer—tracked over time.",
  },
];

export default function HomePage() {
  return (
    <div className="coach-subtle-grid">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-14">
        <Suspense fallback={null}>
          <EnvBanner />
        </Suspense>

        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-muted)]">
              <ShieldCheck
                className="h-3.5 w-3.5 text-[var(--accent)]"
                aria-hidden="true"
              />
              <span>Private AI coaching powered by Google Gemini &amp; Supabase</span>
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[var(--text)] sm:text-5xl lg:text-6xl">
              Master technical interviews{" "}
              <span className="text-[var(--accent)]">one question</span> at a
              time.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
              Pick your engineering track and difficulty, answer realistic
              interview prompts by voice or keyboard, and get instant rubric
              scoring with concrete strengths, gaps, and model answers.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/setup"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-[var(--accent-strong)]"
              >
                Start a Practice Session
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold text-[var(--text)] transition hover:bg-[var(--surface-hover)]"
              >
                View Progress Dashboard
              </Link>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {ROLE_OPTIONS.map((role) => (
                <span
                  key={role.value}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)]"
                >
                  {role.label}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="coach-card space-y-5 p-6 shadow-2xl shadow-black/25">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Sample Coaching Report
                  </p>
                  <p className="mt-0.5 text-sm font-semibold">
                    Backend · Medium · Q2 of 5
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--success-soft)] px-3 py-1.5 font-mono text-lg font-bold text-[var(--success)]">
                  8 / 10
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5">
                  <p className="text-xs font-medium text-[var(--text-muted)]">
                    Prompt
                  </p>
                  <p className="mt-1 font-medium text-[var(--text)]">
                    How would you prevent stampeding herd cache misses during a
                    popular key expiration?
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--success)]">
                    Strengths
                  </p>
                  <ul className="space-y-1 text-xs text-[var(--text-muted)]">
                    <li className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]"
                        aria-hidden="true"
                      />
                      <span>
                        Clearly explained singleflight request coalescing and
                        jittered TTLs.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--warning)]">
                    Next Step to Level Up
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Mention stale-while-revalidate serving and distributed lock
                    lease timeouts to guard against slow origin fallbacks.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="coach-card space-y-3 p-5">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-base font-bold text-[var(--text)]">
                  {item.title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
