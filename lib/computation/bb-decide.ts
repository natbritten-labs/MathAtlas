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
