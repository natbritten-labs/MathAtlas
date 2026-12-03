import { ECON } from '@/components/Economics/shared/palette';
import { GRID, VOTERS, districtTallies } from '@/lib/economics/social-choice/districts';
import { CANDIDATE, rgba } from '../shared/palette';

/**
 * Drawing the voter grid with district lines: each cell holds one voter
 * (amber for party A, cyan for party B), each district is tinted by the
 * party that wins it (or, while painting, by its own identity colour), and
 * thick bright lines run along district borders.
 */

/** Identity tints for districts 1–5 while painting, with solid versions for the brush buttons. */
export const DISTRICT_COLOUR = ['#818cf8', '#f472b6', '#94a3b8', '#a3e635', '#c084fc'];
const DISTRICT_TINT = ['rgba(129, 140, 248, 0.34)', 'rgba(244, 114, 182, 0.30)', 'rgba(148, 163, 184, 0.30)', 'rgba(163, 230, 53, 0.24)', 'rgba(192, 132, 252, 0.32)'];

export interface GridGeometry {
  x0: number;
  y0: number;
  cell: number;
}

export function gridGeometry(width: number, height: number, pad = 12): GridGeometry {
  const cell = Math.floor(Math.min(width - 2 * pad, height - 2 * pad) / GRID);
  return { x0: Math.floor((width - cell * GRID) / 2), y0: Math.floor((height - cell * GRID) / 2), cell };
}

export function drawPlan(ctx: CanvasRenderingContext2D, g: GridGeometry, plan: readonly number[], { labels = true, cursor = -1, byDistrict = false } = {}) {
  const tallies = districtTallies(VOTERS, plan);
  const { x0, y0, cell } = g;
  for (let i = 0; i < GRID * GRID; i++) {
    const x = x0 + (i % GRID) * cell;
    const y = y0 + Math.floor(i / GRID) * cell;
    const t = tallies[plan[i]];
    ctx.fillStyle = byDistrict ? DISTRICT_TINT[plan[i]] : !t ? '#11112a' : t.a > t.b ? rgba(0, 0.22) : t.b > t.a ? rgba(1, 0.22) : 'rgba(148, 163, 184, 0.18)';
    ctx.fillRect(x, y, cell, cell);
    ctx.fillStyle = CANDIDATE[VOTERS[i]];
    ctx.beginPath();
    ctx.arc(x + cell / 2, y + cell / 2, Math.max(2, cell * 0.22), 0, 2 * Math.PI);
    ctx.fill();
  }
  // faint cell grid, then bold district borders
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 0; k <= GRID; k++) {
    ctx.moveTo(x0 + k * cell, y0);
    ctx.lineTo(x0 + k * cell, y0 + GRID * cell);
    ctx.moveTo(x0, y0 + k * cell);
    ctx.lineTo(x0 + GRID * cell, y0 + k * cell);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < GRID * GRID; i++) {
    const cx = i % GRID;
    const cy = Math.floor(i / GRID);
    const x = x0 + cx * cell;
    const y = y0 + cy * cell;
    if (cx < GRID - 1 && plan[i + 1] !== plan[i]) {
      ctx.moveTo(x + cell, y);
      ctx.lineTo(x + cell, y + cell);
    }
    if (cy < GRID - 1 && plan[i + GRID] !== plan[i]) {
      ctx.moveTo(x, y + cell);
      ctx.lineTo(x + cell, y + cell);
    }
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x0, y0, GRID * cell, GRID * cell);
  if (labels && cell >= 18) {
    tallies.forEach((t, d) => {
      const cells = plan.map((v, i) => (v === d ? i : -1)).filter((i) => i >= 0);
      if (!cells.length) return;
      // label at the district cell nearest its centroid
      const mx = cells.reduce((s, i) => s + (i % GRID), 0) / cells.length;
      const my = cells.reduce((s, i) => s + Math.floor(i / GRID), 0) / cells.length;
      const best = cells.reduce((b, i) => (Math.hypot((i % GRID) - mx, Math.floor(i / GRID) - my) < Math.hypot((b % GRID) - mx, Math.floor(b / GRID) - my) ? i : b));
      const x = x0 + (best % GRID) * cell + cell / 2;
      const y = y0 + Math.floor(best / GRID) * cell + cell / 2;
      ctx.fillStyle = 'rgba(10, 10, 26, 0.82)';
      ctx.beginPath();
      ctx.roundRect(x - 22, y - 10, 44, 20, 6);
      ctx.fill();
      ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = t.a > t.b ? CANDIDATE[0] : t.b > t.a ? CANDIDATE[1] : ECON.text;
      ctx.fillText(`${t.a}–${t.b}`, x, y + 0.5);
    });
  }
  if (cursor >= 0) {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(x0 + (cursor % GRID) * cell + 2, y0 + Math.floor(cursor / GRID) * cell + 2, cell - 4, cell - 4);
    ctx.setLineDash([]);
  }
}
