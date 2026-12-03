/**
 * An experience-replay buffer (Lin, 1992): a fixed-capacity ring of
 * transitions. Once full, each new transition overwrites the oldest, and
 * minibatches are drawn uniformly at random from what is stored.
 */

import { randInt, type Rng } from './random';

export class ReplayBuffer<T> {
  readonly capacity: number;
  private items: T[] = [];
  /** Index the next push will write to. */
  private head = 0;
  /** Total transitions ever pushed. */
  pushed = 0;

  constructor(capacity: number) {
    if (capacity < 1) throw new Error('capacity must be at least 1');
    this.capacity = capacity;
  }

  get size(): number {
    return this.items.length;
  }

  /** Store a transition, overwriting the oldest once full. Returns the slot used. */
  push(item: T): number {
    const slot = this.head;
    if (this.items.length < this.capacity) this.items.push(item);
    else this.items[slot] = item;
    this.head = (this.head + 1) % this.capacity;
    this.pushed++;
    return slot;
  }

  get(slot: number): T {
    return this.items[slot];
  }

  /** Slot of the most recently pushed transition (−1 when empty). */
  get newest(): number {
    return this.items.length ? (this.head - 1 + this.capacity) % this.capacity : -1;
  }

  /** Draw `n` slots uniformly at random, with replacement. */
  sampleSlots(n: number, rng: Rng, out: number[] = []): number[] {
    out.length = 0;
    const size = this.items.length;
    if (!size) return out;
    for (let i = 0; i < n; i++) out.push(randInt(rng, size));
    return out;
  }

  clear(): void {
    this.items = [];
    this.head = 0;
    this.pushed = 0;
  }
}
