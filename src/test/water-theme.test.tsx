import { fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { WaterBackdrop, WaterRippleLayer } from "@/components/WaterThemeEffects";

describe("WaterThemeEffects", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the ambient water backdrop and pointer ripple canvas", () => {
    const { container } = render(
      <div>
        <WaterBackdrop />
        <WaterRippleLayer />
      </div>,
    );

    expect(container.querySelector(".water-backdrop")).toBeInTheDocument();
    expect(container.querySelectorAll(".water-wave-svg")).toHaveLength(2);
    expect(container.querySelector(".water-ripple-canvas")).toBeInTheDocument();
  });

  it("applies water wave motion variables and class when clicking an interactive element", () => {
    const { getByRole } = render(
      <div>
        <button type="button" className="button-hero">
          Book a Trip
        </button>
        <WaterRippleLayer />
      </div>,
    );

    const button = getByRole("button", { name: "Book a Trip" });
    fireEvent.pointerDown(button, { clientX: 25, clientY: 12, button: 0, pointerType: "mouse" });

    expect(button).toHaveClass("water-click-wave");
  });
});
