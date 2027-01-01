/**
 * A taut sheet over an obstacle, given by its height over each place of a rectangle: the rope of
 * shadows.ts with one more direction. Of all sheets that stay on or above the land and are held at
 * the rim, it takes the one with least energy, ∫ ½|∇u|² + weight · u.
 */

/** Square cells. Heights are stored row by row. In row j the sheet is free from column span[2j] up to span[2j + 1], and held everywhere else. */
export interface Grid { nx: number; ny: number; h: number; x0: number; y0: number; round: boolean; span: Int32Array }
export type Heights = Float64Array;

/** A grid in the middle of which (0, 0) lies. The depth is rounded to whole cells. A round one is held along the ellipse that fits in it. */
export function gridOver(width: number, depth: number, cells: number, round = false): Grid {
  const h = width / cells;
  const down = Math.round(depth / h);
  const [nx, ny, x0, y0] = [cells + 1, down + 1, -width / 2, (-down * h) / 2];
  const span = new Int32Array(2 * ny);
  for (let j = 1; j < ny - 1; j++) {
    const half = round ? -x0 * Math.sqrt(Math.max(0, 1 - ((y0 + j * h) / y0) ** 2)) : -x0;
    span[2 * j] = Math.max(1, Math.floor((-half - x0) / h + 1e-9) + 1);
    span[2 * j + 1] = Math.min(nx - 1, Math.ceil((half - x0) / h - 1e-9));
  }
  return { nx, ny, h, x0, y0, round, span };
}
export function sampled({ nx, ny, h, x0, y0 }: Grid, f: (x: number, y: number) => number): Heights {
  const out = new Float64Array(nx * ny);
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) out[k] = f(x0 + i * h, y0 + j * h);
  return out;
}
/** The height between the grid's places, by straight lines */
export function heightAt(g: Grid, u: ArrayLike<number>, x: number, y: number): number {
  const a = Math.max(0, Math.min(g.nx - 1.000001, (x - g.x0) / g.h)), b = Math.max(0, Math.min(g.ny - 1.000001, (y - g.y0) / g.h));
  const i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j, k = j * g.nx + i;
  return (u[k] * (1 - s) + u[k + 1] * s) * (1 - t) + (u[k + g.nx] * (1 - s) + u[k + g.nx + 1] * s) * t;
}

/**
 * Projected over-relaxation for keep · u − Δu = push, where u ≥ land: put each place where its
 * neighbours want it and a little further, and then back on the land if it has sunk below.
 * The rim is left alone. Returns the largest correction of the last sweep.
 */
function relax({ nx, ny, h, span }: Grid, u: Heights, land: Heights, keep: number, push: Heights | number, over: number, sweeps: number): number {
  const scale = 1 / (4 + keep * h * h), hh = h * h, flat = typeof push === 'number' ? push * hh : 0;
  let most = 0;
  for (let s = 0; s < sweeps; s++) {
    most = 0;
    for (let j = 1; j < ny - 1; j++) {
      for (let k = j * nx + span[2 * j], end = j * nx + span[2 * j + 1]; k < end; k++) {
        const want = (u[k - 1] + u[k + 1] + u[k - nx] + u[k + nx] + (typeof push === 'number' ? flat : push[k] * hh)) * scale;
        const was = u[k];
        let to = was + over * (want - was);
        if (to < land[k]) to = land[k];
        const by = to > was ? to - was : was - to;
        if (by > most) most = by;
        u[k] = to;
      }
    }
  }
  return most;
}
/** The best over-relaxation when nothing is in the way (Young). An obstacle only makes it quicker. */
function bestOver({ nx, ny, h }: Grid, keep: number): number {
  const slow = (2 * (Math.cos(Math.PI / (nx - 1)) + Math.cos(Math.PI / (ny - 1)))) / (4 + keep * h * h);
  return 2 / (1 + Math.sqrt(1 - slow * slow));
}

/** A few more sweeps towards rest, in place. Returns the largest correction, which goes to 0. */
export const nearer = (g: Grid, u: Heights, land: Heights, weight: number, sweeps: number) => relax(g, u, land, 0, -weight, bestOver(g, 0), sweeps);

/** Sweep until nothing moves by more than `within`, or give up */
export function settle(g: Grid, start: Heights, land: Heights, weight: number, within = 1e-7, most = 20000): Heights {
  const u = start.map((v, k) => (v < land[k] ? land[k] : v));
  for (let n = 0; n < most; n += 10) if (nearer(g, u, land, weight, 10) < within) break;
  return u;
}
/** The sheet at rest. Grids twice and four times as coarse are solved first, and give the next its start. */
export function atRest(g: Grid, land: (x: number, y: number) => number, rim: (x: number, y: number) => number, weight: number, within = 1e-6): Heights {
  const width = (g.nx - 1) * g.h, depth = (g.ny - 1) * g.h;
  let last: { g: Grid; u: Heights } | null = null;
  for (const part of [4, 2, 1]) {
    // A coarse grid only gives a first guess, so it need not end exactly at the rim
    const now = part === 1 ? g : gridOver(width, depth, Math.round((g.nx - 1) / part), g.round);
    const from: { g: Grid; u: Heights } | null = last;
    const start = sampled(now, (x, y) => (from ? heightAt(from.g, from.u, x, y) : rim(x, y)));
    onRim(now, (k, x, y) => { start[k] = rim(x, y); });
    last = { g: now, u: settle(now, start, sampled(now, land), weight, within) };
  }
  return last!.u;
}
/** Every place where the sheet is held: the rim, and outside a round frame whatever lies beyond it */
export function onRim({ nx, ny, h, x0, y0, span }: Grid, visit: (k: number, x: number, y: number) => void): void {
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (i < span[2 * j] || i >= span[2 * j + 1]) visit(j * nx + i, x0 + i * h, y0 + j * h);
}

/** ∫ ½|∇u|² + weight · u */
export function veilEnergy({ nx, ny, h, span }: Grid, u: ArrayLike<number>, weight: number): number {
  let pull = 0, load = 0;
  for (let j = 0, k = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++, k++) {
      if (i) pull += (u[k] - u[k - 1]) ** 2;
      if (j) pull += (u[k] - u[k - nx]) ** 2;
      if (i >= span[2 * j] && i < span[2 * j + 1]) load += u[k];
    }
  }
  return pull / 2 + weight * load * h * h;
}

/** How silk moves: how hard it is pulled taut, how much the air holds it back, and how fast a small ripple dies */
export interface Cloth { taut: number; air: number; ripple: number }

/**
 * One step of a damped sheet, u″ = taut (Δu − weight) − air · u′ + ripple · Δu′, kept above the land.
 * Taken as an implicit step it is itself a least-energy problem of the same kind, so the energy of
 * height and motion together never rises, however long the step. `speed` and `u` are changed in place.
 */
export function stepSheet(g: Grid, u: Heights, speed: Heights, land: Heights, weight: number, cloth: Cloth, dt: number, sweeps: number, room: { was: Heights; push: Heights }): void {
  const { was, push } = room, { nx, ny, h, span } = g;
  was.set(u);
  const stiff = cloth.taut + cloth.ripple / dt;
  const keep = (1 / (dt * dt) + cloth.air / dt) / stiff;
  const [own, pace, load, drag] = [keep, 1 / (dt * stiff), (cloth.taut * weight) / stiff, cloth.ripple / (dt * stiff * h * h)];
  for (let j = 1; j < ny - 1; j++) {
    for (let k = j * nx + span[2 * j], end = j * nx + span[2 * j + 1]; k < end; k++) {
      push[k] = own * was[k] + pace * speed[k] - load - drag * (was[k - 1] + was[k + 1] + was[k - nx] + was[k + nx] - 4 * was[k]);
      const guess = was[k] + dt * speed[k];
      u[k] = guess < land[k] ? land[k] : guess;
    }
  }
  relax(g, u, land, keep, push, bestOver(g, keep), sweeps);
  for (let k = 0; k < u.length; k++) speed[k] = (u[k] - was[k]) / dt;
}

/** The sheet a part of the way from one to another. Between two allowed sheets every one is allowed. */
export function along(a: Heights, b: Heights, t: number, out: Heights): Heights {
  for (let k = 0; k < out.length; k++) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}
/** At least as high as both, without a crease where they cross */
export const joined = (a: number, b: number, soft: number) => 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + soft * soft));
