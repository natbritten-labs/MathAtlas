/**
 * Ramsey-type patterns on the integers, and the search for a colouring that
 * escapes them.
 *
 * Three families share one shape: a pattern is a finite set of integers, and a
 * colouring "fails" when some pattern is entirely one colour. Van der Waerden
 * uses arithmetic progressions, Schur uses solutions of x + y = z, and the
 * Boolean Pythagorean triples problem uses x² + y² = z². The theorems say the
 * same thing in each case — colour far enough and you cannot escape.
 *
 * Everything here is exact integer work, so there is nothing to overflow. The
 * risk is the search, which is exponential; every entry point takes a step
 * budget and reports honestly when it runs out rather than freezing the tab or
 * guessing an answer.
 */

export type PatternFamily = 'ap' | 'sum' | 'pythagorean';

interface Pattern {
  /** Distinct members, ascending. The largest is always the last. */
  members: number[];
  /** Human-readable form, e.g. "3 + 3 = 6" or "5, 9, 13". */
  label: string;
}

interface PatternSet {
  family: PatternFamily;
  n: number;
  patterns: Pattern[];
  /**
   * Indices into `patterns`, bucketed by the pattern's largest member. The
   * solver assigns 1, 2, 3, … in order, so this is exactly the set of
   * constraints that become checkable when it reaches z.
   */
  byLargest: number[][];
}

/** All patterns of the given family inside 1…n. */
export function buildPatterns(n: number, family: PatternFamily, length = 3): PatternSet {
  const patterns: Pattern[] = [];

  if (family === 'ap') {
    for (let start = 1; start <= n; start++) {
      for (let step = 1; start + (length - 1) * step <= n; step++) {
        const members: number[] = [];
        for (let i = 0; i < length; i++) members.push(start + i * step);
        patterns.push({ members, label: members.join(', ') });
      }
    }
  } else if (family === 'sum') {
    for (let z = 1; z <= n; z++) {
      for (let x = 1; x * 2 <= z; x++) {
        const y = z - x;
        if (y >= z || y < 1) continue;
        const members = x === y ? [x, z] : [x, y, z];
        patterns.push({ members, label: `${x} + ${y} = ${z}` });
      }
    }
  } else {
    for (let z = 1; z <= n; z++) {
      for (let x = 1; x < z; x++) {
        const squared = z * z - x * x;
        const y = Math.round(Math.sqrt(squared));
        if (y < x || y >= z || y * y !== squared) continue;
        const members = x === y ? [x, z] : [x, y, z];
        patterns.push({ members, label: `${x}² + ${y}² = ${z}²` });
      }
    }
  }

  const byLargest: number[][] = Array.from({ length: n + 1 }, () => []);
  patterns.forEach((pattern, index) => {
    byLargest[pattern.members[pattern.members.length - 1]].push(index);
  });

  return { family, n, patterns, byLargest };
}

/** −1 means uncoloured; an uncoloured member never completes a violation. */
export const UNCOLOURED = -1;

/** Every pattern that is fully coloured and entirely one colour. */
export function monochromaticPatterns(
  colours: Int8Array,
  set: PatternSet,
): Array<{ pattern: Pattern; colour: number }> {
  const hits: Array<{ pattern: Pattern; colour: number }> = [];
  for (const pattern of set.patterns) {
    const first = colours[pattern.members[0]];
    if (first === UNCOLOURED) continue;
    let same = true;
    for (let i = 1; i < pattern.members.length; i++) {
      if (colours[pattern.members[i]] !== first) {
        same = false;
        break;
      }
    }
    if (same) hits.push({ pattern, colour: first });
  }
  return hits;
}

type SolveStatus = 'found' | 'impossible' | 'budget';

interface SolveResult {
  status: SolveStatus;
  /** A colouring indexed 1…n, or null when none was produced. */
  colours: Int8Array | null;
  steps: number;
}

/**
 * Backtracking search for a colouring of 1…n with no monochromatic pattern.
 *
 * Two things keep it tractable. Integers are assigned in increasing order, so
 * every constraint is checked the moment its largest member is placed and a
 * doomed branch dies immediately. And colours are only ever introduced in
 * order — the first integer to use colour 2 must come after the first to use
 * colour 1 — which quotients out the k! relabellings for free.
 */
export function solveColouring(
  set: PatternSet,
  colourCount: number,
  budget: number,
): SolveResult {
  const n = set.n;
  const colours = new Int8Array(n + 1).fill(UNCOLOURED);
  let highestUsed = -1;
  let steps = 0;
  let exhaustedBudget = false;

  const assign = (z: number): boolean => {
    if (steps++ > budget) {
      exhaustedBudget = true;
      return false;
    }
    if (z > n) return true;

    const limit = Math.min(colourCount - 1, highestUsed + 1);
    for (let colour = 0; colour <= limit; colour++) {
      let blocked = false;
      for (const index of set.byLargest[z]) {
        const members = set.patterns[index].members;
        let allSame = true;
        for (let i = 0; i < members.length - 1; i++) {
          if (colours[members[i]] !== colour) {
            allSame = false;
            break;
          }
        }
        if (allSame) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      colours[z] = colour;
      const previousHighest = highestUsed;
      if (colour > highestUsed) highestUsed = colour;
      if (assign(z + 1)) return true;
      if (exhaustedBudget) return false;
      highestUsed = previousHighest;
      colours[z] = UNCOLOURED;
    }
    return false;
  };

  const found = assign(1);
  if (found) return { status: 'found', colours, steps };
  return { status: exhaustedBudget ? 'budget' : 'impossible', colours: null, steps };
}

interface ThresholdResult {
  /** Largest n that can be coloured, or null when the search never settled. */
  value: number | null;
  status: 'exact' | 'capped' | 'budget';
  /** The n at which the search stopped. */
  stoppedAt: number;
  steps: number;
}

/**
 * The largest n for which 1…n has an escaping colouring — the Schur number for
 * sum triples, one less than the van der Waerden number for progressions.
 *
 * Bounded twice over, by a cap on n and a budget on search steps, because these
 * quantities grow out of reach fast: W(2,5) = 178 takes minutes of exhaustive
 * search, and the two-colour Pythagorean answer took a SAT solver and produced
 * a 200-terabyte proof.
 */
export function escapeThreshold(
  family: PatternFamily,
  length: number,
  colourCount: number,
  cap: number,
  budget: number,
): ThresholdResult {
  let steps = 0;
  for (let n = 1; n <= cap; n++) {
    const set = buildPatterns(n, family, length);
    const result = solveColouring(set, colourCount, budget - steps);
    steps += result.steps;
    if (result.status === 'impossible') {
      return { value: n - 1, status: 'exact', stoppedAt: n, steps };
    }
    if (result.status === 'budget') {
      return { value: n - 1, status: 'budget', stoppedAt: n, steps };
    }
  }
  return { value: cap, status: 'capped', stoppedAt: cap, steps };
}

/** Colour palette shared by every integer-colouring demo in this lesson. */
export const INTEGER_COLOURS = [
  { name: 'rose', hex: '#f43f5e', chip: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' },
  { name: 'sky', hex: '#38bdf8', chip: 'bg-sky-400', text: 'text-sky-600 dark:text-sky-400' },
  { name: 'amber', hex: '#f59e0b', chip: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  { name: 'emerald', hex: '#10b981', chip: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
] as const;

/**
 * Tailwind classes for a coloured cell. Written out rather than interpolated
 * so the compiler can see every class name it needs to emit.
 */
export const CELL_CLASSES = [
  'bg-rose-500 text-white border-rose-600',
  'bg-sky-400 text-slate-900 border-sky-500',
  'bg-amber-500 text-slate-900 border-amber-600',
  'bg-emerald-500 text-white border-emerald-600',
] as const;
