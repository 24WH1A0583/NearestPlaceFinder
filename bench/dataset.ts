export type Distribution = "uniform" | "clustered";

export interface DatasetOptions {
  readonly count: number;
  readonly mapSize: number;
  readonly seed: number;
  readonly distribution?: Distribution;
}

type Random = () => number;

export function createRandom(seed: number): Random {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError("Seed must be an unsigned 32-bit integer");
  }

  let state = seed;

  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function validateOptions(count: number, mapSize: number): void {
  if (!Number.isSafeInteger(count) || count < 0 || count > 0xffffffff) {
    throw new RangeError("Count must be a valid non-negative array length");
  }

  if (!Number.isFinite(mapSize) || mapSize <= 0) {
    throw new RangeError("Map size must be positive and finite");
  }
}

function uniformPoint(random: Random, mapSize: number) {
  return {
    x: random() * mapSize,
    y: random() * mapSize,
  };
}

const centers = [
  [0.25, 0.25],
  [0.75, 0.3],
  [0.5, 0.75],
] as const;

function clusteredPoint(random: Random, mapSize: number) {
  // Use a uniform background for approximately 15% of the drivers.
  if (random() >= 0.85) {
    return uniformPoint(random, mapSize);
  }

  const center = centers[Math.floor(random() * centers.length)] ?? centers[0];

  const angle = random() * 2 * Math.PI;
  const radius = 0.06 * Math.sqrt(random());

  return {
    x: (center[0] + radius * Math.cos(angle)) * mapSize,
    y: (center[1] + radius * Math.sin(angle)) * mapSize,
  };
}

export function generateDrivers(options: DatasetOptions) {
  const { count, mapSize, seed, distribution = "uniform" } = options;

  validateOptions(count, mapSize);

  const random = createRandom(seed);

  return Array.from({ length: count }, (_, index) => {
    const point =
      distribution === "clustered"
        ? clusteredPoint(random, mapSize)
        : uniformPoint(random, mapSize);

    return {
      id: `driver-${index.toString().padStart(6, "0")}`,
      ...point,
    };
  });
}

export function generateQueries(options: Omit<DatasetOptions, "distribution">) {
  const { count, mapSize, seed } = options;

  validateOptions(count, mapSize);

  const random = createRandom(seed);

  return Array.from({ length: count }, () => uniformPoint(random, mapSize));
}
