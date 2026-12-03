import { drawScreenText } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY_FONT } from '../shared/map';

/**
 * A log–log frame for rank–size plots: decades of rank along the bottom,
 * decades of size up the side, with faint gridlines at 1, 2 and 5 of each
 * decade. Returns the mapping from (rank, size) to pixels.
 */
export function logLogFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  { maxRank, minSize, maxSize, sizeLabel = (v: number) => String(v) }: { maxRank: number; minSize: number; maxSize: number; sizeLabel?: (v: number) => string }
) {
  const left = 46;
  const right = width - 12;
  const top = 26;
  const bottom = height - 30;
  const lx0 = 0;
  const lx1 = Math.log10(maxRank);
  const ly0 = Math.log10(minSize);
  const ly1 = Math.log10(maxSize);
  const X = (rank: number) => left + ((Math.log10(rank) - lx0) / (lx1 - lx0)) * (right - left);
  const Y = (size: number) => bottom - ((Math.log10(size) - ly0) / (ly1 - ly0)) * (bottom - top);
  ctx.fillStyle = ECON.background;
  ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = 1;
  for (let d = Math.floor(lx0); d <= Math.ceil(lx1); d++) {
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** d;
      if (v < 1 || v > maxRank) continue;
      ctx.strokeStyle = m === 1 ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.07)';
      ctx.beginPath();
      ctx.moveTo(X(v), top);
      ctx.lineTo(X(v), bottom);
      ctx.stroke();
      if (m === 1 || (lx1 - lx0 < 2.2 && m !== 1)) drawScreenText(ctx, String(v), X(v), bottom + 4, { color: ECON.muted, align: 'center', font: TINY_FONT });
    }
  }
  for (let d = Math.floor(ly0); d <= Math.ceil(ly1); d++) {
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** d;
      if (v < minSize || v > maxSize) continue;
      ctx.strokeStyle = m === 1 ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.07)';
      ctx.beginPath();
      ctx.moveTo(left, Y(v));
      ctx.lineTo(right, Y(v));
      ctx.stroke();
      if (m === 1 || ly1 - ly0 < 2.2) drawScreenText(ctx, sizeLabel(v), left - 4, Y(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
    }
  }
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.stroke();
  drawScreenText(ctx, 'rank (log scale)', right, bottom + 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
  return { X, Y, left, right, top, bottom };
}
