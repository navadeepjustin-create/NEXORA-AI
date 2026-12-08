"use client";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { QUESTION_TIMER_SECONDS } from "@/lib/interview/constants";
import type {
  AnswerFeedback,
  AnswerRow,
  InterviewDifficulty,
  InterviewRole,
} from "@/types/database";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const emptySubscribe = () => () => {};

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function formatTimer(secondsRemaining: number): string {
  const safe = Math.max(0, secondsRemaining);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export interface InterviewRoomProps {
  sessionId: string;
  role: InterviewRole;
  difficulty: InterviewDifficulty;
  questions: string[];
  initialAnswers: Pick<AnswerRow, "position" | "answer" | "feedback">[];
}

export function InterviewRoom({
  sessionId,
  role,
  difficulty,
  questions,
  initialAnswers,
}: InterviewRoomProps) {
  const router = useRouter();
  const totalQuestions = questions.length;

  const answeredPositions = new Set(initialAnswers.map((a) => a.position));
  const firstUnansweredIndex = Math.max(
    0,
    questions.findIndex((_, idx) => !answeredPositions.has(idx + 1))
  );
  const wasResumed = initialAnswers.length > 0;

  const [currentIndex, setCurrentIndex] = useState(firstUnansweredIndex);
  const [answer, setAnswer] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_TIMER_SECONDS);
  const [timerSkipped, setTimerSkipped] = useState(false);

  const speechSupportedSnapshot = useSyncExternalStore<boolean | null>(
    emptySubscribe,
    () => getSpeechRecognitionConstructor() !== null,
    () => null
  );
  const [speechDisabledByRuntime, setSpeechDisabledByRuntime] = useState(false);
  const speechSupported =
    speechDisabledByRuntime ? false : speechSupportedSnapshot;
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [sessionCompleted, setSessionCompleted] = useState(false);

  const currentPosition = currentIndex + 1;
  const currentQuestion = questions[currentIndex] ?? "";
  const progressPercent = Math.round(
    ((feedback ? currentPosition : currentIndex) / Math.max(1, totalQuestions)) *
      100
  );

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup abort errors
      }
      recognitionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (timerSkipped || feedback !== null || submitting || secondsLeft <= 0) {
      return;
    }

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerSkipped, feedback, submitting, secondsLeft]);

  function stopListening() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript("");
  }

  function toggleListening() {
    if (isListening) {
      stopListening();
      return;
    }

    const SpeechCtor = getSpeechRecognitionConstructor();
    if (!SpeechCtor) {
      setSpeechDisabledByRuntime(true);
      return;
    }

    setSpeechError(null);

    try {
      const recognition = new SpeechCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        let finalChunk = "";
        let interimChunk = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result?.[0]?.transcript ?? "";
          if (!text) continue;

          if (result.isFinal) {
            finalChunk += `${text} `;
          } else {
            interimChunk += text;
          }
        }

        if (finalChunk.trim()) {
          setAnswer((prev) => {
            const trimmedPrev = prev.trimEnd();
            const addition = finalChunk.trim();
            return trimmedPrev ? `${trimmedPrev} ${addition}` : addition;
          });
        }
        setInterimTranscript(interimChunk.trim());
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setSpeechError(
            "Microphone access was blocked. Allow mic permissions in your browser or type your answer."
          );
        } else if (event.error !== "aborted" && event.error !== "no-speech") {
          setSpeechError(
            `Voice input stopped (${event.error}). You can keep typing or retry.`
          );
        }
        setIsListening(false);
        setInterimTranscript("");
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript("");
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setSpeechError(
        "Unable to start microphone dictation on this device. Typing is always available."
      );
      setIsListening(false);
    }
  }

  async function submitAnswer() {
    const trimmed = answer.trim();
    if (!trimmed) {
      setSubmitError("Please write or dictate an answer before submitting.");
      return;
    }

    stopListening();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/interview/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          position: currentPosition,
          answer: trimmed,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        feedback?: AnswerFeedback;
        completed?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !payload?.feedback) {
        setSubmitError(
          payload?.error ??
            "Could not evaluate your answer right now. Please try again."
        );
        return;
      }

      setFeedback(payload.feedback);
      setSessionCompleted(
        Boolean(payload.completed) || currentPosition >= totalQuestions
      );
    } catch {
      setSubmitError(
        "Network error while scoring your answer. Your text is preserved—please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleNextQuestion() {
    if (sessionCompleted || currentPosition >= totalQuestions) {
      router.push(`/results/${sessionId}`);
      router.refresh();
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setAnswer("");
    setInterimTranscript("");
    setFeedback(null);
    setSubmitError(null);
    setSpeechError(null);
    setSecondsLeft(QUESTION_TIMER_SECONDS);
    setTimerSkipped(false);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-semibold text-[var(--text)]">
              {role}
            </span>
            <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5">
              {difficulty}
            </span>
            {wasResumed && currentIndex > 0 && !feedback && (
              <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent)]">
                Resumed session
              </span>
            )}
          </div>
          <h1 className="font-display text-xl font-bold sm:text-2xl">
            Question {currentPosition} of {totalQuestions}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div
            aria-label="Question timer"
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-semibold tabular-nums ${
              timerSkipped
                ? "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
                : secondsLeft <= 30
                ? "border-[var(--warning)]/50 bg-[var(--warning-soft)] text-[var(--warning)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
            }`}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>{timerSkipped ? "Untimed" : formatTimer(secondsLeft)}</span>
          </div>

          {!timerSkipped && !feedback && (
            <button
              type="button"
              onClick={() => setTimerSkipped(true)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
            >
              Skip timer
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface)]">
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Interview progress"
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${Math.max(8, progressPercent)}%` }}
          />
        </div>
      </div>

      <section className="coach-card space-y-4 p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Interviewer Prompt</span>
        </div>
        <p className="text-base leading-relaxed font-medium text-[var(--text)] sm:text-lg">
          {currentQuestion}
        </p>
      </section>

      {!timerSkipped && secondsLeft === 0 && !feedback && (
        <div
          role="status"
          className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] px-4 py-3 text-sm text-[var(--text)]"
        >
          3-minute target reached. Finish your thought and submit whenever you
          are ready.
        </div>
      )}

      <section className="coach-card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="interview-answer"
            className="font-display text-sm font-semibold text-[var(--text)]"
          >
            Your Answer
          </label>

          {speechSupported === true && !feedback && (
            <button
              type="button"
              onClick={toggleListening}
              aria-pressed={isListening}
              disabled={submitting}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                isListening
                  ? "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]"
                  : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text)] hover:border-[var(--accent)]"
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop dictation
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  Dictate answer
                </>
              )}
            </button>
          )}
        </div>

        {speechSupported === false && !feedback && (
          <p className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-muted)]">
            Voice dictation is not supported in this browser (such as Firefox).
            Typing your answer below always works.
          </p>
        )}

        {speechError && (
          <p
            role="status"
            className="rounded-lg border border-[var(--warning)]/40 bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--text)]"
          >
            {speechError}
          </p>
        )}

        {isListening && (
          <div className="flex items-center gap-2 text-xs text-[var(--accent)]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--danger)]" />
            <span>
              Listening…{" "}
              {interimTranscript ? `“${interimTranscript}”` : "speak clearly."}
            </span>
          </div>
        )}

        <textarea
          id="interview-answer"
          rows={7}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={submitting || feedback !== null}
          placeholder="Structure your answer clearly: cover your approach, key tradeoffs, and real examples..."
          className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-sm leading-relaxed text-[var(--text)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] disabled:opacity-75"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[var(--text-muted)]">
            {answer.trim().length} characters
          </span>

          {!feedback && (
            <button
              type="button"
              onClick={submitAnswer}
              disabled={submitting || answer.trim().length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Scoring answer...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Submit Answer
                </>
              )}
            </button>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-4 text-sm"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]"
                aria-hidden="true"
              />
              <span>{submitError}</span>
            </div>
            <button
              type="button"
              onClick={submitAnswer}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--danger)] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
          </div>
        )}
      </section>

      {feedback && (
        <section
          aria-label="AI evaluation feedback"
          className="coach-card space-y-5 border-[var(--accent)]/40 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold">
                Coach Feedback
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Question {currentPosition} evaluation
              </p>
            </div>
            <div
              className={`rounded-xl px-4 py-2 font-mono text-lg font-bold ${
                feedback.score >= 8
                  ? "bg-[var(--success-soft)] text-[var(--success)]"
                  : feedback.score >= 5
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "bg-[var(--warning-soft)] text-[var(--warning)]"
              }`}
            >
              {feedback.score} / 10
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--success)]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Strengths
              </h3>
              <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                {feedback.strengths.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-[var(--text)]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--warning)]">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                Improvements
              </h3>
              <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                {feedback.improvements.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-[var(--text)]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              Ideal Model Answer
            </h3>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text)]">
              {feedback.idealAnswer}
            </p>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleNextQuestion}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
            >
              {sessionCompleted || currentPosition >= totalQuestions
                ? "View Full Results"
                : "Next Question"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
