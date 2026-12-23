/** The right-hand side of the residue theorem, found without integrating along the loop. */
import { abs, add, cx, mul, scale, ZERO, type Complex } from './arithmetic';
import { distanceToPath, timesTwoPiI, windingNumber } from './contour';
import type { Formula } from './formula';
import { singularities, type Singularity } from './series';

const CUTTING = new Set(['log', 'sqrt', 'asin', 'acos', 'atan', 'psi']);

/** Whether the formula, with its principal values, has branch cuts in the z-plane. */
export function hasCuts(f: Formula): boolean {
  const moves: boolean[] = [];
  return f.program.steps.some((s) => {
    const m = s.op === 'z' || ('a' in s && moves[s.a]) || ('b' in s && moves[s.b]);
    moves.push(m);
    return m && CUTTING.has(s.op);
  });
}

export interface Entry extends Singularity {
  winding: number;
}
export interface Books {
  /** Every singularity in the window, with the loop's winding number round it. */
  entries: Entry[];
  /** 2πi Σ winding × residue. */
  total: Complex;
  /** The loop runs into a singularity, so the integral has no value. */
  touches: boolean;
}

export const windowFor = (half: number) => ({ left: -half, right: half, bottom: -half, top: half });

export function balance(list: readonly Singularity[], loop: readonly Complex[], closeness = 2e-3): Books {
  let touches = false;
  let sum: Complex = ZERO;
  const entries = list.map((s) => {
    if (s.kind !== 'removable' && distanceToPath(s.z, loop) < closeness) touches = true;
    const winding = windingNumber(loop, s.z) ?? 0;
    sum = add(sum, scale(s.residue, winding));
    return { ...s, winding };
  });
  return { entries, total: timesTwoPiI(sum), touches };
}

/** Singularities of f in a square window, with a memory for the last few formulas asked about. */
const memory = new Map<string, Singularity[]>();
export function singularitiesOf(f: Formula, half: number): Singularity[] {
  const key = `${half}|${f.text}`;
  let list = memory.get(key);
  if (!list) {
    list = singularities(f, windowFor(half));
    if (memory.size > 40) memory.delete(memory.keys().next().value!);
    memory.set(key, list);
  }
  return list;
}

/** ∮ dz/(z − p) along a closed polygon, as a running total: the sums of ln of lengths and of angles turned. */
export function runningLog(loop: readonly Complex[], p: Complex): Complex[] {
  const out: Complex[] = [ZERO];
  for (let k = 0; k < loop.length; k++) {
    const a = cx(loop[k].re - p.re, loop[k].im - p.im);
    const q = loop[(k + 1) % loop.length];
    const b = cx(q.re - p.re, q.im - p.im);
    const ratio = mul(b, cx(a.re, -a.im));
    out.push(add(out[k], cx(Math.log(abs(b) / abs(a)), Math.atan2(ratio.im, ratio.re))));
  }
  return out;
}
