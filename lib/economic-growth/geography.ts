import { AJR_COLONIES, AJR_WORLD, REVERSAL } from './data/ajr';
import { iv, ols } from './regression';

/**
 * Jared Diamond's continental axes (Guns, Germs, and Steel, 1997): crops and
 * animals domesticated in one place spread easily to places at the same
 * latitude, which share day lengths, seasons and climate, and slowly across
 * latitudes. Here an innovation spreads across a grid of cells: crossing from
 * one cell to a neighbour takes longer the bigger the change in latitude,
 * and the time for it to reach each cell is a shortest path (Dijkstra).
 */

export interface Continent {
  width: number;
  height: number;
  /** land[row][col]; row 0 is the northern edge. */
  land: boolean[][];
  /** Latitude of each row, degrees (positive north). */
  latitude: number[];
}

/**
 * A rectangle of land of the given width and height (in cells) centred on
 * `centreLat`, spanning `degreesPerCell` per row.
 */
export function rectangleContinent(width: number, height: number, centreLat: number, degreesPerCell: number): Continent {
  const land = Array.from({ length: height }, () => new Array(width).fill(true));
  const latitude = Array.from({ length: height }, (_, r) => centreLat + ((height - 1) / 2 - r) * degreesPerCell);
  return { width, height, land, latitude };
}

/**
 * Time to cross from one cell to a neighbour: 1 plus a penalty that grows
 * with the change in latitude, scaled by `sensitivity` (0 means latitude
 * does not matter). Diagonal moves are not allowed.
 */
function crossingTime(dLat: number, sensitivity: number): number {
  return 1 + sensitivity * Math.abs(dLat);
}

/** Arrival time at every land cell from a start cell; Infinity where unreachable. */
export function spreadTimes(c: Continent, start: [number, number], sensitivity: number): number[][] {
  const T = Array.from({ length: c.height }, () => new Array(c.width).fill(Infinity));
  const [r0, c0] = start;
  if (!c.land[r0]?.[c0]) return T;
  T[r0][c0] = 0;
  // simple binary heap keyed on time
  const heap: [number, number, number][] = [[0, r0, c0]];
  const push = (item: [number, number, number]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  while (heap.length) {
    const [t, r, col] = pop();
    if (t > T[r][col]) continue;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr;
      const nc = col + dc;
      if (nr < 0 || nc < 0 || nr >= c.height || nc >= c.width || !c.land[nr][nc]) continue;
      const nt = t + crossingTime(c.latitude[nr] - c.latitude[r], sensitivity);
      if (nt < T[nr][nc]) {
        T[nr][nc] = nt;
        push([nt, nr, nc]);
      }
    }
  }
  return T;
}

/** Time until the given fraction of land cells has adopted. */
export function timeToCover(times: number[][], fraction: number): number {
  const all = times.flat().filter((t) => Number.isFinite(t)).sort((a, b) => a - b);
  if (all.length === 0) return Infinity;
  return all[Math.min(all.length - 1, Math.max(0, Math.ceil(fraction * all.length) - 1))];
}


/**
 * The horse race between geography and institutions (Sachs 2003; Rodrik,
 * Subramanian and Trebbi 2004) on the 64 former colonies of Acemoglu,
 * Johnson and Robinson: log GDP per capita in 1995 on absolute latitude, the
 * malaria index and expropriation risk, with institutions optionally
 * instrumented by settler mortality.
 */
export type RaceVar = 'lat' | 'malaria' | 'risk';

interface RaceTerm {
  name: RaceVar;
  coef: number;
  se: number;
}

export interface RaceResult {
  n: number;
  r2: number | null;
  terms: RaceTerm[];
  instrumented: boolean;
}

export function horseRace(vars: readonly RaceVar[], instrument: boolean): RaceResult | null {
  if (vars.length === 0) return null;
  const sample = AJR_COLONIES.filter((c) => vars.every((v) => c[v] != null));
  const col = (v: RaceVar) => sample.map((c) => c[v] as number);
  const y = sample.map((c) => c.logGdp);
  if (instrument && vars.includes('risk')) {
    const controls = vars.filter((v) => v !== 'risk').map(col);
    const fit = iv(y, col('risk'), sample.map((c) => c.logMort), controls);
    if (!fit) return null;
    const others = vars.filter((v) => v !== 'risk');
    return {
      n: sample.length,
      r2: null,
      instrumented: true,
      terms: [{ name: 'risk', coef: fit.coef[1], se: fit.se[1] }, ...others.map((name, i) => ({ name, coef: fit.coef[2 + i], se: fit.se[2 + i] }))],
    };
  }
  const fit = ols(y, vars.map(col));
  if (!fit) return null;
  return { n: sample.length, r2: fit.r2, instrumented: false, terms: vars.map((name, i) => ({ name, coef: fit.coef[1 + i], se: fit.se[1 + i] })) };
}

/** Log GDP per capita 1995 on absolute latitude for every country in the AJR world file. */
export function latitudeFit(): { slope: number; intercept: number; r2: number; n: number } | null {
  const fit = ols(AJR_WORLD.map((r) => r[2]), [AJR_WORLD.map((r) => r[1])]);
  return fit ? { intercept: fit.coef[0], slope: fit.coef[1], r2: fit.r2, n: fit.n } : null;
}

/** The reversal-of-fortune regression for one measure of prosperity in 1500. */
export function reversalFit(measure: 'urban' | 'density'): { slope: number; se: number; intercept: number; r2: number; n: number; points: { code: string; x: number; y: number }[] } | null {
  const points = REVERSAL.flatMap((r) => {
    const x = measure === 'urban' ? r[1] : r[2];
    return x == null ? [] : [{ code: r[0], x, y: r[3] }];
  });
  const fit = ols(points.map((p) => p.y), [points.map((p) => p.x)]);
  return fit ? { intercept: fit.coef[0], slope: fit.coef[1], se: fit.se[1], r2: fit.r2, n: fit.n, points } : null;
}
