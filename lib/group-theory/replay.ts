/** Replay the steps of a coset enumeration one at a time, keeping the diagram as it was at each moment. */
import type { Step } from './enumerate';

export interface Arrow {
  from: number;
  /** The generator, so that an arrow for an inverse is kept pointing the other way. */
  letter: number;
  to: number;
}
export class Replay {
  readonly alive = new Set([0]);
  arrows = new Map<string, Arrow>();
  done = 0;
  constructor(readonly steps: readonly Step[]) {}
  private put(from: number, x: number, to: number) {
    const a = x & 1 ? { from: to, letter: x >> 1, to: from } : { from, letter: x >> 1, to };
    const key = `${a.from},${a.letter}`;
    if (!this.arrows.has(key)) this.arrows.set(key, a);
  }
  /** Do the next step and return it, or null at the end. */
  next(): Step | null {
    const s = this.steps[this.done];
    if (!s) return null;
    this.done++;
    if (s.kind === 'merge') {
      this.alive.delete(s.gone);
      const old = this.arrows;
      this.arrows = new Map();
      const name = (v: number) => (v === s.gone ? s.kept : v);
      for (const a of old.values()) this.put(name(a.from), 2 * a.letter, name(a.to));
    } else {
      this.alive.add(s.to);
      this.put(s.from, s.letter, s.to);
    }
    return s;
  }
}
