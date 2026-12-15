import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CoachMarketplace } from "@/components/coaches/CoachMarketplace";

describe("CoachMarketplace", () => {
  it("renders all 10 AI coaches and supports live category filtering and search", async () => {
    const user = userEvent.setup();
    render(<CoachMarketplace />);

    expect(screen.getByText("Interview Coach")).toBeInTheDocument();
    expect(screen.getByText("Chef Coach")).toBeInTheDocument();
    expect(screen.getByText("Creativity Coach")).toBeInTheDocument();

    // Filter by category
    await user.click(
      screen.getByRole("button", { name: "Finance & Strategy" })
    );
    expect(screen.getByText("Finance Coach")).toBeInTheDocument();
    expect(screen.queryByText("Chef Coach")).not.toBeInTheDocument();

    // Reset to All and search
    await user.click(screen.getByRole("button", { name: "All" }));
    const search = screen.getByLabelText("Search AI coaches");
    await user.type(search, "metronome");

    expect(screen.getByText("Music Coach")).toBeInTheDocument();
    expect(screen.queryByText("Interview Coach")).not.toBeInTheDocument();

    // Empty state + reset
    await user.clear(search);
    await user.type(search, "zzzznonexistent");
    expect(screen.getByText("No matching AI coaches")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(screen.getByText("Interview Coach")).toBeInTheDocument();
  });
});
