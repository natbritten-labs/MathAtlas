/** Ehrenfeucht–Fraïssé games (Fraïssé 1954, Ehrenfeucht 1961): two worlds, a number of rounds, and a sentence that tells them apart. */
import { type Formula, all, atom, conj, disj, ex, not, show, v } from './formula';
import { type World, truth } from './model';

export type Words = readonly (readonly [name: string, arity: 1 | 2])[];
export interface Board {
  a: World;
  b: World;
  words: Words;
}
export type Pairs = readonly (readonly [number, number])[];

/** Do the chosen pairs look the same on both sides, as far as the words can tell? */
export function matches({ a, b, words }: Board, pairs: Pairs): boolean {
  const last = pairs.length - 1;
  for (let i = 0; i <= last; i++) {
    for (let j = 0; j <= last; j++) {
      if ((pairs[i][0] === pairs[j][0]) !== (pairs[i][1] === pairs[j][1])) return false;
      for (const [w, r] of words) if (r === 2 && a.holds(w, [pairs[i][0], pairs[j][0]]) !== b.holds(w, [pairs[i][1], pairs[j][1]])) return false;
    }
    for (const [w, r] of words) if (r === 1 && a.holds(w, [pairs[i][0]]) !== b.holds(w, [pairs[i][1]])) return false;
  }
  return true;
}

export class Game {
  private readonly memo = new Map<string, boolean>();
  constructor(readonly board: Board) {}

  /** Can the copier survive this many more rounds from here? */
  copierWins(pairs: Pairs, rounds: number): boolean {
    if (!matches(this.board, pairs)) return false;
    if (rounds === 0) return true;
    const k = `${rounds}|${pairs.map((p) => p.join()).sort().join(' ')}`;
    const known = this.memo.get(k);
    if (known !== undefined) return known;
    const { a, b } = this.board;
    const ok =
      range(a.size).every((x) => range(b.size).some((y) => this.copierWins([...pairs, [x, y]], rounds - 1))) &&
      range(b.size).every((y) => range(a.size).some((x) => this.copierWins([...pairs, [x, y]], rounds - 1)));
    this.memo.set(k, ok);
    return ok;
  }
  /** The copier's best answer to a choice on one side. −1 when that side is empty. */
  reply(pairs: Pairs, rounds: number, side: 'a' | 'b', thing: number): number {
    const other = side === 'a' ? this.board.b : this.board.a;
    const pair = (y: number): readonly [number, number] => (side === 'a' ? [thing, y] : [y, thing]);
    const options = range(other.size);
    return options.find((y) => this.copierWins([...pairs, pair(y)], rounds - 1)) ?? options.find((y) => matches(this.board, [...pairs, pair(y)])) ?? options[0] ?? -1;
  }
  /** A choice after which the copier is lost, if there is one. */
  attack(pairs: Pairs, rounds: number): { side: 'a' | 'b'; thing: number } | null {
    for (const side of ['a', 'b'] as const)
      for (const thing of range(this.board[side].size)) {
        const other = side === 'a' ? this.board.b : this.board.a;
        if (range(other.size).every((y) => !this.copierWins([...pairs, side === 'a' ? [thing, y] : [y, thing]], rounds - 1))) return { side, thing };
      }
    return null;
  }
  /** The fewest rounds in which the spoiler can win, up to a limit. */
  roundsNeeded(max: number): number | null {
    for (let k = 0; k <= max; k++) if (!this.copierWins([], k)) return k;
    return null;
  }

  /** A sentence with this many nested quantifiers at most that is true in the first world and false in the second. */
  sentence(rounds: number): Formula | null {
    if (this.copierWins([], rounds)) return null;
    const NAMES = ['x', 'y', 'z', 'u', 'w'];
    const tell = (pairs: Pairs, k: number): Formula => {
      if (!matches(this.board, pairs)) return this.difference(pairs, NAMES);
      const { a, b } = this.board;
      const x = NAMES[pairs.length];
      let best: Formula | null = null;
      let bestSize = Infinity;
      const offer = (f: Formula) => {
        const n = show(f).length;
        if (n < bestSize) [best, bestSize] = [f, n];
      };
      for (const p of range(a.size)) {
        if (range(b.size).some((q) => this.copierWins([...pairs, [p, q]], k - 1))) continue;
        offer(ex(x, conj(trim(range(b.size).map((q) => tell([...pairs, [p, q]], k - 1))))));
      }
      for (const q of range(b.size)) {
        if (range(a.size).some((p) => this.copierWins([...pairs, [p, q]], k - 1))) continue;
        offer(all(x, disj(trim(range(a.size).map((p) => tell([...pairs, [p, q]], k - 1))))));
      }
      return best!;
    };
    const { a, b } = this.board;
    const f = shrink(tell([], rounds), (g) => truth(g, a) && !truth(g, b));
    if (!truth(f, a) || truth(f, b)) throw new Error('the sentence does not tell the worlds apart');
    return f;
  }
  /** An atomic fact, or the denial of one, true of the first choices and false of the second. */
  private difference(pairs: Pairs, names: readonly string[]): Formula {
    const { a, b, words } = this.board;
    for (let i = pairs.length - 1; i >= 0; i--) {
      for (const [w, r] of words) {
        if (r !== 1) continue;
        const [s, t] = [a.holds(w, [pairs[i][0]]), b.holds(w, [pairs[i][1]])];
        if (s !== t) return s ? atom(w, v(names[i])) : not(atom(w, v(names[i])));
      }
      for (let j = 0; j < pairs.length; j++) {
        const s = pairs[i][0] === pairs[j][0];
        if (s !== (pairs[i][1] === pairs[j][1])) return s ? atom('=', v(names[i]), v(names[j])) : not(atom('=', v(names[i]), v(names[j])));
        for (const [w, r] of words) {
          if (r !== 2) continue;
          const [p, q] = [a.holds(w, [pairs[i][0], pairs[j][0]]), b.holds(w, [pairs[i][1], pairs[j][1]])];
          if (p !== q) return p ? atom(w, v(names[i]), v(names[j])) : not(atom(w, v(names[i]), v(names[j])));
        }
      }
    }
    throw new Error('nothing tells these apart');
  }
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const trim = (fs: Formula[]): Formula[] => [...new Map(fs.map((f) => [show(f), f])).values()];
/** Leave out parts that the sentence does not need. */
function shrink(f: Formula, good: (g: Formula) => boolean): Formula {
  const smaller = (g: Formula): Formula[] => {
    if (g.k === 'and' || g.k === 'or') return [g.a, g.b, ...smaller(g.a).map((a) => ({ ...g, a })), ...smaller(g.b).map((b) => ({ ...g, b }))];
    if ('a' in g) return smaller(g.a).map((a) => ({ ...g, a }) as Formula);
    return [];
  };
  let now = f;
  for (let i = 0; i < 200; i++) {
    const next = smaller(now).find(good);
    if (!next) break;
    now = next;
  }
  return now;
}

export const orderWorld = (n: number): World => ({ size: n, holds: (_, [x, y]) => x < y });
/** For lines of m and n beads the copier survives k rounds exactly when m = n or both have at least 2ᵏ − 1. */
export const linesLookAlike = (m: number, n: number, k: number): boolean => m === n || Math.min(m, n) >= 2 ** k - 1;
