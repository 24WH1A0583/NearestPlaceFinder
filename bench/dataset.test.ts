import { describe, expect, it } from "vitest";
import { createRandom, generateDrivers, generateQueries } from "./dataset.js";

const options = {
  count: 1000,
  mapSize: 1000,
  seed: 42,
} as const;

describe("seeded random generator", () => {
  it("reproduces the same sequence", () => {
    const a = createRandom(42);
    const b = createRandom(42);

    expect(Array.from({ length: 20 }, a)).toEqual(
      Array.from({ length: 20 }, b),
    );
  });

  it("rejects invalid seeds", () => {
    expect(() => createRandom(-1)).toThrow(RangeError);
    expect(() => createRandom(1.5)).toThrow(RangeError);
    expect(() => createRandom(2 ** 32)).toThrow(RangeError);
  });
});

describe("driver dataset", () => {
  it("generates the requested count and unique ids", () => {
    const drivers = generateDrivers(options);

    expect(drivers).toHaveLength(1000);

    expect(new Set(drivers.map((driver) => driver.id)).size).toBe(1000);
  });

  it("reproduces the same dataset for the same seed", () => {
    expect(generateDrivers(options)).toEqual(generateDrivers(options));
  });

  it("produces a different dataset for a different seed", () => {
    expect(generateDrivers(options)).not.toEqual(
      generateDrivers({ ...options, seed: 43 }),
    );
  });

  it("keeps uniform and clustered drivers inside the map", () => {
    const uniform = generateDrivers(options);

    const clustered = generateDrivers({
      ...options,
      distribution: "clustered",
    });

    for (const driver of [...uniform, ...clustered]) {
      expect(driver.x).toBeGreaterThanOrEqual(0);
      expect(driver.x).toBeLessThan(options.mapSize);

      expect(driver.y).toBeGreaterThanOrEqual(0);
      expect(driver.y).toBeLessThan(options.mapSize);
    }
  });

  it("concentrates clustered drivers near three hotspots", () => {
    const drivers = generateDrivers({
      ...options,
      count: 5000,
      distribution: "clustered",
    });

    const hotspots = [
      { x: 250, y: 250 },
      { x: 750, y: 300 },
      { x: 500, y: 750 },
    ];

    const nearHotspots = drivers.filter((driver) =>
      hotspots.some(
        (center) =>
          (driver.x - center.x) ** 2 + (driver.y - center.y) ** 2 <= 60 ** 2,
      ),
    );

    expect(nearHotspots.length / drivers.length).toBeGreaterThan(0.8);
  });

  it("handles empty datasets and invalid options", () => {
    expect(generateDrivers({ ...options, count: 0 })).toEqual([]);

    expect(() => generateDrivers({ ...options, count: -1 })).toThrow(
      RangeError,
    );

    expect(() => generateDrivers({ ...options, mapSize: 0 })).toThrow(
      RangeError,
    );
  });
});

describe("query generator", () => {
  it("generates reproducible queries for both algorithms", () => {
    const queryOptions = {
      ...options,
      count: 100,
      seed: 99,
    };

    const queries = generateQueries(queryOptions);

    expect(queries).toHaveLength(100);

    expect(queries).toEqual(generateQueries(queryOptions));
  });
});
