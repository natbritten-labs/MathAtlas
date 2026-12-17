/**
 * Busy beavers (Radó, "On non-computable functions", Bell System Technical Journal 41, 1962):
 * among n-state, two-symbol Turing machines started on a blank tape that halt, S(n) is the most
 * steps and Σ(n) the most 1s left on the tape. Known values: S(2) = 6, S(3) = 21 (Lin and Radó
 * 1965), S(4) = 107 (Brady 1983), S(5) = 47,176,870 (the bbchallenge collaboration, 2024, checked
 * in Coq; arXiv:2509.12337).
 *
 * This module enumerates every machine in tree normal form: machines are built as they run, and a
 * transition is only chosen (in every possible way) when the machine first needs it, with states
 * introduced in order. That covers every machine up to renaming of states and leaves out
 * transitions that are never used. Each is run to a step cap and checked by two simple deciders
 * that prove non-halting: an exact repeat of the whole configuration (a cycler), and a translated
 * cycler (a record-breaking position reached twice in the same state with the same tape behind
 * it, so the run repeats, shifted, for ever). What neither decides within the cap is reported as
 * undecided rather than guessed.
 */

export interface BbTransition {
  write: 0 | 1;
  move: 1 | -1;
  /** Next state, or −1 to halt. */
  next: number;
}

/** table[state * 2 + symbol]: a transition, or null if not yet chosen. */
export type BbTable = (BbTransition | null)[];

export type BbVerdict = 'halts' | 'cycler' | 'translated-cycler' | 'undecided';

export interface BbMachine {
  /** bbchallenge notation, e.g. 1RB1LB_1LA1RZ ("---" for an unused transition). */
  code: string;
  verdict: BbVerdict;
  /** Steps to halt (counting the halting step), for machines that halt. */
  steps: number;
  /** 1s on the tape when it halts. */
  ones: number;
}

const LETTERS = 'ABCDEFGHIJ';

export function bbCode(table: BbTable, states: number): string {
  const groups: string[] = [];
  for (let s = 0; s < states; s++) {
    let g = '';
    for (const sym of [0, 1]) {
      const t = table[s * 2 + sym];
      g += t ? `${t.write}${t.move > 0 ? 'R' : 'L'}${t.next < 0 ? 'Z' : LETTERS[t.next]}` : '---';
    }
    groups.push(g);
  }
  return groups.join('_');
}

interface Outcome {
  kind: 'halt' | 'undefined' | 'cycler' | 'translated-cycler' | 'cap';
  steps: number;
  ones: number;
  /** For 'undefined': the state and symbol whose transition is missing. */
  state?: number;
  symbol?: number;
}

/** Run a partial machine from a blank tape until it halts, needs a missing transition, or a cap. */
function simulate(table: BbTable, cap: number): Outcome {
  const size = 2 * cap + 8;
  const tape = new Uint8Array(size);
  const origin = cap + 4;
  let head = origin;
  let state = 0;
  let lo = head;
  let hi = head;
  const seen = new Set<string>();
  // Record-breaking moments to the right and to the left, for the translated-cycler check.
  const records: { dir: 1 | -1; step: number; state: number; head: number; tape: Uint8Array; reach: number }[] = [];
  for (let steps = 0; steps < cap; steps++) {
    const sym = tape[head];
    const t = table[state * 2 + sym];
    if (!t) {
      let ones = 0;
      for (let i = lo; i <= hi; i++) ones += tape[i];
      return { kind: 'undefined', steps, ones, state, symbol: sym };
    }
    tape[head] = t.write;
    head += t.move;
    if (t.next < 0) {
      let ones = 0;
      for (let i = Math.min(lo, head); i <= Math.max(hi, head); i++) ones += tape[i];
      return { kind: 'halt', steps: steps + 1, ones };
    }
    state = t.next;
    // How far back from its record each earlier record's head has since gone.
    for (const r of records) r.reach = Math.max(r.reach, r.dir * (r.head - head));
    if (head < lo || head > hi) {
      const dir: 1 | -1 = head > hi ? 1 : -1;
      if (dir > 0) hi = head;
      else lo = head;
      // A translated cycler: an earlier record in the same direction and state such that the
      // stretch of tape the machine has looked at since (reach cells behind the record) is the
      // same now, shifted. Everything ahead of a record is blank, so the run from now on repeats
      // the run since then, shifted, for ever. This is a proof, not a guess.
      for (const r of records) {
        if (r.dir !== dir || r.state !== state) continue;
        let same = true;
        for (let k = 0; k <= r.reach && same; k++) if (r.tape[r.head - dir * k] !== tape[head - dir * k]) same = false;
        if (same) return { kind: 'translated-cycler', steps: steps + 1, ones: 0 };
      }
      records.push({ dir, step: steps, state, head, tape: tape.slice(), reach: 0 });
    }
    // An exact repeat of the whole configuration (state, head, tape) is a cycle.
    const conf = `${state}|${head}|${tape.slice(lo, hi + 1).join('')}|${lo}`;
    if (seen.has(conf)) return { kind: 'cycler', steps: steps + 1, ones: 0 };
    seen.add(conf);
    if (head <= 1 || head >= size - 2) return { kind: 'cap', steps: steps + 1, ones: 0 };
  }
  return { kind: 'cap', steps: cap, ones: 0 };
}

export interface EnumerationStats {
  states: number;
  machines: number;
  halting: number;
  cyclers: number;
  translated: number;
  undecided: number;
  /** The longest-running halting machine found so far. */
  champion: BbMachine | null;
  /** The halting machine leaving the most 1s. */
  onesChampion: BbMachine | null;
  /** Halting machines by step count. */
  stepHistogram: Map<number, number>;
  done: boolean;
}

/**
 * Enumerate n-state machines in tree normal form, in chunks. The first transition is fixed as
 * 1RB (A on 0 writes 1, moves right, goes to B), as is standard: a left move is the mirror image,
 * and writing 0 or staying in A leaves the tape blank in state A, so the machine never halts or
 * repeats the same start. A missing transition becomes, in turn, the halting transition (written
 * 1RZ) and every non-halting choice; a machine with every transition defined cannot halt, so it
 * is not explored further. Create with `new BbEnumerator(n)` and call `advance`.
 */
export class BbEnumerator {
  private stack: BbTable[] = [];
  readonly stats: EnumerationStats;
  readonly undecidedExamples: string[] = [];

  constructor(
    readonly states: number,
    readonly cap = states <= 2 ? 50 : 200,
  ) {
    if (states < 1 || states > 3) throw new Error('enumerate 1 to 3 states');
    const table: BbTable = Array(states * 2).fill(null);
    if (states === 1) {
      // With one state the only interesting first move halts or loops.
      for (const write of [0, 1] as const) for (const move of [1, -1] as const) for (const next of [0, -1]) this.stack.push([{ write, move, next }, null]);
    } else {
      table[0] = { write: 1, move: 1, next: 1 };
      this.stack.push(table);
    }
    this.stats = {
      states,
      machines: 0,
      halting: 0,
      cyclers: 0,
      translated: 0,
      undecided: 0,
      champion: null,
      onesChampion: null,
      stepHistogram: new Map(),
      done: false,
    };
  }

  /** Process up to `budget` partial machines. */
  advance(budget = 2000): EnumerationStats {
    let work = 0;
    while (this.stack.length && work < budget) {
      work++;
      const table = this.stack.pop()!;
      const out = simulate(table, this.cap);
      if (out.kind === 'undefined') {
        // Branch on the missing transition: halt, or write/move/go to a state already used or the
        // next new one.
        const used = new Set<number>([0]);
        table.forEach((t) => t && t.next >= 0 && used.add(t.next));
        const maxState = Math.min(this.states - 1, Math.max(...used) + 1);
        const slot = out.state! * 2 + out.symbol!;
        const defined = table.filter(Boolean).length;
        // Halting: the last undefined transition becomes the halting one (write 1, move R), which
        // maximises steps and ones; this leaf is the halting machine.
        const halting = [...table];
        halting[slot] = { write: 1, move: 1, next: -1 };
        this.record(halting, 'halts', out.steps + 1, out.ones + (out.symbol === 0 ? 1 : 0));
        if (defined < this.states * 2 - 1) {
          for (let next = 0; next <= maxState; next++)
            for (const write of [0, 1] as const)
              for (const move of [1, -1] as const) {
                const t = [...table];
                t[slot] = { write, move, next };
                this.stack.push(t);
              }
        }
        continue;
      }
      if (out.kind === 'halt') this.record(table, 'halts', out.steps, out.ones);
      else if (out.kind === 'cycler') this.record(table, 'cycler', 0, 0);
      else if (out.kind === 'translated-cycler') this.record(table, 'translated-cycler', 0, 0);
      else this.record(table, 'undecided', 0, 0);
    }
    this.stats.done = this.stack.length === 0;
    return this.stats;
  }

  private record(table: BbTable, verdict: BbVerdict, steps: number, ones: number) {
    const s = this.stats;
    s.machines++;
    const m: BbMachine = { code: bbCode(table, this.states), verdict, steps, ones };
    if (verdict === 'halts') {
      s.halting++;
      s.stepHistogram.set(steps, (s.stepHistogram.get(steps) ?? 0) + 1);
      if (!s.champion || steps > s.champion.steps) s.champion = m;
      if (!s.onesChampion || ones > s.onesChampion.ones) s.onesChampion = m;
    } else if (verdict === 'cycler') s.cyclers++;
    else if (verdict === 'translated-cycler') s.translated++;
    else {
      s.undecided++;
      if (this.undecidedExamples.length < 20) this.undecidedExamples.push(m.code);
    }
  }
}

/** Enumerate all n-state machines in one go (for tests and small n). */
export function enumerateBusyBeavers(states: number, cap?: number): EnumerationStats {
  const e = new BbEnumerator(states, cap);
  let s = e.advance(Number.MAX_SAFE_INTEGER);
  while (!s.done) s = e.advance(Number.MAX_SAFE_INTEGER);
  return s;
}
