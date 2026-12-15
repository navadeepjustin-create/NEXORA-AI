import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SetupForm } from "@/components/interview/SetupForm";
import { ToastProvider } from "@/components/ui/Toast";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}));

describe("SetupForm interview generation & Try again flow", () => {
  beforeEach(() => {
    pushMock.mockReset();
    vi.restoreAllMocks();
  });

  it("displays an explicit Try again button on failure and succeeds on retry with same options", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: "AI capacity rate limit reached temporarily.",
          }),
          { status: 429, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            sessionId: "22222222-2222-4222-8222-222222222222",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const user = userEvent.setup();

    render(
      <ToastProvider>
        <SetupForm
          rateLimit={{
            allowed: true,
            used: 1,
            remaining: 9,
            limit: 10,
            windowHours: 24,
            message: null,
          }}
          inProgressSessions={[]}
        />
      </ToastProvider>
    );

    await user.click(screen.getByRole("button", { name: /frontend/i }));
    await user.click(screen.getByRole("button", { name: /start interview/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /ai capacity rate limit reached/i
      );
      expect(
        screen.getByRole("button", { name: /try again/i })
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /try again/i }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(
        "/interview/22222222-2222-4222-8222-222222222222"
      );
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({
      role: "Frontend",
      difficulty: "Medium",
      questionCount: 5,
    });
  });
});
