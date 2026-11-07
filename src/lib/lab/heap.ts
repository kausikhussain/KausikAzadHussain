/**
 * Binary min-heap of integer ids keyed by float priorities.
 *
 * Backed by typed arrays so pushes and pops never allocate (the arrays only
 * grow, by doubling, if the initial capacity is exceeded). Duplicate ids are
 * allowed, which is what Dijkstra with lazy deletion needs: instead of a
 * decrease-key operation we push the node again and skip stale entries on pop.
 */
export class MinHeap {
  private ids: Int32Array;
  private keys: Float64Array;
  private count = 0;
  /** Priority of the entry returned by the most recent `pop()`. */
  lastKey = Number.NaN;

  constructor(capacity = 64) {
    const cap = Math.max(2, capacity | 0);
    this.ids = new Int32Array(cap);
    this.keys = new Float64Array(cap);
  }

  get size(): number {
    return this.count;
  }

  clear(): void {
    this.count = 0;
    this.lastKey = Number.NaN;
  }

  push(id: number, key: number): void {
    if (this.count === this.ids.length) this.grow();
    let i = this.count++;
    // Sift up: move parents down until the slot for `key` is found.
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.keys[parent] <= key) break;
      this.ids[i] = this.ids[parent];
      this.keys[i] = this.keys[parent];
      i = parent;
    }
    this.ids[i] = id;
    this.keys[i] = key;
  }

  /** Removes and returns the id with the smallest key, or -1 when empty. */
  pop(): number {
    if (this.count === 0) {
      this.lastKey = Number.NaN;
      return -1;
    }
    const topId = this.ids[0];
    this.lastKey = this.keys[0];
    const n = --this.count;
    if (n > 0) {
      const id = this.ids[n];
      const key = this.keys[n];
      let i = 0;
      // Sift down.
      for (;;) {
        const l = 2 * i + 1;
        if (l >= n) break;
        const r = l + 1;
        const c = r < n && this.keys[r] < this.keys[l] ? r : l;
        if (this.keys[c] >= key) break;
        this.ids[i] = this.ids[c];
        this.keys[i] = this.keys[c];
        i = c;
      }
      this.ids[i] = id;
      this.keys[i] = key;
    }
    return topId;
  }

  private grow(): void {
    const ids = new Int32Array(this.ids.length * 2);
    const keys = new Float64Array(this.keys.length * 2);
    ids.set(this.ids);
    keys.set(this.keys);
    this.ids = ids;
    this.keys = keys;
  }
}
