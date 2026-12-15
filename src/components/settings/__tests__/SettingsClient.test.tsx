import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsClient } from "@/components/settings/SettingsClient";
import { ToastProvider } from "@/components/ui/Toast";

const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => ({
    auth: {
      updateUser: vi.fn().mockResolvedValue({ error: null }),
    },
  }),
}));

describe("SettingsClient", () => {
  beforeEach(() => {
    refreshMock.mockReset();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("saves profile & theme preferences and permanently deletes all data on confirmation", async () => {
    localStorage.setItem(
      "nexora-recent-coaches:user-99",
      JSON.stringify([{ slug: "chef", lastUsedAt: "2026-12-09T00:00:00Z", sessionsCount: 2 }])
    );

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ updated: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ deleted: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    const user = userEvent.setup();

    render(
      <ToastProvider>
        <SettingsClient
          email="dev@nexora.ai"
          userId="user-99"
          initialDisplayName="Alex"
          initialTheme="dark"
          initialLanguage="en"
          initialConversations={[
            {
              id: "conv-1",
              coach_type: "chef",
              title: "Weeknight Mediterranean",
              updated_at: "2026-12-09T00:00:00Z",
              archived: false,
            },
          ]}
          sessionCount={4}
          savedItemCount={3}
          googleEnabled={false}
        />
      </ToastProvider>
    );

    const nameInput = screen.getByLabelText(/display name/i);
    await user.clear(nameInput);
    await user.type(nameInput, "Maya");
    await user.selectOptions(screen.getByLabelText(/preferred language/i), "es");
    await user.click(screen.getByRole("button", { name: /save preferences/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/preferences",
        expect.objectContaining({ method: "PATCH" })
      );
    });

    await user.click(screen.getByRole("button", { name: /delete my data/i }));
    const confirmInput = screen.getByLabelText(/type delete to confirm/i);
    await user.type(confirmInput, "DELETE");
    await user.click(
      screen.getByRole("button", { name: /permanently delete/i })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/user/data",
        expect.objectContaining({ method: "DELETE" })
      );
      expect(
        screen.getByText(/permanently deleted/i)
      ).toBeInTheDocument();
    });

    expect(localStorage.getItem("nexora-recent-coaches:user-99")).toBeNull();
    expect(refreshMock).toHaveBeenCalled();
  });
});
