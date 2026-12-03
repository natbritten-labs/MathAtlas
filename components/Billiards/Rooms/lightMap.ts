import { type Table, type Vec, firstHit, reflect } from '@/lib/billiards/table';
import { heat } from '../shared/canvas';

/**
 * A light map: fire rays from a candle, follow each through its reflections,
 * and add up how much ray length crosses each cell of a grid. Bright cells
 * see a lot of light; cells no ray ever crosses stay black.
 */

export interface LightGrid {
  nx: number;
  ny: number;
  box: { xMin: number; xMax: number; yMin: number; yMax: number };
  data: Float32Array;
  rays: number;
}

export function makeGrid(box: LightGrid['box'], nx: number): LightGrid {
  const ny = Math.max(1, Math.round((nx * (box.yMax - box.yMin)) / (box.xMax - box.xMin)));
  return { nx, ny, box, data: new Float32Array(nx * ny), rays: 0 };
}

/** Add the segment a → b to the grid, sampled at half-cell steps. */
function deposit(grid: LightGrid, a: Vec, b: Vec, weight: number) {
  const { nx, ny, box, data } = grid;
  const cw = (box.xMax - box.xMin) / nx;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(1, Math.ceil(len / (cw * 0.5)));
  const w = (weight * len) / steps;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const x = a.x + t * (b.x - a.x);
    const y = a.y + t * (b.y - a.y);
    const gx = Math.floor(((x - box.xMin) / (box.xMax - box.xMin)) * nx);
    const gy = Math.floor(((box.yMax - y) / (box.yMax - box.yMin)) * ny);
    if (gx >= 0 && gx < nx && gy >= 0 && gy < ny) data[gy * nx + gx] += w;
  }
}

/**
 * Fire `count` rays at evenly spread random angles, each followed for up to
 * `bounces` reflections. A ray that lands within `cornerTol` of one of the
 * `corners` stops there: reflection off a corner is undefined.
 */
export function shine(
  grid: LightGrid,
  table: Table,
  candle: Vec,
  count: number,
  bounces: number,
  rand: () => number,
  corners: Vec[] = [],
  cornerTol = 1e-6
) {
  for (let r = 0; r < count; r++) {
    const th = rand() * 2 * Math.PI;
    let p = candle;
    let d = { x: Math.cos(th), y: Math.sin(th) };
    let weight = 1;
    for (let k = 0; k <= bounces; k++) {
      const h = firstHit(table, p, d);
      if (!h) break;
      deposit(grid, p, h.point, weight);
      if (corners.some((c) => Math.hypot(c.x - h.point.x, c.y - h.point.y) < cornerTol)) break;
      p = h.point;
      const nd = reflect(d, h.normal);
      const l = Math.hypot(nd.x, nd.y);
      d = { x: nd.x / l, y: nd.y / l };
      weight *= 0.985;
    }
  }
  grid.rays += count;
}

/** Paint the grid onto a canvas region with a logarithmic tone curve. */
export function paintGrid(
  ctx: CanvasRenderingContext2D,
  grid: LightGrid,
  x0: number,
  y0: number,
  w: number,
  h: number,
  inside: (p: Vec) => boolean
) {
  const { nx, ny, data, box } = grid;
  let max = 0;
  for (let i = 0; i < data.length; i++) if (data[i] > max) max = data[i];
  const img = ctx.createImageData(nx, ny);
  const norm = Math.log1p(max * 4);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      const p = { x: box.xMin + ((i + 0.5) / nx) * (box.xMax - box.xMin), y: box.yMax - ((j + 0.5) / ny) * (box.yMax - box.yMin) };
      const o = 4 * k;
      if (!inside(p)) {
        img.data[o + 3] = 0;
        continue;
      }
      const v = data[k];
      if (v === 0) {
        // never reached: a deep, slightly purple black so darkness reads as a colour
        img.data[o] = 24;
        img.data[o + 1] = 12;
        img.data[o + 2] = 40;
        img.data[o + 3] = 255;
        continue;
      }
      const [r, g, b] = heat(0.12 + (0.88 * Math.log1p(v * 4)) / norm);
      img.data[o] = r;
      img.data[o + 1] = g;
      img.data[o + 2] = b;
      img.data[o + 3] = 255;
    }
  const off = document.createElement('canvas');
  off.width = nx;
  off.height = ny;
  off.getContext('2d')!.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(off, x0, y0, w, h);
}
