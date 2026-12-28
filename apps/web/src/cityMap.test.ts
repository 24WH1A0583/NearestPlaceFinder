import { describe, expect, it } from "vitest";
import { DRIVER_COUNT, projection, screenToWorld } from "./cityMap.js";

describe("city map projection", () => {
  const camera = {
    center: { x: 500, y: 500 },
    zoom: 1,
  };

  it("fits a square city inside a rectangular viewport", () => {
    expect(projection(1000, 800, camera)).toEqual({
      scale: 0.8,
      x: 100,
      y: 0,
    });
  });

  it("maps the viewport center to the camera center", () => {
    expect(screenToWorld({ x: 500, y: 400 }, 1000, 800, camera)).toEqual({
      x: 500,
      y: 500,
    });
  });

  it("inverts a zoomed and panned projection", () => {
    const moved = {
      center: { x: 600, y: 300 },
      zoom: 2,
    };

    const p = projection(1000, 800, moved);

    const world = { x: 450, y: 650 };

    const screen = {
      x: p.x + world.x * p.scale,
      y: p.y + world.y * p.scale,
    };

    const result = screenToWorld(screen, 1000, 800, moved);

    expect(result.x).toBeCloseTo(world.x);
    expect(result.y).toBeCloseTo(world.y);
  });

  it("exposes the deterministic fixture count", () => {
    expect(DRIVER_COUNT).toBe(260);
  });
});
