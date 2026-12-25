import type { Pt } from './graph';

/** Round coins inside the unit disc, moved about by the maps that take circles to circles. */
export interface Coin {
  x: number;
  y: number;
  r: number;
}

/**
 * Coins from `coins()` brought into the unit disc and balanced round its middle. When one of the outer
 * coins was only put there to fill a face, everything is turned inside out through it, so that this coin
 * becomes the outside of the disc; it is given radius 0.
 */
export function intoDisc({ at, r, extra, outer }: { at: readonly Pt[]; r: readonly number[]; extra: number; outer: readonly number[] }): Coin[] {
  const shell = outer.find((v) => v >= at.length - extra) ?? -1;
  let list: Coin[];
  if (shell >= 0) {
    const [[ex, ey], R] = [at[shell], r[shell]];
    // Inversion in the filler coin.
    list = at.map(([x, y], v) => {
      const [dx, dy] = [x - ex, y - ey];
      const d = dx * dx + dy * dy - r[v] * r[v];
      return v === shell ? { x: 0, y: 0, r: 0 } : { x: (R * dx) / d, y: (R * dy) / d, r: (R * r[v]) / d };
    });
  } else {
    // Three equal coins that touch, and the circle round them.
    const [cx, cy] = [0, 1].map((k) => outer.reduce((s, v) => s + at[v][k] / 3, 0));
    const R = 1 + 2 / Math.sqrt(3);
    list = at.map(([x, y], v) => ({ x: (x - cx) / R, y: (y - cy) / R, r: r[v] / R }));
  }
  for (let k = 0; k < 40; k++) {
    let [mx, my, m] = [0, 0, 0];
    list.forEach((c, v) => {
      if (v === shell) return;
      mx += c.x;
      my += c.y;
      m++;
    });
    if (Math.hypot(mx, my) / m < 1e-3) break;
    list = slide(list, [(0.8 * mx) / m, (0.8 * my) / m], [0, 0]);
  }
  return list;
}

/** Moves the disc onto itself so that one point goes to another; coins stay round and go on touching. */
export function slide(list: readonly Coin[], from: Pt, to: Pt): Coin[] {
  // z → (αz + β) / (β̄z + ᾱ), first bringing `from` to the middle and then the middle to `to`.
  const [p, q, s, t] = [from[0], from[1], to[0], to[1]];
  const a: Pt = [1 - (s * p + t * q), -(t * p - s * q)];
  const b: Pt = [s - p, t - q];
  const size = a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2;
  return list.map((c) => {
    const up = [a[0] * c.x - a[1] * c.y + b[0], a[0] * c.y + a[1] * c.x + b[1]];
    const down = [b[0] * c.x + b[1] * c.y + a[0], b[0] * c.y - b[1] * c.x - a[1]];
    const D = down[0] ** 2 + down[1] ** 2 - (b[0] ** 2 + b[1] ** 2) * c.r ** 2;
    // The centre of the image, not the image of the centre: subtract α·β·r².
    const ab = [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
    return {
      x: (up[0] * down[0] + up[1] * down[1] - ab[0] * c.r ** 2) / D,
      y: (up[1] * down[0] - up[0] * down[1] - ab[1] * c.r ** 2) / D,
      r: (c.r * size) / D,
    };
  });
}
