import { describe, expect, it } from "vitest";
import { cellOf, GridIndex } from "./gridIndex.js";

describe("cellOf", () => {
  it("maps positive coordinates", () => {
    expect(cellOf({ x: 7, y: 2 }, 5)).toEqual({
      x: 1,
      y: 0,
    });
  });

  it("uses floor for negative coordinates", () => {
    expect(cellOf({ x: -1, y: -6 }, 5)).toEqual({
      x: -1,
      y: -2,
    });
  });

  it("handles points on cell borders", () => {
    expect(cellOf({ x: 5, y: -5 }, 5)).toEqual({
      x: 1,
      y: -1,
    });
  });

  it("rejects invalid cell sizes and coordinates", () => {
    expect(() => new GridIndex(0)).toThrow(RangeError);
    expect(() => new GridIndex(Infinity)).toThrow(RangeError);
    expect(() => cellOf({ x: NaN, y: 0 }, 5)).toThrow(RangeError);
  });

  it("handles far-away coordinates without allocating cells", () => {
    expect(cellOf({ x: 1_000_000, y: -1_000_000 }, 5)).toEqual({
      x: 200_000,
      y: -200_000,
    });
  });
});

describe("GridIndex", () => {
  it("starts empty", () => {
    const grid = new GridIndex(5);

    expect(grid.size).toBe(0);
    expect(grid.occupiedCellCount).toBe(0);
    expect(grid.getDriversInCell({ x: 0, y: 0 })).toEqual([]);
  });

  it("groups drivers in the same cell", () => {
    const grid = new GridIndex(5);

    grid.insert({ id: "W", x: 1, y: 1 });
    grid.insert({ id: "X", x: 3, y: 4 });
    grid.insert({ id: "Y", x: 7, y: 2 });

    expect(grid.size).toBe(3);
    expect(grid.occupiedCellCount).toBe(2);

    expect(grid.getDriversInCell({ x: 0, y: 0 }).map((d) => d.id)).toEqual([
      "W",
      "X",
    ]);
  });

  it("rejects duplicate driver ids", () => {
    const grid = new GridIndex(5);

    expect(grid.insert({ id: "A", x: 1, y: 1 })).toBe(true);
    expect(grid.insert({ id: "A", x: 8, y: 8 })).toBe(false);

    expect(grid.getDriver("A")).toEqual({
      id: "A",
      x: 1,
      y: 1,
    });

    expect(grid.size).toBe(1);
  });

  it("removes empty buckets", () => {
    const grid = new GridIndex(5);

    grid.insert({ id: "A", x: 1, y: 1 });

    expect(grid.remove("A")).toBe(true);
    expect(grid.remove("A")).toBe(false);
    expect(grid.size).toBe(0);
    expect(grid.occupiedCellCount).toBe(0);
  });

  it("updates a driver within the same cell", () => {
    const grid = new GridIndex(5);

    grid.insert({ id: "A", x: 1, y: 1 });

    expect(grid.move("A", { x: 4, y: 4 })).toBe(true);

    expect(grid.getDriversInCell({ x: 0, y: 0 })).toEqual([
      { id: "A", x: 4, y: 4 },
    ]);

    expect(grid.occupiedCellCount).toBe(1);
  });

  it("moves a driver between cells", () => {
    const grid = new GridIndex(5);

    grid.insert({ id: "A", x: 1, y: 1 });
    grid.move("A", { x: -2, y: 8 });

    expect(grid.getDriversInCell({ x: 0, y: 0 })).toEqual([]);

    expect(grid.getDriversInCell({ x: -1, y: 1 })).toEqual([
      { id: "A", x: -2, y: 8 },
    ]);

    expect(grid.getOccupiedCells()).toEqual([{ x: -1, y: 1 }]);

    expect(grid.size).toBe(1);
    expect(grid.occupiedCellCount).toBe(1);
  });

  it("rejects moves for unknown drivers", () => {
    const grid = new GridIndex(5);

    expect(grid.move("missing", { x: 1, y: 1 })).toBe(false);
  });

  it("does not change the index when a move is invalid", () => {
    const grid = new GridIndex(5);

    grid.insert({ id: "A", x: 1, y: 1 });

    expect(() => grid.move("A", { x: Infinity, y: 0 })).toThrow(RangeError);

    expect(grid.getDriver("A")).toEqual({
      id: "A",
      x: 1,
      y: 1,
    });

    expect(grid.occupiedCellCount).toBe(1);
  });

  it("protects indexed data from external mutation", () => {
    const grid = new GridIndex(5);
    const driver = { id: "A", x: 1, y: 1 };

    grid.insert(driver);

    driver.x = 99;

    const snapshot = grid.getDriversInCell({
      x: 0,
      y: 0,
    });

    snapshot.pop();

    expect(grid.getDriver("A")).toEqual({
      id: "A",
      x: 1,
      y: 1,
    });

    expect(grid.getDriversInCell({ x: 0, y: 0 })).toHaveLength(1);
  });
});
