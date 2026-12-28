import type { Cell, Driver, Point } from "./types.js";

function validateCellSize(size: number): void {
  if (!Number.isFinite(size) || size <= 0) {
    throw new RangeError("Cell size must be positive and finite");
  }
}

export function cellOf(point: Point, cellSize: number): Cell {
  validateCellSize(cellSize);

  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError("Coordinates must be finite");
  }

  const x = Math.floor(point.x / cellSize);
  const y = Math.floor(point.y / cellSize);

  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) {
    throw new RangeError("Cell coordinates exceed the safe integer range");
  }

  return { x: x || 0, y: y || 0 };
}

function cellKey(cell: Cell): string {
  return `${cell.x},${cell.y}`;
}

interface Bucket {
  readonly cell: Cell;
  readonly drivers: Map<string, Driver>;
}

export class GridIndex {
  private readonly cells = new Map<string, Bucket>();
  private readonly drivers = new Map<string, Driver>();

  constructor(public readonly cellSize: number) {
    validateCellSize(cellSize);
  }

  get size(): number {
    return this.drivers.size;
  }

  get occupiedCellCount(): number {
    return this.cells.size;
  }

  insert(driver: Driver): boolean {
    if (this.drivers.has(driver.id)) return false;

    const cell = cellOf(driver, this.cellSize);
    const stored: Driver = Object.freeze({ ...driver });

    this.addToCell(stored, cell);
    this.drivers.set(stored.id, stored);

    return true;
  }

  remove(id: string): boolean {
    const driver = this.drivers.get(id);

    if (!driver) return false;

    this.removeFromCell(id, cellOf(driver, this.cellSize));
    this.drivers.delete(id);

    return true;
  }

  move(id: string, position: Point): boolean {
    const driver = this.drivers.get(id);

    if (!driver) return false;

    const oldCell = cellOf(driver, this.cellSize);
    const newCell = cellOf(position, this.cellSize);

    const updated: Driver = Object.freeze({
      id,
      x: position.x,
      y: position.y,
    });

    if (cellKey(oldCell) !== cellKey(newCell)) {
      this.removeFromCell(id, oldCell);
    }

    this.addToCell(updated, newCell);
    this.drivers.set(id, updated);

    return true;
  }

  getDriver(id: string): Driver | undefined {
    return this.drivers.get(id);
  }

  getDriversInCell(cell: Cell): Driver[] {
    const bucket = this.cells.get(cellKey(cell));

    return bucket ? [...bucket.drivers.values()] : [];
  }

  getOccupiedCells(): Cell[] {
    return [...this.cells.values()].map((bucket) => ({
      ...bucket.cell,
    }));
  }

  private addToCell(driver: Driver, cell: Cell): void {
    const key = cellKey(cell);
    let bucket = this.cells.get(key);

    if (!bucket) {
      bucket = {
        cell,
        drivers: new Map<string, Driver>(),
      };

      this.cells.set(key, bucket);
    }

    bucket.drivers.set(driver.id, driver);
  }

  private removeFromCell(id: string, cell: Cell): void {
    const key = cellKey(cell);
    const bucket = this.cells.get(key);

    if (!bucket) return;

    bucket.drivers.delete(id);

    if (bucket.drivers.size === 0) {
      this.cells.delete(key);
    }
  }
}
