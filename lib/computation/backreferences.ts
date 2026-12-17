/**
 * Where practical regular expressions leave regular languages. Back-references (\1: "the same
 * text the first group matched, again") let a pattern compare two parts of the input, which no
 * finite automaton can do. The best-known example tests primality in unary: the pattern below,
 * usually credited to the Perl programmer Abigail in the late 1990s, matches a string of n ones
 * exactly when n is 0, 1 or composite. Matching with back-references is NP-complete in general
 * (Aho, "Algorithms for finding patterns in strings", Handbook of Theoretical Computer Science,
 * vol. A, 1990).
 */

const PRIME_PATTERN = /^1?$|^(11+?)\1+$/;

/** Run the pattern on 1ⁿ; when it matches through the group, the group's length is a factor. */
export function primeRegexMatch(n: number): { matched: boolean; factor: number | null } {
  if (!Number.isInteger(n) || n < 0 || n > 5000) throw new Error('n must be an integer from 0 to 5000');
  const m = PRIME_PATTERN.exec('1'.repeat(n));
  return { matched: m !== null, factor: m && m[1] ? m[1].length : null };
}

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
