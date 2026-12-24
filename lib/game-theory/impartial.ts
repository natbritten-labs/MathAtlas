/** Games where both players have the same moves and whoever moves last wins: Nim, taking games, and Chomp. */

export const nimSum = (values: readonly number[]): number => values.reduce((a, b) => a ^ b, 0);

/** The smallest whole number that is missing. */
export function mex(values: Iterable<number>): number {
  const seen = new Set(values);
  let m = 0;
  while (seen.has(m)) m++;
  return m;
}

/** What may happen when k counters are taken from a heap: clear it, leave one heap, or leave two. */
export interface Taking { clear: boolean; one: boolean; two: boolean }
/** rules[k − 1] is for taking k counters. */
export type TakingGame = readonly Taking[];

const can = (clear: boolean, one: boolean, two: boolean): Taking => ({ clear, one, two });
const subtraction = (...takes: number[]): TakingGame => Array.from({ length: Math.max(...takes) }, (_, k) => (takes.includes(k + 1) ? can(true, true, false) : can(false, false, false)));

export const TAKING_GAMES = {
  'Take 1, 2 or 3': subtraction(1, 2, 3),
  'Take 1, 3 or 4': subtraction(1, 3, 4),
  Kayles: [can(true, true, true), can(true, true, true)],
  'Dawson’s Kayles': [can(false, false, false), can(true, true, true)],
} as const satisfies Record<string, TakingGame>;

/** Heaps that one move can leave behind. */
export function leaves(rules: TakingGame, heap: number): { take: number; left: number[] }[] {
  return rules.flatMap((r, i) => {
    const take = i + 1;
    const rest = heap - take;
    if (rest < 0) return [];
    if (rest === 0) return r.clear ? [{ take, left: [] }] : [];
    const moves: { take: number; left: number[] }[] = r.one ? [{ take, left: [rest] }] : [];
    if (r.two) for (let a = 1; a <= rest - a; a++) moves.push({ take, left: [a, rest - a] });
    return moves;
  });
}

/** Grundy values of heaps 0 to `most`: each is the mex of the values its moves lead to. */
export function grundyValues(rules: TakingGame, most: number): number[] {
  const g = [0];
  for (let n = 1; n <= most; n++) g.push(mex(leaves(rules, n).map((m) => nimSum(m.left.map((h) => g[h])))));
  return g;
}

/**
 * The repeating pattern of a sequence of Grundy values, if this many values are enough to prove it goes on for ever:
 * a pattern of length p from n₀ on must be seen to hold up to 2n₀ + 2p + k, where k is the most that can be taken (Guy and Smith, 1956).
 */
export function period(rules: TakingGame, g: readonly number[]): { from: number; length: number } | null {
  const k = rules.length;
  for (let p = 1; p < g.length / 2; p++) {
    let from = g.length - p;
    while (from > 0 && g[from - 1] === g[from - 1 + p]) from--;
    if (2 * from + 2 * p + k < g.length) return { from, length: p };
  }
  return null;
}

export interface Heap { game: 'nim' | keyof typeof TAKING_GAMES; size: number }
export interface HeapMove { heap: number; take: number; left: number[] }

export const heapMoves = (h: Heap): { take: number; left: number[] }[] =>
  h.game === 'nim' ? Array.from({ length: h.size }, (_, i) => ({ take: i + 1, left: h.size - i - 1 > 0 ? [h.size - i - 1] : [] })) : leaves(TAKING_GAMES[h.game], h.size);

const tables = new Map<string, number[]>();
export function heapValue(h: Heap): number {
  if (h.game === 'nim') return h.size;
  let t = tables.get(h.game);
  if (!t || t.length <= h.size) tables.set(h.game, (t = grundyValues(TAKING_GAMES[h.game], Math.max(40, h.size))));
  return t[h.size];
}

export const sumMoves = (heaps: readonly Heap[]): HeapMove[] => heaps.flatMap((h, i) => heapMoves(h).map((m) => ({ heap: i, ...m })));
export const afterMove = (heaps: readonly Heap[], m: HeapMove): Heap[] => [...heaps.slice(0, m.heap), ...m.left.map((size) => ({ game: heaps[m.heap].game, size })), ...heaps.slice(m.heap + 1)];

/** Every move that leaves the other player lost: those that bring the nim-sum to zero. */
export const winningMoves = (heaps: readonly Heap[]): HeapMove[] => sumMoves(heaps).filter((m) => nimSum(afterMove(heaps, m).map(heapValue)) === 0);

/** A chocolate bar as the number of squares left in each row, from the top. The bottom-left square is poisoned. */
export type Bar = readonly number[];

/** Chomp a square: it and everything above and to its right goes. Row 0 is the poisoned row. */
export const chomp = (bar: Bar, row: number, col: number): number[] => bar.map((w, r) => (r >= row ? Math.min(w, col) : w)).filter((w) => w > 0);

const lost = new Map<string, boolean>();
/** Whether the player to move must be left with the poisoned square. */
export function chompLost(bar: Bar): boolean {
  if (bar.length === 1 && bar[0] === 1) return true;
  const key = bar.join();
  const known = lost.get(key);
  if (known !== undefined) return known;
  let answer = true;
  for (let r = 0; r < bar.length && answer; r++) for (let c = 0; c < bar[r]; c++) if ((r > 0 || c > 0) && chompLost(chomp(bar, r, c))) { answer = false; break; }
  lost.set(key, answer);
  return answer;
}

export const chompWins = (bar: Bar): [number, number][] => bar.flatMap((w, r) => Array.from({ length: w }, (_, c): [number, number] => [r, c]).filter(([, c]) => (r > 0 || c > 0) && chompLost(chomp(bar, r, c))));
