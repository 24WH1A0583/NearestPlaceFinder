export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Driver extends Point {
  readonly id: string;
}

export interface Cell {
  readonly x: number;
  readonly y: number;
}
