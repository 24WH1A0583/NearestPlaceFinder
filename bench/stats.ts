export interface QuerySample {
  readonly latencyMs: number;
  readonly pointsExamined: number;
  readonly cellsVisited: number;
}

export interface BenchmarkStats {
  readonly queryCount: number;
  readonly averageLatencyMs: number;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly averagePointsExamined: number;
  readonly averageCellsVisited: number;
}

function validateLatency(value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError("Latency must be finite and non-negative");
  }
}

function validateCount(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError("Count must be a non-negative safe integer");
  }
}

export function summarizeQueries(
  samples: readonly QuerySample[],
): BenchmarkStats {
  const n = samples.length;

  if (n === 0) {
    throw new RangeError("At least one query sample is required");
  }

  const latencies: number[] = [];

  let totalLatency = 0;
  let totalPoints = 0;
  let totalCells = 0;

  for (const sample of samples) {
    validateLatency(sample.latencyMs);
    validateCount(sample.pointsExamined);
    validateCount(sample.cellsVisited);

    latencies.push(sample.latencyMs);

    totalLatency += sample.latencyMs;
    totalPoints += sample.pointsExamined;
    totalCells += sample.cellsVisited;
  }

  latencies.sort((a, b) => a - b);

  const lower = latencies[Math.floor((n - 1) / 2)];
  const upper = latencies[Math.floor(n / 2)];
  const p95 = latencies[Math.ceil(0.95 * n) - 1];

  if (lower === undefined || upper === undefined || p95 === undefined) {
    throw new Error("Missing latency sample");
  }

  return {
    queryCount: n,
    averageLatencyMs: totalLatency / n,
    p50Ms: lower + (upper - lower) / 2,
    p95Ms: p95,
    averagePointsExamined: totalPoints / n,
    averageCellsVisited: totalCells / n,
  };
}

export function compareLatency(baselineMs: number, optimizedMs: number) {
  validateLatency(baselineMs);
  validateLatency(optimizedMs);

  return {
    speedup: optimizedMs === 0 ? null : baselineMs / optimizedMs,

    reductionPercent:
      baselineMs === 0 ? null : (1 - optimizedMs / baselineMs) * 100,
  };
}
