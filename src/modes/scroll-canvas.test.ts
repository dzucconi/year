import { describe, expect, it, vi } from "vitest";

import {
  createScrollCanvasRenderer,
  moveScrollCursor,
  scrollCanvasLayout,
} from "./scroll-canvas.ts";

describe("scroll canvas", () => {
  it("matches the measured phone layout", () => {
    const layout = scrollCanvasLayout(390, 844);
    expect(layout.containerWidth).toBe(390);
    expect(layout.headingSize).toBe(36);
    expect(layout.daySize).toBe(10);
    expect(layout.yearHeight).toBeCloseTo(612.92, 2);
  });

  it("preserves the centered desktop width and type scale", () => {
    const layout = scrollCanvasLayout(1440, 900);
    expect(layout.containerWidth).toBe(768);
    expect(layout.containerLeft).toBe(336);
    expect(layout.headingSize).toBe(60);
    expect(layout.daySize).toBe(14);
  });

  it("moves an infinite cursor in either direction", () => {
    expect(moveScrollCursor(2028n, 600, 20, 610)).toEqual({
      year: 2029n,
      offset: 10,
      yearsMoved: 1,
    });
    expect(moveScrollCursor(2028n, 10, -20, 610)).toEqual({
      year: 2027n,
      offset: 600,
      yearsMoved: -1,
    });
  });

  it("can jump many years without accumulating state", () => {
    expect(moveScrollCursor(0n, 0, 6_100_025, 610)).toEqual({
      year: 10_000n,
      offset: 25,
      yearsMoved: 10_000,
    });
  });

  it("keeps fractional motion across year zero", () => {
    const cursor = moveScrollCursor(0n, 0, -0.125, 610);
    expect(cursor).toEqual({ year: -1n, offset: 609.875, yearsMoved: -1 });
    expect(moveScrollCursor(cursor.year, cursor.offset, 0.25, 610)).toEqual({
      year: 0n,
      offset: 0.125,
      yearsMoved: 1,
    });
  });

  it("renders each day grid only once across a Gregorian cycle", () => {
    const drawDay = vi.fn();
    class Grid {
      getContext() {
        return { setTransform() {}, fillRect() {}, fillText: drawDay };
      }
    }
    vi.stubGlobal("OffscreenCanvas", Grid);
    try {
      const canvas = {
        style: {},
        dataset: {},
        getContext: () => ({
          setTransform() {},
          fillRect() {},
          fillText() {},
          drawImage() {},
        }),
      } as unknown as HTMLCanvasElement;
      const renderer = createScrollCanvasRenderer(
        390,
        844,
        3,
        "black",
        "white",
      );
      for (let year = 0n; year < 400n; year++) renderer.draw(canvas, year);
      expect(drawDay).toHaveBeenCalledTimes(7 * (28 + 29 + 30 + 31));
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
