import { dirichlet, fatIndicator, sampled, spikes, staircaseFunction, thomae, type Sliceable } from '@/lib/measure-theory/functions';
import { fatPieces } from '@/lib/measure-theory/cantor';
import { listFractions } from '@/lib/measure-theory/lines';
import { readFormula } from '@/lib/functions/formula';
import { box, curve, type Pen } from '../shared/Board';
import { INK, disc } from '../shared/kit';

export type FunctionId = 'typed' | 'dirichlet' | 'thomae' | 'spikes' | 'fat' | 'staircase';
export const FUNCTIONS: { value: FunctionId; label: string }[] = [
  { value: 'typed', label: 'Your formula' },
  { value: 'fat', label: '1 on a fat Cantor set' },
  { value: 'dirichlet', label: '1 at fractions, 0 elsewhere' },
  { value: 'thomae', label: '1/q at p/q' },
  { value: 'spikes', label: 'Endless spikes' },
  { value: 'staircase', label: 'Devil’s staircase' },
];
const FIXED: Record<Exclude<FunctionId, 'typed'>, Sliceable> = { dirichlet, thomae, spikes, fat: fatIndicator(0.5), staircase: staircaseFunction };

export function choose(id: FunctionId, text: string): { f: Sliceable; error: null } | { f: null; error: string } {
  if (id !== 'typed') return { f: FIXED[id], error: null };
  const read = readFormula(text);
  if (read.error !== null) return { f: null, error: read.error };
  const f = sampled(read.f);
  return f ? { f, error: null } : { f: null, error: 'Somewhere between 0 and 1 this formula has no value, or runs off to infinity.' };
}
/** Bottom and top of a picture of the function. */
export function reach(id: FunctionId, f: Sliceable): [number, number] {
  if (id === 'spikes') return [0, 17];
  const [lo, hi] = [Math.min(0, f.low), Math.max(0, f.high)];
  const pad = (hi - lo || 1) * 0.08;
  return [lo < 0 ? lo - pad : 0, hi + pad];
}

const FRACTIONS = listFractions(400);
export function paintFunction(pen: Pen, id: FunctionId, f: Sliceable) {
  const { ctx, x, y } = pen;
  if (id === 'dirichlet' || id === 'thomae') {
    curve(pen, [[0, 0], [1, 0]], INK.set, { width: 2.5 });
    for (const [p, q] of FRACTIONS) disc(ctx, x(p / q), y(id === 'thomae' ? 1 / q : 1), id === 'thomae' ? 2 : 1.6, INK.set);
  } else if (id === 'fat') {
    curve(pen, [[0, 0], [1, 0]], INK.setSoft, { width: 1.5 });
    for (const [a, b] of fatPieces(0.5, 8)) {
      ctx.fillStyle = INK.set;
      ctx.fillRect(x(a), y(1) - 1.5, Math.max(1, x(b) - x(a)), 3);
    }
  } else if (id === 'spikes') {
    for (let k = 1; k <= 9; k++) box(pen, 2 ** -k, 0, 2 ** -k + 4 ** -k, Math.min(2 ** k, 40), INK.setSoft, INK.set, 1.5);
    curve(pen, [[0, 0], [1, 0]], INK.set, { width: 1.5 });
  } else curve(pen, Array.from({ length: 901 }, (_, i): [number, number] => [i / 900, f.at(i / 900)]), INK.set, { width: 2.5 });
}
