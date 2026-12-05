import { TINY_FONT } from '../shared/chart';

/**
 * Top padding that leaves room for a wrapping legend drawn at y = 6 plus
 * the axis title beneath it, so narrow screens get extra rows instead of
 * overlapping text. Mirrors the wrapping in legend() from shared/chart.
 */
export function legendSpace(ctx: CanvasRenderingContext2D, labels: readonly string[], x: number, maxX: number): number {
  ctx.font = TINY_FONT;
  let cx = x;
  let rows = 1;
  for (const label of labels) {
    const w = ctx.measureText(label).width + 18;
    if (cx + w > maxX && cx > x) {
      cx = x;
      rows++;
    }
    cx += w;
  }
  return 6 + 13 * rows + 22;
}
