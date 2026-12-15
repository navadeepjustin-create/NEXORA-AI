import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnimatedShaderHero } from "@/components/ui/animated-shader-hero";

describe("AnimatedShaderHero", () => {
  it("gracefully falls back to static gradient when WebGL is unavailable", () => {
    const { container } = render(<AnimatedShaderHero variant="hero" />);
    const root = container.firstElementChild;
    expect(root).toHaveAttribute("data-webgl-fallback", "true");
    expect(root).toHaveAttribute("aria-hidden", "true");
  });
});
