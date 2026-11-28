import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CountUp } from "./CountUp";

type IoCallback = (entries: { isIntersecting: boolean }[]) => void;
let ioCallback: IoCallback | null = null;
const fireIntersection = (isIntersecting: boolean) => ioCallback?.([{ isIntersecting }]);

function mockMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce && query.includes("reduce") }));
}

describe("CountUp", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IoCallback) {
          ioCallback = cb;
        }
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders the final value for everyone on first paint (no layout shift, no-JS safe)", () => {
    mockMotion(false);
    render(<CountUp to={2355} prefix="" suffix=" €/m²" />);
    expect(screen.getAllByText("2355 €/m²")).toHaveLength(2);
  });

  it("keeps the final value when it is already visible at hydration", () => {
    mockMotion(false);
    render(<CountUp to={87} prefix="+" suffix=" %" />);
    act(() => fireIntersection(true));
    expect(screen.getAllByText("+87 %")).toHaveLength(2);
  });

  it("resets to zero off-screen and always exposes the final value to assistive tech", () => {
    mockMotion(false);
    render(<CountUp to={3.8} decimals={1} suffix=" años" />);
    act(() => fireIntersection(false));
    expect(screen.getByText("0,0 años")).toHaveAttribute("aria-hidden", "true");
    const finals = screen.getAllByText("3,8 años");
    expect(finals.some((el) => el.classList.contains("visually-hidden"))).toBe(true);
  });

  it("keeps the final value in the flow while counting so the box never resizes", () => {
    mockMotion(false);
    render(<CountUp to={2355} suffix=" €/m²" />);
    act(() => fireIntersection(false));
    const ghost = screen
      .getAllByText("2355 €/m²")
      .find((el) => !el.classList.contains("visually-hidden"));
    expect(ghost).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("0 €/m²")).toHaveAttribute("aria-hidden", "true");
  });

  it("does not animate when reduced motion is requested", () => {
    mockMotion(true);
    render(<CountUp to={800} suffix=" €/mes" />);
    expect(screen.getAllByText("800 €/mes")).toHaveLength(2);
  });
});
