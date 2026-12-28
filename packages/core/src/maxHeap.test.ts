import { describe, expect, it } from "vitest";
import { MaxHeap } from "./maxHeap.js";

describe("MaxHeap", () => {
  it("handles an empty heap", () => {
    const heap = new MaxHeap<number>((a, b) => a - b);
    expect(heap.size).toBe(0);
    expect(heap.peek()).toBeUndefined();
    expect(heap.pop()).toBeUndefined();
  });

  it("adds and removes a single value", () => {
    const heap = new MaxHeap<number>((a, b) => a - b);
    heap.push(7);
    expect(heap.peek()).toBe(7);
    expect(heap.size).toBe(1);
    expect(heap.pop()).toBe(7);
    expect(heap.size).toBe(0);
  });

  it("removes values in descending order", () => {
    const heap = new MaxHeap<number>((a, b) => a - b);

    for (const value of [5, 1, 8, 3, 10, 2]) heap.push(value);

    expect(heap.peek()).toBe(10);

    expect(Array.from({ length: 6 }, () => heap.pop())).toEqual([
      10, 8, 5, 3, 2, 1,
    ]);
  });

  it("handles duplicates and negative values", () => {
    const heap = new MaxHeap<number>((a, b) => a - b);

    for (const value of [-5, 2, 2, -1, 0]) heap.push(value);

    expect(Array.from({ length: 5 }, () => heap.pop())).toEqual([
      2, 2, 0, -1, -5,
    ]);
  });

  it("preserves order after interleaved operations", () => {
    const heap = new MaxHeap<number>((a, b) => a - b);

    heap.push(4);
    heap.push(9);

    expect(heap.pop()).toBe(9);

    heap.push(7);
    heap.push(2);

    expect(heap.pop()).toBe(7);
    expect(heap.peek()).toBe(4);
    expect(heap.size).toBe(2);
  });

  it("supports distance ordering and deterministic id ties", () => {
    type Candidate = {
      id: string;
      distanceSquared: number;
    };

    const heap = new MaxHeap<Candidate>((a, b) => {
      if (a.distanceSquared !== b.distanceSquared) {
        return a.distanceSquared - b.distanceSquared;
      }

      return a.id > b.id ? 1 : a.id < b.id ? -1 : 0;
    });

    heap.push({ id: "A", distanceSquared: 4 });
    heap.push({ id: "C", distanceSquared: 4 });
    heap.push({ id: "B", distanceSquared: 9 });

    expect(heap.pop()?.id).toBe("B");
    expect(heap.pop()?.id).toBe("C");
    expect(heap.pop()?.id).toBe("A");
  });
});
