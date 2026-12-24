/**
 * The chance that an n × n game with independent payoffs, none of them tied, has no equilibrium in pure
 * strategies (Goldberg, Goldman and Newman, 1968). Equilibria never share a row or a column, so any k cells in different rows and
 * columns are all equilibria with chance n^(−2k), and the rest is inclusion and exclusion.
 */
export function noPureChance(n: number): number {
  let sum = 0;
  let term = 1;
  for (let k = 0; k <= n; k++) {
    sum += term;
    term *= -((n - k) ** 2) / ((k + 1) * n * n);
  }
  return sum;
}
