export type Comparator<T> = (a: T, b: T) => number;

export class MaxHeap<T> {
  private readonly items: T[] = [];

  constructor(private readonly compare: Comparator<T>) {}

  get size(): number {
    return this.items.length;
  }

  peek(): T | undefined {
    return this.items[0];
  }

  push(value: T): void {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }

  pop(): T | undefined {
    if (this.items.length === 0) return undefined;

    const root = this.at(0);
    const last = this.at(this.items.length - 1);
    this.items.pop();

    if (this.items.length > 0) {
      this.items[0] = last;
      this.siftDown(0);
    }

    return root;
  }

  private siftUp(index: number): void {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);

      if (this.compare(this.at(index), this.at(parent)) <= 0) break;

      this.swap(index, parent);
      index = parent;
    }
  }

  private siftDown(index: number): void {
    while (true) {
      const left = 2 * index + 1;
      const right = 2 * index + 2;
      let largest = index;

      if (
        left < this.size &&
        this.compare(this.at(left), this.at(largest)) > 0
      ) {
        largest = left;
      }

      if (
        right < this.size &&
        this.compare(this.at(right), this.at(largest)) > 0
      ) {
        largest = right;
      }

      if (largest === index) break;

      this.swap(index, largest);
      index = largest;
    }
  }

  private swap(i: number, j: number): void {
    const first = this.at(i);
    this.items[i] = this.at(j);
    this.items[j] = first;
  }

  private at(index: number): T {
    if (index < 0 || index >= this.items.length) {
      throw new RangeError("Heap index out of range");
    }

    // The index is valid and the array is dense.
    return this.items[index] as T;
  }
}
