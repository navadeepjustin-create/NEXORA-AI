import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Cpu,
  Layers,
  Mic,
  ShieldCheck,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CoachCard } from "@/components/coaches/CoachCard";
import { EnvBanner } from "@/components/common/EnvBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { buttonClasses } from "@/components/ui/Button";
import { COACH_CATALOG } from "@/lib/coaches/catalog";

const FEATURED_COACHES = COACH_CATALOG.filter((coach) => coach.featured);

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Select Your Specialist Coach",
    description:
      "Pick from 10 domain-tuned AI coaches—from live scored engineering interviews to interactive culinary, fitness, coding, and study studios.",
  },
  {
    step: "02",
    title: "Practice Inside Purpose-Built Tools",
    description:
      "Work with real timers, voice dictation, recipe builders, active-recall quizzes, BPM metronomes, and multi-turn AI coaching conversations.",
  },
  {
    step: "03",
    title: "Track Mastery Over Time",
    description:
      "Review structured rubric feedback, ideal model answers, role averages, and score trajectories in your private NEXORA analytics hub.",
  },
];

const CAPABILITIES = [
  {
    icon: Cpu,
    title: "Domain-Specific Studios",
    description:
      "Every coach adapts its workspace—interview rubrics, recipe cards, workout sets, quizzes, or code reviews—rather than generic blank chats.",
  },
  {
    icon: Mic,
    title: "Voice & Keyboard Ready",
    description:
      "Speak answers naturally using feature-detected Web Speech API across modern browsers, or compose with keyboard precision anywhere.",
  },
  {
    icon: BarChart3,
    title: "Rubric Scoring & Analytics",
    description:
      "Strict Zod-validated Gemini evaluations score every interview answer 1–10 with strengths, actionable gaps, and visual progress charts.",
  },
  {
    icon: ShieldCheck,
    title: "Private by Architecture",
    description:
      "Supabase Auth with Row Level Security isolates your sessions, answers, and personal progress—with one-click data deletion in Settings.",
  },
];

const WHY_NEXORA = [
  "10 specialized AI coaches unified under one consistent workspace",
  "Powered by server-side Google Gemini with strict schema validation and retries",
  "Works seamlessly across macOS, Windows, Linux, iOS Safari, and Android Chrome",
  "Installable PWA with dark-first studio aesthetics and reduced-motion respect",
];

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="coach-subtle-grid relative overflow-hidden border-b border-[var(--border)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-8%,var(--accent-soft),transparent)]"
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <Suspense fallback={null}>
            <EnvBanner />
          </Suspense>

          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="animate-nexora-enter space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)]">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                  aria-hidden="true"
                />
                <span>10 specialized AI coaches · One workspace</span>
              </div>

              <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text)] sm:text-5xl lg:text-[3.5rem]">
                Your Intelligence.{" "}
                <span className="block text-[var(--accent)] sm:inline">
                  Your Advantage.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
                An all-in-one AI coaching workspace for structured skill
                building. Practice timed technical interviews with strict rubric
                scoring, write and debug code, plan athletic drills, or study
                with persistent progress tracking.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/coaches"
                  className={buttonClasses({ variant: "primary", size: "lg" })}
                >
                  Explore AI Coaches
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/signup"
                  className={buttonClasses({ variant: "secondary", size: "lg" })}
                >
                  Get Started
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border)] pt-5 text-xs font-medium text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Timer
                    className="h-3.5 w-3.5 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  3-min paced mock interviews
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mic
                    className="h-3.5 w-3.5 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  Voice &amp; text input
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers
                    className="h-3.5 w-3.5 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  10 dedicated studios
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-xl">
                <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3">
                  <div>
                    <p className="font-mono text-[11px] font-medium text-[var(--text-muted)]">
                      interview / systems-round
                    </p>
                    <p className="mt-0.5 font-display text-sm font-semibold text-[var(--text)]">
                      Structured Answer Rubric
                    </p>
                  </div>
                  <div className="rounded-md border border-[var(--badge-border)] bg-[var(--badge-bg)] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[var(--badge-text)]">
                    9 / 10
                  </div>
                </div>

                <div className="space-y-3 p-4 text-sm">
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-subtle)]">
                      Question 3 of 5 · Medium
                    </p>
                    <p className="mt-1.5 text-sm font-medium leading-snug text-[var(--text)]">
                      How would you prevent stampeding herd cache misses during a
                      high-traffic key expiration?
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
                      <p className="font-semibold text-[var(--success)]">
                        Strengths
                      </p>
                      <p className="mt-1 leading-relaxed text-[var(--text-muted)]">
                        Singleflight coalescing &amp; jittered TTLs
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
                      <p className="font-semibold text-[var(--accent)]">
                        Improvements
                      </p>
                      <p className="mt-1 leading-relaxed text-[var(--text-muted)]">
                        Stale-while-revalidate fallback bounds
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
                  <span>Private database history</span>
                  <Link
                    href="/coaches"
                    className="inline-flex items-center gap-1 font-medium text-[var(--text)] hover:text-[var(--accent)]"
                  >
                    Browse Marketplace
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured AI Coaches */}
      <section className="mx-auto w-full max-w-6xl space-y-8 px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              Specialist Workspaces
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
              Built for every skill you want to compound
            </h2>
          </div>
          <Link
            href="/coaches"
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            <Compass className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            View All 10 Coaches
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED_COACHES.map((coach) => (
            <CoachCard key={coach.slug} coach={coach} />
          ))}
        </div>
      </section>

      {/* How NEXORA Works */}
      <section className="border-y border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-16 sm:px-6 lg:py-20">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              Workflow
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
              From prompt to measurable progress
            </h2>
          </div>

          <div className="grid divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] md:grid-cols-3 md:divide-x md:divide-y-0">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="space-y-3 p-6">
                <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                  STEP {item.step}
                </span>
                <h3 className="font-display text-base font-semibold text-[var(--text)]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Capabilities & Why NEXORA */}
      <section className="mx-auto w-full max-w-6xl space-y-12 px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="space-y-3 p-6">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--accent)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-sm font-semibold text-[var(--text)]">
                  {cap.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  {cap.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="nexora-card grid items-start gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              Why NEXORA AI
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)]">
              Designed for focus, structure, and real retention.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              Instead of juggling fragmented chat threads, NEXORA gives every
              discipline its own calibrated workspace, rubric evaluations, and
              private progress history.
            </p>
          </div>
          <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] lg:col-span-7">
            {WHY_NEXORA.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 px-4 py-3 text-sm text-[var(--text)]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="mx-auto flex max-w-4xl flex-col items-center space-y-5 px-4 py-16 text-center sm:px-6 lg:py-20">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            Ready to build your{" "}
            <span className="text-[var(--accent)]">unfair advantage?</span>
          </h2>
          <p className="max-w-lg text-sm text-[var(--text-muted)] sm:text-base">
            Start a scored technical interview or explore all 10 specialized AI
            coaches in seconds.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/coaches"
              className={buttonClasses({ variant: "primary", size: "lg" })}
            >
              Explore AI Coaches
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/setup"
              className={buttonClasses({ variant: "secondary", size: "lg" })}
            >
              Start Interview Round
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-[var(--text)]">
              <span className="flex h-6 w-6 items-center justify-center rounded border border-[var(--border-strong)] bg-[var(--surface)]">
                <BrandMark className="h-3.5 w-3.5" />
              </span>
              <span>NEXORA AI</span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Your Intelligence. Your Advantage.
            </p>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-medium text-[var(--text-muted)]">
            <Link href="/coaches" className="hover:text-[var(--text)]">
              Marketplace
            </Link>
            <Link href="/setup" className="hover:text-[var(--text)]">
              Interview Coach
            </Link>
            <Link href="/dashboard" className="hover:text-[var(--text)]">
              Dashboard
            </Link>
            <Link href="/settings" className="hover:text-[var(--text)]">
              Settings
            </Link>
            <Link href="/login" className="hover:text-[var(--text)]">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
