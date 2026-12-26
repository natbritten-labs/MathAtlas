/** Things that computers show and nobody has settled. */
import { henon } from '@/lib/chaos/stretch';
import { makeRng } from '@/lib/mechanics/numerics';

/** ln(K/2): the growth rate that the chaotic part of the kicked rotor is seen to have for large K (Chirikov 1979). */
export const guessRate = (K: number): number => Math.log(K / 2);
/**
 * Average growth per kick over starts spread evenly over the whole square. If the chaotic part has positive area,
 * this is what the entropy formula of Pesin gives.
 */
export function averageRate(K: number, starts = 200, kicks = 1500, seed = 5): { rate: number; least: number; most: number } {
  const rng = makeRng(seed);
  const TURN = 2 * Math.PI;
  let [sum, least, most] = [0, Infinity, -Infinity];
  for (let s = 0; s < starts; s++) {
    let [x, y, dx, dy, grow] = [TURN * rng.uniform(), TURN * rng.uniform(), 1, 0.618, 0];
    for (let i = 0; i < kicks; i++) {
      dy += K * Math.cos(x) * dx;
      dx += dy;
      y = (y + K * Math.sin(x)) % TURN;
      x = (x + y) % TURN;
      const far = Math.abs(dx) + Math.abs(dy);
      dx /= far;
      dy /= far;
      grow += Math.log(far);
    }
    const rate = grow / kicks;
    sum += rate;
    least = Math.min(least, rate);
    most = Math.max(most, rate);
  }
  return { rate: sum / starts, least, most };
}

export type HenonFate = { kind: 'gone' } | { kind: 'cycle'; length: number } | { kind: 'wild'; rate: number };
/** What Hénon's map with b = 0.3 settles into from (0, 0), as far as `steps` steps can show. */
export function henonFate(a: number, steps = 6000, longest = 200): HenonFate {
  let [x, y] = [0, 0];
  for (let i = 0; i < steps; i++) {
    [x, y] = henon(a, x, y);
    if (!(Math.abs(x) < 50)) return { kind: 'gone' };
  }
  const [x0, y0] = [x, y];
  let [dx, dy, grow] = [1, 0.3, 0];
  for (let n = 1; n <= longest; n++) {
    [dx, dy] = [-2 * a * x * dx + dy, 0.3 * dx];
    const far = Math.hypot(dx, dy);
    grow += Math.log(far);
    dx /= far;
    dy /= far;
    [x, y] = henon(a, x, y);
    // Back to where it was, and pulled in rather than pushed out on the way.
    if (Math.abs(x - x0) + Math.abs(y - y0) < 1e-9 && grow < 0) return { kind: 'cycle', length: n };
  }
  let count = longest;
  for (let i = 0; i < 2000; i++, count++) {
    [dx, dy] = [-2 * a * x * dx + dy, 0.3 * dx];
    const far = Math.hypot(dx, dy);
    grow += Math.log(far);
    dx /= far;
    dy /= far;
    [x, y] = henon(a, x, y);
  }
  return { kind: 'wild', rate: grow / count };
}
