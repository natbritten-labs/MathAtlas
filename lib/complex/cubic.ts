/** Cardano's rule for x³ = px + q, with every intermediate number kept. */
import { add, cx, div, polar, scale, sqrt, arg, abs, TAU, ZERO, type Complex } from './arithmetic';

export interface CubicSteps {
  /** (q/2)² − (p/3)³: under the square root. */
  radicand: number;
  root: Complex;
  /** u³ = q/2 + √radicand and v³ = q/2 − √radicand. */
  u3: Complex;
  v3: Complex;
  /** The three cube roots of u³, each with its partner v = p/(3u), and their sums: the solutions. */
  pairs: { u: Complex; v: Complex; x: Complex }[];
}

export function cardano(p: number, q: number): CubicSteps {
  const radicand = (q / 2) ** 2 - (p / 3) ** 3;
  const root = sqrt(cx(radicand));
  let u3 = add(cx(q / 2), root);
  let v3 = add(cx(q / 2), scale(root, -1));
  // start from the larger one, so that p/(3u) never divides by nearly nothing
  if (abs(v3) > abs(u3)) [u3, v3] = [v3, u3];
  if (abs(u3) === 0) return { radicand, root, u3, v3, pairs: [{ u: ZERO, v: ZERO, x: ZERO }] };
  // when u³ is real, begin with its real cube root, as Cardano did
  const first = u3.im === 0 && u3.re < 0 ? Math.PI : arg(u3) / 3;
  const pairs = [0, 1, 2].map((k) => {
    const u = polar(Math.cbrt(abs(u3)), first + (TAU * k) / 3);
    const v = div(cx(p / 3), u);
    return { u, v, x: add(u, v) };
  });
  return { radicand, root, u3, v3, pairs };
}
