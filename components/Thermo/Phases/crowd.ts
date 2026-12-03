import { type ClusterLaw, type Walker, clusterEnergy, safeSize, walkUntil } from '@/lib/thermo/nucleation';
import { type Rng, makeRng } from '@/lib/mechanics/numerics';
import { disc, drawCurve, makePlot } from '../shared/canvas';
import { clipped } from '../Boltzmann/shared';

/** A crowd of clusters, each on its own random walk up the barrier, as used in two of the panels. */

export interface Crowd {
  walkers: Walker[];
  rng: Rng;
  now: number;
  /** Clusters that got away, and how much waiting it took in all. */
  hits: number;
  waited: number;
  /** When each walker last got away, for a flash. */
  flash: number[];
}

export function createCrowd(count: number, seed: number): Crowd {
  return { walkers: Array.from({ length: count }, () => ({ n: 1, t: 0, born: 0 })), rng: makeRng(seed), now: 0, hits: 0, waited: 0, flash: new Array<number>(count).fill(-1e9) };
}

/** Let every walker live for a further stretch of time; those that reach a safe size start again from one molecule. */
export function advanceCrowd(crowd: Crowd, law: ClusterLaw, dt: number): void {
  const target = safeSize(law);
  crowd.now += dt;
  crowd.walkers.forEach((w, i) => {
    let guard = 0;
    while (walkUntil(w, law, crowd.rng, target, crowd.now, 4000) && guard++ < 50) {
      crowd.hits++;
      crowd.flash[i] = crowd.now;
      w.n = 1;
    }
    w.t = crowd.now;
  });
  crowd.waited += dt * crowd.walkers.length;
}

/** The energy of a cluster against its size, from one molecule on. */
function landscape(law: ClusterLaw, to: number): [number, number][] {
  return Array.from({ length: 201 }, (_, i): [number, number] => {
    const n = 1 + ((to - 1) * i) / 200;
    return [n, clusterEnergy(n, law)];
  });
}

export function drawCrowd(ctx: CanvasRenderingContext2D, plot: ReturnType<typeof makePlot>, crowd: Crowd, law: ClusterLaw, colour: string, line: string, to: number, recent: number): void {
  drawCurve(ctx, plot, landscape(law, to), line, 2.5);
  clipped(ctx, plot, () => {
    crowd.walkers.forEach((w, i) => {
      // Piled a little above the curve, so that a crowd can be seen.
      disc(ctx, plot.x(w.n + ((i * 0.618) % 1) * 0.6 - 0.3), plot.y(clusterEnergy(w.n, law)) - 5 - (i % 8) * 4, 2.6, colour);
      if (crowd.now - crowd.flash[i] < recent) disc(ctx, plot.left + plot.width - 8, plot.top + 14 + (i % 10) * 7, 4, colour);
    });
  });
}
