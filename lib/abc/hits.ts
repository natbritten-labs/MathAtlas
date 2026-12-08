/**
 * Finding every abc hit (rad(abc) < c) with c ≤ N, or more generally every triple with
 * rad(abc) < c^λ.
 *
 * The search runs over c. For a hit, rad(a)·rad(b) < c / rad(c) =: R, so the one of a, b with the
 * smaller radical has radical below √R. Most c are close to squarefree, R is tiny, and almost
 * nothing needs checking; only c with a large repeated part (like 2^19) need real work. The
 * numbers are pre-sorted by radical, so the candidates for each c are a prefix of that list.
 * This is the idea behind the ABC@Home search (Palenstijn's thesis, chapter 7), in miniature.
 *
 * Numbers stay below 2^53: rad(x)·rad(y)·rad(c) < c^2.5, safe for N ≤ 2 × 10^6.
 */
import { gcdNumber } from './bigint';
import { radicalSieve } from './radical';

export const MAX_SEARCH_N = 2_000_000;

export interface Hit {
  a: number;
  b: number;
  c: number;
  rad: number;
  quality: number;
}

export interface RadTables {
  N: number;
  rad: Uint32Array;
  /** 1..N sorted by radical (ties by size). */
  byRad: Uint32Array;
  /** rad of byRad[i], for a tight inner loop. */
  radOfByRad: Uint32Array;
}

export function buildRadTables(N: number): RadTables {
  N = clampN(N);
  const rad = radicalSieve(N);
  // Counting sort by radical.
  const counts = new Uint32Array(N + 2);
  for (let n = 1; n <= N; n++) counts[rad[n] + 1]++;
  for (let r = 1; r <= N + 1; r++) counts[r] += counts[r - 1];
  const byRad = new Uint32Array(N);
  for (let n = 1; n <= N; n++) byRad[counts[rad[n]]++] = n;
  const radOfByRad = new Uint32Array(N);
  for (let i = 0; i < N; i++) radOfByRad[i] = rad[byRad[i]];
  return { N, rad, byRad, radOfByRad };
}

function clampN(N: number): number {
  if (!Number.isFinite(N)) return 3;
  return Math.max(3, Math.min(MAX_SEARCH_N, Math.floor(N)));
}

export interface HitSearch {
  tables: RadTables;
  /** Count triples with rad(abc) < c^lambda; λ = 1 gives the hits. */
  lambda: number;
  /** The next c to examine. */
  nextC: number;
  hits: Hit[];
  /** Candidate pairs examined so far (a measure of work). */
  checked: number;
  done: boolean;
}

export function createHitSearch(N: number, lambda = 1, tables?: RadTables): HitSearch {
  const t = tables && tables.N >= clampN(N) ? tables : buildRadTables(N);
  return { tables: t, lambda: Number.isFinite(lambda) ? lambda : 1, nextC: 3, hits: [], checked: 0, done: false };
}

/** Examine every c from s.nextC up to `upToC` (inclusive, capped at N). Mutates s. */
export function advanceHitSearch(s: HitSearch, upToC: number, N = s.tables.N): void {
  const { rad, byRad, radOfByRad } = s.tables;
  const last = Math.min(N, s.tables.N, Math.floor(upToC));
  const exact = s.lambda === 1;
  for (let c = s.nextC; c <= last; c++) {
    const rc = rad[c];
    const R = (exact ? c : Math.pow(c, s.lambda)) / rc;
    if (R <= 2) continue; // rad(a)·rad(b) ≥ 2 always
    const limit = Math.sqrt(R);
    for (let i = 0; i < radOfByRad.length; i++) {
      const rx = radOfByRad[i];
      if (rx >= limit) break;
      const x = byRad[i];
      if (x >= c) continue;
      const y = c - x;
      const ry = rad[y];
      if (rx >= ry) continue; // count each pair once, from the side with the smaller radical
      s.checked++;
      if (gcdNumber(rx, rc) !== 1) continue;
      const r = rx * ry * rc;
      if (exact ? r < c : r < Math.pow(c, s.lambda)) {
        s.hits.push({ a: Math.min(x, y), b: Math.max(x, y), c, rad: r, quality: Math.log(c) / Math.log(r) });
      }
    }
  }
  s.nextC = Math.max(s.nextC, last + 1);
  if (s.nextC > Math.min(N, s.tables.N)) s.done = true;
}

/**
 * Run for at most `budgetMs` milliseconds, in slices of c, then return (for use from an animation
 * frame so the page never freezes). Returns true while there is more to do.
 */
export function runHitSearchFor(s: HitSearch, budgetMs: number, N = s.tables.N, now: () => number = defaultNow): boolean {
  const start = now();
  while (!s.done && s.nextC <= N) {
    advanceHitSearch(s, s.nextC + 1023, N);
    if (now() - start > budgetMs) break;
  }
  if (s.nextC > N) s.done = true;
  return !s.done;
}

const defaultNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Every triple with c ≤ N and rad(abc) < c^λ, in order of c. Synchronous. */
export function findHits(N: number, lambda = 1, tables?: RadTables): Hit[] {
  const s = createHitSearch(N, lambda, tables);
  advanceHitSearch(s, s.tables.N, clampN(N));
  return s.hits;
}

/** The number of hits with c < bound and quality > threshold. */
export function countHits(hits: readonly Hit[], bound: number, threshold = 1): number {
  let n = 0;
  for (const h of hits) if (h.c < bound && h.quality > threshold) n++;
  return n;
}

/** The candidate a-values the search tries for one c, against the c/2 a brute-force search would try. */
export function candidatesFor(c: number, tables: RadTables): { R: number; tried: number[]; hits: Hit[]; bruteForce: number } {
  const { rad, byRad, radOfByRad } = tables;
  const rc = rad[c];
  const R = c / rc;
  const tried: number[] = [];
  const hits: Hit[] = [];
  if (c <= tables.N && R > 2) {
    const limit = Math.sqrt(R);
    for (let i = 0; i < radOfByRad.length; i++) {
      const rx = radOfByRad[i];
      if (rx >= limit) break;
      const x = byRad[i];
      if (x >= c) continue;
      const y = c - x;
      const ry = rad[y];
      if (rx >= ry) continue;
      tried.push(x);
      if (gcdNumber(rx, rc) !== 1) continue;
      const r = rx * ry * rc;
      if (r < c) hits.push({ a: Math.min(x, y), b: Math.max(x, y), c, rad: r, quality: Math.log(c) / Math.log(r) });
    }
  }
  return { R, tried, hits, bruteForce: Math.floor((c - 1) / 2) };
}
