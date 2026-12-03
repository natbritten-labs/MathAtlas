import { EMPTY, GROUP_A, isContent, type City } from '@/lib/economics/emergent-economies/schelling';
import { GROUP } from '../shared/sim';

/**
 * Draw a Schelling city as a square of cells at (x, y) with side `side`.
 * Content agents are solid tiles; discontented agents are hollow outlines,
 * so the restless ones stand out. Recent arrivals glow white and fade, as
 * recorded in `glow` (0…1 per cell).
 */
export function drawCity(
  ctx: CanvasRenderingContext2D,
  city: City,
  x: number,
  y: number,
  side: number,
  thresholds: readonly [number, number],
  glow?: Float32Array
) {
  const { size, cells } = city;
  const cell = side / size;
  const gap = cell > 6 ? 1 : cell > 3 ? 0.5 : 0;
  ctx.fillStyle = '#070816';
  ctx.fillRect(x, y, side, side);
  // batch tiles by style: [solid A, solid B, hollow A, hollow B]
  const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  const empties = new Path2D();
  for (let i = 0; i < cells.length; i++) {
    const cx = x + (i % size) * cell;
    const cy = y + Math.floor(i / size) * cell;
    const g = cells[i];
    if (g === EMPTY) {
      empties.rect(cx + gap, cy + gap, cell - 2 * gap, cell - 2 * gap);
      continue;
    }
    const k = (g === GROUP_A ? 0 : 1) + (isContent(city, i, thresholds) ? 0 : 2);
    if (k < 2) paths[k].rect(cx + gap, cy + gap, cell - 2 * gap, cell - 2 * gap);
    else {
      const inset = gap + Math.max(0.75, cell * 0.12);
      paths[k].rect(cx + inset, cy + inset, cell - 2 * inset, cell - 2 * inset);
    }
  }
  ctx.fillStyle = GROUP.empty;
  ctx.fill(empties);
  ctx.fillStyle = GROUP.a;
  ctx.fill(paths[0]);
  ctx.fillStyle = GROUP.b;
  ctx.fill(paths[1]);
  ctx.lineWidth = Math.max(1, cell * 0.16);
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = GROUP.a;
  ctx.stroke(paths[2]);
  ctx.strokeStyle = GROUP.b;
  ctx.stroke(paths[3]);
  ctx.globalAlpha = 1;
  if (glow) {
    for (let i = 0; i < cells.length; i++) {
      if (glow[i] <= 0.02 || cells[i] === EMPTY) continue;
      ctx.fillStyle = `rgba(255, 255, 255, ${(glow[i] * 0.7).toFixed(3)})`;
      ctx.fillRect(x + (i % size) * cell + gap, y + Math.floor(i / size) * cell + gap, cell - 2 * gap, cell - 2 * gap);
    }
  }
}

/** Fade arrival glows by `dt` seconds and light up new arrivals. */
export function updateGlow(glow: Float32Array, dt: number, arrivals: readonly number[]) {
  const fade = dt * 1.6;
  for (let i = 0; i < glow.length; i++) if (glow[i] > 0) glow[i] = Math.max(0, glow[i] - fade);
  for (const i of arrivals) glow[i] = 1;
}

/** "3 of 8": the threshold as a count of a full neighbourhood, rounded up. */
export function ofEight(t: number): string {
  return `${Math.ceil(t * 8 - 1e-9)} of 8`;
}
