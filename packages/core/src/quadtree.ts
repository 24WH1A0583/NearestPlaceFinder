import { MaxHeap } from "./maxHeap.js";
import type { Driver, Point } from "./types.js";

export interface Bounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export interface QuadtreeNeighbor {
  readonly driver: Driver;
  readonly distanceSquared: number;
}

export interface QuadtreeSearchResult {
  readonly neighbors: QuadtreeNeighbor[];
  readonly pointsExamined: number;
  readonly nodesVisited: number;
}

interface QuadNode {
  bounds: Bounds;
  depth: number;
  points: Driver[];

  children: [QuadNode, QuadNode, QuadNode, QuadNode] | null;
}

function validatePoint(point: Point): void {
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    Math.abs(point.x) > 1e150 ||
    Math.abs(point.y) > 1e150
  ) {
    throw new RangeError("Coordinates must be finite and within +/-1e150");
  }
}

function contains(bounds: Bounds, point: Point): boolean {
  return (
    point.x >= bounds.minX &&
    point.x <= bounds.maxX &&
    point.y >= bounds.minY &&
    point.y <= bounds.maxY
  );
}

function makeNode(bounds: Bounds, depth: number): QuadNode {
  return {
    bounds,
    depth,
    points: [],
    children: null,
  };
}

function distanceSquared(a: Point, b: Point): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

function minDistanceSquared(point: Point, bounds: Bounds): number {
  const dx = Math.max(bounds.minX - point.x, 0, point.x - bounds.maxX);

  const dy = Math.max(bounds.minY - point.y, 0, point.y - bounds.maxY);

  return dx * dx + dy * dy;
}

function compareNeighbors(a: QuadtreeNeighbor, b: QuadtreeNeighbor): number {
  if (a.distanceSquared !== b.distanceSquared) {
    return a.distanceSquared - b.distanceSquared;
  }

  return a.driver.id > b.driver.id ? 1 : a.driver.id < b.driver.id ? -1 : 0;
}

export class Quadtree {
  private readonly root: QuadNode;
  private readonly ids = new Set<string>();

  constructor(
    bounds: Bounds,
    private readonly capacity = 16,
    private readonly maxDepth = 20,
  ) {
    validatePoint({
      x: bounds.minX,
      y: bounds.minY,
    });

    validatePoint({
      x: bounds.maxX,
      y: bounds.maxY,
    });

    if (bounds.minX >= bounds.maxX || bounds.minY >= bounds.maxY) {
      throw new RangeError("Invalid quadtree bounds");
    }

    if (
      !Number.isSafeInteger(capacity) ||
      capacity < 1 ||
      !Number.isSafeInteger(maxDepth) ||
      maxDepth < 0 ||
      maxDepth > 64
    ) {
      throw new RangeError("Invalid capacity or maximum depth");
    }

    this.root = makeNode({ ...bounds }, 0);
  }

  get size(): number {
    return this.ids.size;
  }

  insert(driver: Driver): boolean {
    validatePoint(driver);

    if (this.ids.has(driver.id) || !contains(this.root.bounds, driver)) {
      return false;
    }

    this.insertInto(this.root, Object.freeze({ ...driver }));

    this.ids.add(driver.id);

    return true;
  }

  private childFor(node: QuadNode, point: Point): QuadNode {
    if (!node.children) {
      throw new Error("Node is not split");
    }

    const b = node.bounds;

    const mx = (b.minX + b.maxX) / 2;
    const my = (b.minY + b.maxY) / 2;

    const [nw, ne, sw, se] = node.children;

    if (point.y < my) {
      return point.x < mx ? nw : ne;
    }

    return point.x < mx ? sw : se;
  }

  private split(node: QuadNode): boolean {
    const { minX, minY, maxX, maxY } = node.bounds;

    const mx = (minX + maxX) / 2;
    const my = (minY + maxY) / 2;

    const depth = node.depth + 1;

    if (mx <= minX || mx >= maxX || my <= minY || my >= maxY) {
      return false;
    }

    node.children = [
      makeNode({ minX, minY, maxX: mx, maxY: my }, depth),

      makeNode({ minX: mx, minY, maxX, maxY: my }, depth),

      makeNode({ minX, minY: my, maxX: mx, maxY }, depth),

      makeNode({ minX: mx, minY: my, maxX, maxY }, depth),
    ];

    return true;
  }

  private insertInto(node: QuadNode, driver: Driver): void {
    if (node.children) {
      this.insertInto(this.childFor(node, driver), driver);

      return;
    }

    node.points.push(driver);

    if (
      node.points.length <= this.capacity ||
      node.depth >= this.maxDepth ||
      !this.split(node)
    ) {
      return;
    }

    const points = node.points;

    node.points = [];

    for (const point of points) {
      this.insertInto(this.childFor(node, point), point);
    }
  }

  getLeaves(): {
    bounds: Bounds;
    depth: number;
    driverCount: number;
  }[] {
    const leaves: {
      bounds: Bounds;
      depth: number;
      driverCount: number;
    }[] = [];

    function visit(node: QuadNode): void {
      if (node.children) {
        for (const child of node.children) {
          visit(child);
        }
      } else {
        leaves.push({
          bounds: { ...node.bounds },
          depth: node.depth,
          driverCount: node.points.length,
        });
      }
    }

    visit(this.root);

    return leaves;
  }

  kNearest(query: Point, k: number): QuadtreeSearchResult {
    if (k <= 0 || this.size === 0) {
      return {
        neighbors: [],
        pointsExamined: 0,
        nodesVisited: 0,
      };
    }

    validatePoint(query);

    if (!Number.isSafeInteger(k)) {
      throw new RangeError("k must be an integer");
    }

    const limit = Math.min(k, this.size);

    const heap = new MaxHeap<QuadtreeNeighbor>(compareNeighbors);

    let pointsExamined = 0;
    let nodesVisited = 0;

    function visit(node: QuadNode, bound: number): void {
      nodesVisited++;

      const worst = heap.peek();

      // Equality is not pruned because a smaller
      // ID could win a tie.
      if (heap.size === limit && worst && bound > worst.distanceSquared) {
        return;
      }

      if (node.children) {
        const ordered = node.children
          .map((child) => ({
            child,
            bound: minDistanceSquared(query, child.bounds),
          }))
          .sort((a, b) => a.bound - b.bound);

        for (const next of ordered) {
          visit(next.child, next.bound);
        }

        return;
      }

      for (const driver of node.points) {
        pointsExamined++;

        const candidate = {
          driver,
          distanceSquared: distanceSquared(query, driver),
        };

        const currentWorst = heap.peek();

        if (heap.size < limit) {
          heap.push(candidate);
        } else if (
          currentWorst &&
          compareNeighbors(candidate, currentWorst) < 0
        ) {
          heap.pop();
          heap.push(candidate);
        }
      }
    }

    visit(this.root, minDistanceSquared(query, this.root.bounds));

    const neighbors: QuadtreeNeighbor[] = [];

    while (heap.size > 0) {
      const next = heap.pop();

      if (next) {
        neighbors.push(next);
      }
    }

    neighbors.reverse();

    return {
      neighbors,
      pointsExamined,
      nodesVisited,
    };
  }
}
