/** Islands where some people always tell the truth and the others always lie: statements, a generator, and a chain of reasoning. */
import { mulberry32 } from './random';

export type Claim =
  | { k: 'is'; who: number; honest: boolean }
  | { k: 'same' | 'differ'; a: number; b: number }
  | { k: 'and' | 'or' | 'if'; a: Claim; b: Claim }
  | { k: 'count'; test: 'exactly' | 'atLeast' | 'atMost'; n: number; honest: boolean }
  | { k: 'parity'; even: boolean };
export interface Island {
  people: number;
  /** What each person says, or null for silence. */
  says: (Claim | null)[];
}
/** Bit i is set when person i is honest. */
export type World = number;
export const honest = (w: World, i: number): boolean => ((w >> i) & 1) === 1;
const bits = (w: number): number => {
  let n = 0;
  for (; w; w &= w - 1) n++;
  return n;
};

export function holds(c: Claim, w: World, people: number): boolean {
  switch (c.k) {
    case 'is': return honest(w, c.who) === c.honest;
    case 'same': return honest(w, c.a) === honest(w, c.b);
    case 'differ': return honest(w, c.a) !== honest(w, c.b);
    case 'and': return holds(c.a, w, people) && holds(c.b, w, people);
    case 'or': return holds(c.a, w, people) || holds(c.b, w, people);
    case 'if': return !holds(c.a, w, people) || holds(c.b, w, people);
    case 'parity': return (bits(w) % 2 === 0) === c.even;
    case 'count': {
      const n = c.honest ? bits(w) : people - bits(w);
      return c.test === 'exactly' ? n === c.n : c.test === 'atLeast' ? n >= c.n : n <= c.n;
    }
  }
}
/** Person i's words fit the world: honest exactly when what they say is so. */
export const fits = (isl: Island, w: World, i: number): boolean => {
  const c = isl.says[i];
  return !c || holds(c, w, isl.people) === honest(w, i);
};
export const worlds = (isl: Island): World[] => Array.from({ length: 1 << isl.people }, (_, w) => w).filter((w) => isl.says.every((_, i) => fits(isl, w, i)));

const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
/** The claim in plain English, as the speaker would say it. */
export function sayClaim(c: Claim, names: readonly string[], speaker = -1): string {
  const name = (i: number) => (i === speaker ? 'I' : names[i]);
  const be = (i: number) => (i === speaker ? 'am' : 'is');
  switch (c.k) {
    case 'is': return `${name(c.who)} ${be(c.who)} ${c.honest ? 'honest' : 'a liar'}`;
    case 'same':
    case 'differ': {
      const [a, b] = c.b === speaker ? [c.b, c.a] : [c.a, c.b];
      return a === speaker ? `${names[b]} and I are ${c.k === 'same' ? 'the same kind' : 'different kinds'}` : `${names[a]} and ${names[b]} are ${c.k === 'same' ? 'the same kind' : 'different kinds'}`;
    }
    case 'and': return `${sayClaim(c.a, names, speaker)}, and ${sayClaim(c.b, names, speaker)}`;
    case 'or': return `${sayClaim(c.a, names, speaker)}, or ${sayClaim(c.b, names, speaker)}`;
    case 'if': return `if ${sayClaim(c.a, names, speaker)}, then ${sayClaim(c.b, names, speaker)}`;
    case 'parity': return `an ${c.even ? 'even' : 'odd'} number of us are honest`;
    case 'count': {
      const kind = c.honest ? 'honest' : c.n === 1 ? 'a liar' : 'liars';
      if (c.n === 0 && c.test !== 'atLeast') return `none of us ${c.honest ? 'is honest' : 'is a liar'}`;
      const how = c.test === 'exactly' ? 'exactly' : c.test === 'atLeast' ? 'at least' : 'at most';
      return `${how} ${NUMBER[c.n]} of us ${c.n === 1 ? 'is' : 'are'} ${kind}`;
    }
  }
}

export interface Reason {
  /** The person settled by this step. */
  who: number;
  honest: boolean;
  /** Settled by supposing the opposite and running into this. */
  suppose: { who: number; honest: boolean; follows: { who: number; honest: boolean; because: number }[]; clash: number } | null;
  /** Or settled directly by this person's words. */
  because: number;
}

/** What follows, person by person, from what is known: one person's words at a time. */
function spread(isl: Island, known: Map<number, boolean>): { steps: { who: number; honest: boolean; because: number }[]; clash: number } {
  const steps: { who: number; honest: boolean; because: number }[] = [];
  for (let changed = true; changed; ) {
    changed = false;
    for (let i = 0; i < isl.people; i++) {
      if (!isl.says[i]) continue;
      const left = Array.from({ length: 1 << isl.people }, (_, w) => w).filter((w) => [...known].every(([p, h]) => honest(w, p) === h) && fits(isl, w, i));
      if (!left.length) return { steps, clash: i };
      for (let p = 0; p < isl.people; p++) {
        if (known.has(p) || !left.every((w) => honest(w, p) === honest(left[0], p))) continue;
        known.set(p, honest(left[0], p));
        steps.push({ who: p, honest: honest(left[0], p), because: i });
        changed = true;
      }
    }
  }
  return { steps, clash: -1 };
}

export interface Reasoning {
  steps: Reason[];
  settled: Map<number, boolean>;
  /** The statements cannot all be made, whoever is honest. */
  impossible: boolean;
}
/** Settle everyone who can be settled, by direct steps first and otherwise by supposing the opposite and finding a clash. */
export function reason(isl: Island): Reasoning {
  const known = new Map<number, boolean>();
  const steps: Reason[] = [];
  for (;;) {
    const s = spread(isl, known);
    for (const x of s.steps) steps.push({ who: x.who, honest: x.honest, because: x.because, suppose: null });
    if (s.clash >= 0) return { steps, settled: known, impossible: true };
    let best: Reason | null = null;
    for (let p = 0; p < isl.people; p++) {
      if (known.has(p)) continue;
      for (const h of [true, false]) {
        const trial = spread(isl, new Map([...known, [p, h]]));
        if (trial.clash < 0) continue;
        if (!best || trial.steps.length < best.suppose!.follows.length) best = { who: p, honest: !h, because: -1, suppose: { who: p, honest: h, follows: trial.steps, clash: trial.clash } };
      }
    }
    if (!best) break;
    steps.push(best);
    known.set(best.who, best.honest);
  }
  // Deeper case analysis may still leave no world at all.
  return { steps, settled: known, impossible: worlds(isl).length === 0 };
}

function randomClaim(rand: () => number, people: number, speaker: number, deep: boolean): Claim {
  const pick = (n: number) => Math.floor(rand() * n);
  const other = () => {
    const p = pick(people - 1);
    return p >= speaker ? p + 1 : p;
  };
  const r = rand();
  if (deep && r < 0.3) {
    const a: Claim = { k: 'is', who: other(), honest: rand() < 0.5 };
    let b: Claim = { k: 'is', who: other(), honest: rand() < 0.5 };
    if (b.who === a.who) b = { k: 'is', who: speaker, honest: false };
    return { k: rand() < 0.4 ? 'and' : rand() < 0.5 ? 'or' : 'if', a, b };
  }
  if (r < 0.55) return { k: 'is', who: other(), honest: rand() < 0.4 };
  if (r < 0.75) {
    const a = rand() < 0.5 ? speaker : other();
    let b = other();
    while (b === a) b = pick(people);
    return { k: rand() < 0.5 ? 'same' : 'differ', a, b };
  }
  if (r < 0.93) return { k: 'count', test: (['exactly', 'atLeast', 'atMost'] as const)[pick(3)], n: 1 + pick(people - 1), honest: rand() < 0.5 };
  return { k: 'parity', even: rand() < 0.5 };
}

/** A puzzle with exactly one answer, the same for the same seed. Everybody speaks. */
export function makeIsland(people: number, seed: number): Island {
  const rand = mulberry32(seed * 7919 + people * 104729 + 17);
  for (;;) {
    const isl: Island = { people, says: Array.from({ length: people }, (_, i) => randomClaim(rand, people, i, people > 2)) };
    const w = worlds(isl);
    // One answer, with both kinds present, that the chain of reasoning can reach in full.
    if (w.length === 1 && w[0] !== 0 && w[0] !== (1 << people) - 1 && reason(isl).settled.size === people) return isl;
  }
}
