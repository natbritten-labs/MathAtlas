import { drawScreenText } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { STAGES, type BeerGame } from '@/lib/economics/cycles-and-chaos/beer-game';
import { TINY, panel, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { CUSTOMER, STAGE_COLORS, withAlpha } from '../shared/colors';

/**
 * Orders week by week as a ridgeline: customer demand along the bottom and
 * each stage's orders stacked above it, factory at the top, all on one scale
 * so the swell up the chain is plain to see. Ridges may overlap the row
 * above, like a mountain range seen from the side.
 */
export function drawOrderRidges(
  ctx: CanvasRenderingContext2D,
  box: Box,
  game: BeerGame,
  { slots, title = 'Orders placed each week', shown = Infinity, scale }: { slots: number; title?: string; shown?: number; scale?: number }
) {
  const b = panel(ctx, box, title, { padLeft: 74, padBottom: 16 });
  const rows = [
    { label: 'Customers', color: CUSTOMER, values: game.customerHistory },
    ...STAGES.map((label, k) => ({ label, color: STAGE_COLORS[k], values: game.orders[k] })),
  ];
  const n = Math.min(shown, game.week);
  const top = scale ?? Math.max(8, ...rows.map((r) => Math.max(0, ...r.values.slice(0, n))));
  const rowH = b.h / rows.length;
  const lift = rowH * 2.1;
  const px = (i: number) => b.x + ((i + 0.5) / slots) * b.w;
  // top row first, so nearer ridges paint over the ones behind them
  for (let r = rows.length - 1; r >= 0; r--) {
    const { label, color, values } = rows[r];
    const base = b.y + b.h - r * rowH;
    drawScreenText(ctx, label, b.x - 8, base - 2, { color, align: 'right', baseline: 'bottom', font: TINY });
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x, Math.round(base) + 0.5);
    ctx.lineTo(b.x + b.w, Math.round(base) + 0.5);
    ctx.stroke();
    if (n < 1) continue;
    const y = (v: number) => base - (Math.min(v, top * 1.4) / top) * lift;
    ctx.beginPath();
    ctx.moveTo(px(0), base);
    for (let i = 0; i < n; i++) ctx.lineTo(px(i), y(values[i]));
    ctx.lineTo(px(n - 1), base);
    ctx.closePath();
    // an opaque underlay hides the ridges behind
    ctx.fillStyle = 'rgba(12, 12, 30, 0.92)';
    ctx.fill();
    ctx.fillStyle = withAlpha(color, 0.28);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < n; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, px(i), y(values[i]));
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.75;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  drawScreenText(ctx, `week ${n}`, b.x + b.w, b.y + b.h + 3, { color: ECON.muted, align: 'right', font: TINY });
  drawScreenText(ctx, `peak shown: ${Math.round(top)} cases`, b.x, b.y + b.h + 3, { color: ECON.muted, font: TINY });
}
