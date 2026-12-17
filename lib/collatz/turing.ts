/**
 * Two-symbol Turing machines in the bbchallenge text format, run fast on a growable typed-array
 * tape, for the Busy Beaver lesson.
 *
 * Format: one group of six characters per state, separated by underscores, giving the transition
 * on reading 0 and then on reading 1: the symbol to write, the move (L or R) and the next state
 * (A, B, …). "---" is an undefined transition (the machine halts on reaching it, without a step),
 * and a next state Z or H means the step is taken and then the machine halts. Steps are counted
 * the usual way, including the halting step.
 *
 * Champions (checked by the tests by running them):
 *  - BB(2): 1RB1LB_1LA1RZ, 6 steps, 4 ones.
 *  - BB(3): 1RB1RZ_1LB0RC_1LC1LA, 21 steps (S(3) = 21, Lin and Radó 1965), 5 ones; and
 *           1RB1RZ_0RC1RB_1LC1LA, 14 steps, 6 ones (Σ(3) = 6).
 *  - BB(4): 1RB1LB_1LA0LC_1RZ1LD_1RD0RA, 107 steps, 13 ones (Brady 1983).
 *  - BB(5): 1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RZ0LA, 47,176,870 steps, 4,098 ones (Marxen and
 *           Buntrock 1990); proved to be the champion by the bbchallenge collaboration, announced
 *           2 July 2024, with a Coq proof ("Determination of the fifth Busy Beaver value",
 *           arXiv:2509.12337, September 2025).
 *  - Antihydra, a six-state machine whose halting is open: 1RB1RA_0LC1LE_1LD1LC_1LA0LB_1LF1RE_---0RA
 *    (bbchallenge wiki, "Antihydra"; first reported 28 June 2024). See antihydra.ts.
 */

interface Transition {
  write: 0 | 1;
  move: 1 | -1;
  /** Next state index, or −1 to halt after this step. */
  next: number;
}

/** transitions[state][symbol], or null for an undefined transition. */
export type Machine = (Transition | null)[][];

/** Parse the bbchallenge text format. Throws on malformed input. */
export function parseMachine(code: string): Machine {
  const groups = code.trim().split('_');
  if (groups.length < 1 || groups.length > 26) throw new Error('a machine needs 1 to 26 states');
  return groups.map((g) => {
    if (g.length !== 6) throw new Error(`bad state "${g}"`);
    return [g.slice(0, 3), g.slice(3, 6)].map((t): Transition | null => {
      if (t === '---') return null;
      const m = /^([01])([LR])([A-Z])$/.exec(t);
      if (!m) throw new Error(`bad transition "${t}"`);
      const letter = m[3];
      const index = letter.charCodeAt(0) - 65;
      const next = letter === 'Z' || letter === 'H' || index >= groups.length ? -1 : index;
      return { write: m[1] === '1' ? 1 : 0, move: m[2] === 'R' ? 1 : -1, next };
    });
  });
}

export const STATE_NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export interface Champion {
  id: string;
  label: string;
  code: string;
  steps: number;
  ones: number;
  note: string;
}

export const CHAMPIONS: readonly Champion[] = [
  { id: 'bb2', label: 'BB(2)', code: '1RB1LB_1LA1RZ', steps: 6, ones: 4, note: 'The two-state champion: 6 steps, 4 ones (Radó 1962).' },
  { id: 'bb3', label: 'BB(3)', code: '1RB1RZ_1LB0RC_1LC1LA', steps: 21, ones: 5, note: 'The longest-running three-state machine: S(3) = 21 steps (Lin and Radó 1965).' },
  { id: 'bb3-ones', label: 'BB(3), most ones', code: '1RB1RZ_0RC1RB_1LC1LA', steps: 14, ones: 6, note: 'A three-state machine leaving the most ones, Σ(3) = 6, in 14 steps.' },
  { id: 'bb4', label: 'BB(4)', code: '1RB1LB_1LA0LC_1RZ1LD_1RD0RA', steps: 107, ones: 13, note: 'The four-state champion: 107 steps, 13 ones (Brady 1983).' },
  {
    id: 'bb5',
    label: 'BB(5)',
    code: '1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RZ0LA',
    steps: 47_176_870,
    ones: 4098,
    note: 'The five-state champion of Marxen and Buntrock: 47,176,870 steps and 4,098 ones, proved best by bbchallenge in 2024.',
  },
];

export const ANTIHYDRA_CODE = '1RB1RA_0LC1LE_1LD1LC_1LA0LB_1LF1RE_---0RA';

/** A running machine on a tape that grows in both directions as needed. */
export class TuringRun {
  readonly machine: Machine;
  tape: Uint8Array;
  /** Index in `tape` of cell 0 (the starting cell). */
  origin: number;
  head: number;
  state = 0;
  steps = 0;
  ones = 0;
  halted = false;

  constructor(machine: Machine | string, initialSize = 256) {
    this.machine = typeof machine === 'string' ? parseMachine(machine) : machine;
    this.tape = new Uint8Array(initialSize);
    this.origin = initialSize >> 1;
    this.head = this.origin;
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

  /**
   * Run up to `maxSteps` steps (fewer if it halts). With `stopAt`, also stop just before a step in
   * which the machine is in that state reading that symbol (after at least one step). Returns the
   * steps actually taken.
   */
  run(maxSteps: number, stopAt?: { state: number; symbol: 0 | 1 }): number {
    if (this.halted) return 0;
    const m = this.machine;
    let { tape, head, state, ones } = this;
    const stopState = stopAt ? stopAt.state : -2;
    const stopSymbol = stopAt ? stopAt.symbol : -2;
    let k = 0;
    while (k < maxSteps) {
      if (k > 0 && state === stopState && tape[head] === stopSymbol) break;
      if (head <= 0 || head >= tape.length - 1) {
        this.tape = tape;
        this.head = head;
        this.grow();
        tape = this.tape;
        head = this.head;
      }
      const sym = tape[head];
      const t = m[state][sym];
      if (t === null) {
        this.halted = true;
        break;
      }
      ones += t.write - sym;
      tape[head] = t.write;
      head += t.move;
      k++;
      if (t.next < 0) {
        this.halted = true;
        break;
      }
      state = t.next;
    }
    this.head = head;
    this.state = state;
    this.ones = ones;
    this.steps += k;
    return k;
  }

  /** The symbol at a cell (relative to the start). */
  cell(i: number): 0 | 1 {
    const j = i + this.origin;
    return j >= 0 && j < this.tape.length ? (this.tape[j] as 0 | 1) : 0;
  }

  /** Head position relative to the start. */
  get position(): number {
    return this.head - this.origin;
  }

  /** The cells from the leftmost to the rightmost 1 (empty if the tape is blank), and where they start. */
  nonBlank(): { from: number; cells: Uint8Array } {
    let lo = 0;
    let hi = this.tape.length - 1;
    while (lo <= hi && this.tape[lo] === 0) lo++;
    while (hi >= lo && this.tape[hi] === 0) hi--;
    if (lo > hi) return { from: this.position, cells: new Uint8Array(0) };
    return { from: lo - this.origin, cells: this.tape.slice(lo, hi + 1) };
  }
}
