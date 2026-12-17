/**
 * Knowing a busy beaver value decides halting. S(n) is the most steps any n-state, two-symbol
 * machine takes from a blank tape before halting, so an n-state machine that has run S(n) steps
 * without halting never will. The values are known up to five states:
 * S(1) = 1, S(2) = 6, S(3) = 21 (Lin and Radó 1965), S(4) = 107 (Brady 1983) and
 * S(5) = 47,176,870 (the bbchallenge collaboration, 2024, with a Coq proof; arXiv:2509.12337).
 * For six states no such bound is known, and the machines in lib/collatz/turing.ts show why.
 *
 * Machines use the bbchallenge text format of lib/collatz/turing.ts. A transition that is not
 * defined ("---") halts on reaching it; with the step counted, as the busy beaver convention
 * does, it would take one step more, so the bound still applies.
 */

import type { Machine } from '@/lib/collatz/turing';

export const BUSY_BEAVER_STEPS: Record<number, number> = { 1: 1, 2: 6, 3: 21, 4: 107, 5: 47_176_870 };

const LETTERS = 'ABCDEFGHIJ';

/**
 * A seeded random machine with `states` states and exactly one halting transition (written 1RZ),
 * every other transition chosen uniformly from write 0/1, move L/R and next state.
 */
export function randomMachine(states: number, seed: number): string {
  if (!Number.isInteger(states) || states < 1 || states > 6) throw new Error('1 to 6 states');
  let x = (seed >>> 0) * 2654435761 || 1;
  const rnd = (n: number) => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x % n;
  };
  const halt = rnd(states * 2);
  const groups: string[] = [];
  for (let s = 0; s < states; s++) {
    let g = '';
    for (let sym = 0; sym < 2; sym++) {
      if (s * 2 + sym === halt) g += '1RZ';
      else g += `${rnd(2)}${rnd(2) ? 'R' : 'L'}${LETTERS[rnd(states)]}`;
    }
    groups.push(g);
  }
  return groups.join('_');
}

/** The number of states in a machine code, or null if malformed. */
export function statesOf(code: string): number | null {
  const groups = code.trim().split('_');
  if (groups.some((g) => !/^([01][LR][A-Z]|---){2}$/.test(g))) return null;
  return groups.length;
}

/** Cells of tape kept behind a record-breaking position for the translated-cycle check. */
const WINDOW = 512;

interface RecordMark {
  state: number;
  /** Head position, relative to the start cell. */
  pos: number;
  /** How far behind `pos` the head has gone since. */
  reach: number;
  /** The tape behind `pos` (window[k] is the cell k behind) when the record was set. */
  window: Uint8Array;
}

/**
 * A machine run from a blank tape, in chunks, that also watches for a proof that it never halts:
 * a translated cycle. Whenever the head reaches a cell further out than ever before, it is
 * compared with a kept earlier record in the same direction: if the state is the same and the
 * stretch of tape the machine has looked at since (`reach` cells behind the old record) is the
 * same now behind the head, then, since everything ahead of both is blank, the run repeats itself
 * shifted along the tape for ever. Records are kept at the 1st, 2nd, 4th, 8th, … record (Brent's
 * cycle-finding trick), so any translated cycle is caught within about twice its start plus its
 * period. A run that walks off along blank tape is the simplest case. Without this check such a
 * run would grow its tape by tens of millions of cells on the way to S(5).
 */
export class HaltDecider {
  readonly machine: Machine;
  tape: Uint8Array;
  origin: number;
  head: number;
  state = 0;
  steps = 0;
  halted = false;
  /** Set once a translated cycle is found: the machine provably never halts. */
  neverHalts = false;
  private lo = 0;
  private hi = 0;
  private counts = { [1]: 0, [-1]: 0 } as Record<number, number>;
  private marks: Record<number, RecordMark | null> = { [1]: null, [-1]: null };

  constructor(machine: Machine, initialSize = 256) {
    this.machine = machine;
    this.tape = new Uint8Array(initialSize);
    this.origin = initialSize >> 1;
    this.head = this.origin;
  }

  get finished(): boolean {
    return this.halted || this.neverHalts;
  }

  private grow() {
    const old = this.tape;
    const bigger = new Uint8Array(old.length * 2);
    const offset = old.length >> 1;
    bigger.set(old, offset);
    this.tape = bigger;
    this.origin += offset;
    this.head += offset;
  }

  private onRecord(dir: 1 | -1) {
    const pos = this.head - this.origin;
    const count = ++this.counts[dir];
    const mark = this.marks[dir];
    if (mark && mark.state === this.state && mark.reach < WINDOW) {
      let same = true;
      for (let k = 0; k <= mark.reach && same; k++) {
        const j = this.head - dir * k;
        const now = j >= 0 && j < this.tape.length ? this.tape[j] : 0;
        if (now !== mark.window[k]) same = false;
      }
      if (same) {
        this.neverHalts = true;
        return;
      }
    }
    // Keep this record if the count is a power of two (or nothing usable is kept).
    if ((count & (count - 1)) === 0 || !mark || mark.reach >= WINDOW) {
      const window = new Uint8Array(WINDOW + 1);
      for (let k = 0; k <= WINDOW; k++) {
        const j = this.head - dir * k;
        window[k] = j >= 0 && j < this.tape.length ? this.tape[j] : 0;
      }
      this.marks[dir] = { state: this.state, pos, reach: 0, window };
    }
  }

  /** Run up to `maxSteps` more steps; stops early on halting or on finding a translated cycle. */
  run(maxSteps: number): number {
    const m = this.machine;
    let k = 0;
    while (k < maxSteps && !this.halted && !this.neverHalts) {
      if (this.head <= 0 || this.head >= this.tape.length - 1) this.grow();
      const sym = this.tape[this.head];
      const t = m[this.state][sym];
      if (t === null) {
        this.halted = true;
        break;
      }
      this.tape[this.head] = t.write;
      this.head += t.move;
      k++;
      this.steps++;
      if (t.next < 0) {
        this.halted = true;
        break;
      }
      this.state = t.next;
      const pos = this.head - this.origin;
      const r = this.marks[1];
      if (r && r.pos - pos > r.reach) r.reach = r.pos - pos;
      const l = this.marks[-1];
      if (l && pos - l.pos > l.reach) l.reach = pos - l.pos;
      if (pos > this.hi) {
        this.hi = pos;
        this.onRecord(1);
      } else if (pos < this.lo) {
        this.lo = pos;
        this.onRecord(-1);
      }
    }
    return k;
  }
}
