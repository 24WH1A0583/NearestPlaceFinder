import { describe, expect, it } from "vitest";
import { compareLatency, summarizeQueries } from "./stats.js";

describe("summarizeQueries", () => {
  it("calculates average, median and work counters", () => {
    const samples = [
      { latencyMs: 4, pointsExamined: 10, cellsVisited: 5 },
      { latencyMs: 1, pointsExamined: 20, cellsVisited: 7 },
      { latencyMs: 3, pointsExamined: 30, cellsVisited: 9 },
      { latencyMs: 2, pointsExamined: 40, cellsVisited: 11 },
    ];

    expect(summarizeQueries(samples)).toEqual({
      queryCount: 4,
      averageLatencyMs: 2.5,
      p50Ms: 2.5,
      p95Ms: 4,
      averagePointsExamined: 25,
      averageCellsVisited: 8,
    });

    expect(samples.map((sample) => sample.latencyMs)).toEqual([4, 1, 3, 2]);
  });

  it("calculates p95 using the nearest-rank method", () => {
    const samples = Array.from({ length: 20 }, (_, i) => ({
      latencyMs: i + 1,
      pointsExamined: 10,
      cellsVisited: 2,
    }));

    const stats = summarizeQueries(samples);

    expect(stats.p50Ms).toBe(10.5);
    expect(stats.p95Ms).toBe(19);
  });

  it("handles a single zero-latency sample", () => {
    expect(
      summarizeQueries([
        { latencyMs: 0, pointsExamined: 100, cellsVisited: 0 },
      ]),
    ).toEqual({
      queryCount: 1,
      averageLatencyMs: 0,
      p50Ms: 0,
      p95Ms: 0,
      averagePointsExamined: 100,
      averageCellsVisited: 0,
    });
  });

  it("rejects empty datasets", () => {
    expect(() => summarizeQueries([])).toThrow(RangeError);
  });

  it("rejects invalid samples", () => {
    const sample = {
      latencyMs: 3,
      pointsExamined: 10,
      cellsVisited: 5,
    };

    expect(() => summarizeQueries([{ ...sample, latencyMs: NaN }])).toThrow(
      RangeError,
    );

    expect(() => summarizeQueries([{ ...sample, pointsExamined: -1 }])).toThrow(
      RangeError,
    );

    expect(() => summarizeQueries([{ ...sample, cellsVisited: 1.5 }])).toThrow(
      RangeError,
    );
  });
});

describe("compareLatency", () => {
  it("calculates speedup and latency reduction", () => {
    expect(compareLatency(10, 2)).toEqual({
      speedup: 5,
      reductionPercent: 80,
    });
  });

  it("reports negative reduction when the optimized method is slower", () => {
    expect(compareLatency(2, 4)).toEqual({
      speedup: 0.5,
      reductionPercent: -100,
    });
  });

  it("handles zero-latency denominators", () => {
    expect(compareLatency(10, 0)).toEqual({
      speedup: null,
      reductionPercent: 100,
    });

    expect(compareLatency(0, 0)).toEqual({
      speedup: null,
      reductionPercent: null,
    });
  });

  it("rejects invalid latencies", () => {
    expect(() => compareLatency(-1, 2)).toThrow(RangeError);
    expect(() => compareLatency(1, Infinity)).toThrow(RangeError);
  });
});
