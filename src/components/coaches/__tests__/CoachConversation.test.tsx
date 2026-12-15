import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CoachConversation } from "@/components/coaches/CoachConversation";
import { getCoachBySlug } from "@/lib/coaches/catalog";

describe("CoachConversation database persistence & retry deduplication", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads persisted conversations/messages and preserves clientMessageId across retries", async () => {
    const coach = getCoachBySlug("chef")!;

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            conversations: [
              {
                id: "11111111-1111-4111-8111-111111111111",
                user_id: "user-1",
                coach_type: "chef",
                title: "Garlic chicken prep",
                created_at: "2026-12-09T01:00:00Z",
                updated_at: "2026-12-09T01:05:00Z",
                archived: false,
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            messages: [
              {
                id: "msg-0",
                conversation_id: "11111111-1111-4111-8111-111111111111",
                user_id: "user-1",
                role: "user",
                content: "How should I prep chicken thighs?",
                metadata: {},
                created_at: "2026-12-09T01:00:00Z",
              },
            ],
            hasMore: true,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      // First chat attempt fails with 503
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: "Model busy, retry shortly." }),
          { status: 503, headers: { "Content-Type": "application/json" } }
        )
      )
      // Retry succeeds with same clientMessageId
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            conversationId: "11111111-1111-4111-8111-111111111111",
            title: "Garlic chicken prep",
            reply: "Sear skin-side down for 6 minutes until crisp.",
            userMessage: {
              id: "msg-1",
              conversation_id: "11111111-1111-4111-8111-111111111111",
              user_id: "user-1",
              role: "user",
              content: "What pan temperature works best?",
              metadata: {},
              created_at: "2026-12-09T01:06:00Z",
            },
            assistantMessage: {
              id: "msg-2",
              conversation_id: "11111111-1111-4111-8111-111111111111",
              user_id: "user-1",
              role: "assistant",
              content: "Sear skin-side down for 6 minutes until crisp.",
              metadata: {},
              created_at: "2026-12-09T01:06:02Z",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const user = userEvent.setup();
    render(<CoachConversation coach={coach} userId="user-1" />);

    await waitFor(() => {
      expect(
        screen.getByText("How should I prep chicken thighs?")
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /load earlier messages/i })
      ).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/message chef coach/i);
    await user.type(input, "What pan temperature works best?");
    await user.click(screen.getByRole("button", { name: /send message/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /model busy, retry shortly/i
      );
    });

    await user.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Sear skin-side down for 6 minutes until crisp.")
      ).toBeInTheDocument();
    });

    // Only one bubble for the user prompt after retrying (no duplicate)
    expect(
      screen.getAllByText("What pan temperature works best?")
    ).toHaveLength(1);

    const firstChatBody = JSON.parse(
      String(fetchMock.mock.calls[2]?.[1]?.body)
    ) as { clientMessageId: string };
    const retryChatBody = JSON.parse(
      String(fetchMock.mock.calls[3]?.[1]?.body)
    ) as { clientMessageId: string };
    expect(firstChatBody.clientMessageId).toBe(retryChatBody.clientMessageId);
  });
});
