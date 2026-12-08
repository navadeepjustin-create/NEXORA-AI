import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InterviewRoom } from "@/components/interview/InterviewRoom";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

describe("InterviewRoom component flow", () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>)
      .webkitSpeechRecognition;
  });

  it("hides voice mic when Web Speech API is unsupported and supports full answer/retry/next flow", async () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>)
      .webkitSpeechRecognition;

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: "Temporary scoring error. Please try again.",
          }),
          { status: 502, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            feedback: {
              score: 8,
              strengths: ["Clear explanation of virtual DOM reconciliation"],
              improvements: ["Mention React key stability in dynamic lists"],
              idealAnswer:
                "Use stable unique IDs as keys so React reconciles list items without remounting.",
            },
            completed: false,
            overallScore: null,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            feedback: {
              score: 9,
              strengths: ["Solid understanding of memoization tradeoffs"],
              improvements: ["Note profiler verification before optimizing"],
              idealAnswer:
                "Measure with React DevTools Profiler before introducing memoization.",
            },
            completed: true,
            overallScore: 8.5,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const user = userEvent.setup();

    render(
      <InterviewRoom
        sessionId="session-1"
        role="Frontend"
        difficulty="Medium"
        questions={[
          "Why should React list keys be stable instead of array indexes?",
          "When would you avoid premature memoization in React?",
        ]}
        initialAnswers={[]}
      />
    );

    // Unsupported Web Speech API hides mic button and explains typing works
    expect(
      screen.queryByRole("button", { name: /dictate answer/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/voice dictation is not supported in this browser/i)
    ).toBeInTheDocument();

    expect(screen.getByText("Question 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("03:00")).toBeInTheDocument();

    // Skip the 3-minute timer
    await user.click(screen.getByRole("button", { name: /skip timer/i }));
    expect(screen.getByText("Untimed")).toBeInTheDocument();

    // Type answer and submit -> first call returns 502 error with Try again button
    const textarea = screen.getByLabelText(/your answer/i);
    await user.type(
      textarea,
      "Stable keys let React preserve component state across reorders."
    );
    await user.click(screen.getByRole("button", { name: /submit answer/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /temporary scoring error/i
      );
    });

    // User's answer is preserved; clicking Try again succeeds
    expect(textarea).toHaveValue(
      "Stable keys let React preserve component state across reorders."
    );
    await user.click(screen.getByRole("button", { name: /try again/i }));

    await waitFor(() => {
      expect(screen.getByText("8 / 10")).toBeInTheDocument();
    });
    expect(
      screen.getByText("Clear explanation of virtual DOM reconciliation")
    ).toBeInTheDocument();

    // Advance to Question 2
    await user.click(screen.getByRole("button", { name: /next question/i }));
    expect(screen.getByText("Question 2 of 2")).toBeInTheDocument();
    expect(screen.getByLabelText(/your answer/i)).toHaveValue("");

    await user.type(
      screen.getByLabelText(/your answer/i),
      "Memoization adds comparison overhead and complexity when props always change."
    );
    await user.click(screen.getByRole("button", { name: /submit answer/i }));

    await waitFor(() => {
      expect(screen.getByText("9 / 10")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: /view full results/i })
    );
    expect(pushMock).toHaveBeenCalledWith("/results/session-1");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("resumes an unfinished session at the first unanswered question and shows mic when supported", () => {
    class MockSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = "en-US";
      onresult = null;
      onerror = null;
      onend = null;
      start() {}
      stop() {}
      abort() {}
    }
    (
      window as unknown as { SpeechRecognition: typeof MockSpeechRecognition }
    ).SpeechRecognition = MockSpeechRecognition;

    render(
      <InterviewRoom
        sessionId="session-resume"
        role="Backend"
        difficulty="Hard"
        questions={["First question", "Second question"]}
        initialAnswers={[
          {
            position: 1,
            answer: "Already answered",
            feedback: {
              score: 8,
              strengths: ["Good"],
              improvements: ["More detail"],
              idealAnswer: "Ideal",
            },
          },
        ]}
      />
    );

    expect(screen.getByText("Question 2 of 2")).toBeInTheDocument();
    expect(screen.getByText("Resumed session")).toBeInTheDocument();
    expect(screen.getByText("Second question")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /dictate answer/i })
    ).toBeInTheDocument();
  });
});
