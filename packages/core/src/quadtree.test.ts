import { describe, expect, it } from "vitest";
import { Quadtree } from "./quadtree.js";
import type { Driver } from "./types.js";

const bounds = {
  minX: 0,
  minY: 0,
  maxX: 100,
  maxY: 100,
};

describe("Quadtree", () => {
  it("handles empty trees and non-positive k", () => {
    const tree = new Quadtree(bounds);

    expect(tree.kNearest({ x: 0, y: 0 }, 3).neighbors).toEqual([]);

    tree.insert({ id: "A", x: 10, y: 10 });

    expect(tree.kNearest({ x: 0, y: 0 }, 0).neighbors).toEqual([]);

    expect(tree.kNearest({ x: 0, y: 0 }, -1).neighbors).toEqual([]);
  });

  it("stores boundary points once and rejects invalid insertions", () => {
    const tree = new Quadtree(bounds, 1);

    expect(tree.insert({ id: "A", x: 50, y: 50 })).toBe(true);

    expect(tree.insert({ id: "B", x: 100, y: 100 })).toBe(true);

    expect(tree.insert({ id: "A", x: 10, y: 10 })).toBe(false);

    expect(tree.insert({ id: "C", x: -1, y: 10 })).toBe(false);

    expect(tree.size).toBe(2);

    expect(
      tree.getLeaves().reduce((sum, leaf) => sum + leaf.driverCount, 0),
    ).toBe(2);
  });

  it("subdivides crowded leaves", () => {
    const tree = new Quadtree(bounds, 1);

    tree.insert({ id: "A", x: 10, y: 10 });
    tree.insert({ id: "B", x: 11, y: 11 });

    expect(tree.getLeaves().some((leaf) => leaf.depth > 1)).toBe(true);

    expect(
      tree.getLeaves().filter((leaf) => leaf.driverCount > 0),
    ).toHaveLength(2);
  });

  it("limits depth for coincident driver locations", () => {
    const tree = new Quadtree(bounds, 1, 4);

    for (let i = 0; i < 20; i++) {
      tree.insert({
        id: String(i),
        x: 25,
        y: 25,
      });
    }

    expect(Math.max(...tree.getLeaves().map((leaf) => leaf.depth))).toBe(4);

    expect(tree.kNearest({ x: 25, y: 25 }, 100).neighbors).toHaveLength(20);
  });

  it("returns exact nearest neighbors and breaks ties by id", () => {
    const tree = new Quadtree(bounds, 1);

    tree.insert({ id: "Z", x: 51, y: 50 });
    tree.insert({ id: "A", x: 49, y: 50 });
    tree.insert({ id: "B", x: 56, y: 50 });

    expect(
      tree.kNearest({ x: 50, y: 50 }, 2).neighbors.map((n) => n.driver.id),
    ).toEqual(["A", "Z"]);

    expect(
      tree.kNearest({ x: 50, y: 50 }, 1).neighbors.map((n) => n.driver.id),
    ).toEqual(["A"]);
  });

  it("supports queries outside the indexed area", () => {
    const tree = new Quadtree(bounds, 1);

    tree.insert({ id: "A", x: 0, y: 0 });
    tree.insert({ id: "B", x: 100, y: 100 });

    expect(
      tree.kNearest({ x: -1000, y: -1000 }, 1).neighbors[0]?.driver.id,
    ).toBe("A");
  });

  it("reports examined points and visited nodes", () => {
    const tree = new Quadtree(bounds, 1);

    tree.insert({ id: "A", x: 1, y: 1 });
    tree.insert({ id: "B", x: 99, y: 99 });

    const result = tree.kNearest({ x: 1, y: 1 }, 1);

    expect(result.pointsExamined).toBe(1);
    expect(result.nodesVisited).toBeGreaterThan(1);
  });

  it("agrees with a distance-sort oracle on seeded datasets", () => {
    let seed = 42;

    function rand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

      return seed / 4294967296;
    }

    const drivers: Driver[] = Array.from({ length: 500 }, (_, i) => ({
      id: String(i).padStart(4, "0"),
      x: rand() * 100,
      y: rand() * 100,
    }));

    const tree = new Quadtree(bounds, 8);

    for (const driver of drivers) {
      tree.insert(driver);
    }

    for (let i = 0; i < 100; i++) {
      const query = {
        x: rand() * 200 - 50,
        y: rand() * 200 - 50,
      };

      const expected = drivers
        .map((driver) => ({
          driver,
          distanceSquared:
            (driver.x - query.x) ** 2 + (driver.y - query.y) ** 2,
        }))
        .sort(
          (a, b) =>
            a.distanceSquared - b.distanceSquared ||
            (a.driver.id > b.driver.id
              ? 1
              : a.driver.id < b.driver.id
                ? -1
                : 0),
        )
        .slice(0, 7);

      expect(tree.kNearest(query, 7).neighbors).toEqual(expected);
    }
  });
});
