import { makeView, type PlotBox, type PlotView } from '@/components/Calculus/shared/plot';

/**
 * Several plots stacked in one canvas, sharing the x-axis: f on top, f′
 * beneath, and so on. Each panel gets its own view in panel-local pixels;
 * `inPanel` translates and clips the context so ordinary plot helpers work.
 */

export interface Panel {
  top: number;
  height: number;
  view: PlotView;
}

/** Split `height` into panels with the given relative weights and a gap between them. */
export function stackPanels(boxes: PlotBox[], weights: number[], width: number, height: number, gap = 8): Panel[] {
  const total = weights.reduce((s, w) => s + w, 0);
  const usable = height - gap * (boxes.length - 1);
  let top = 0;
  return boxes.map((box, i) => {
    const h = Math.round((usable * weights[i]) / total);
    const panel = { top, height: h, view: makeView(box, width, h) };
    top += h + gap;
    return panel;
  });
}

/** Run `draw` with the context translated and clipped to the panel. */
export function inPanel(ctx: CanvasRenderingContext2D, panel: Panel, draw: () => void) {
  ctx.save();
  ctx.translate(0, panel.top);
  ctx.beginPath();
  ctx.rect(0, 0, panel.view.width, panel.height);
  ctx.clip();
  draw();
  ctx.restore();
}

/** Which panel a canvas y coordinate falls in (or -1 in a gap). */
export function panelAt(panels: Panel[], py: number): number {
  return panels.findIndex((p) => py >= p.top && py <= p.top + p.height);
}

/** Fill the gaps between panels with a slightly lighter strip so the stack reads as separate plots. */
export function drawGaps(ctx: CanvasRenderingContext2D, panels: Panel[], width: number, color = '#05050f') {
  ctx.fillStyle = color;
  for (let i = 0; i + 1 < panels.length; i++) {
    const y = panels[i].top + panels[i].height;
    ctx.fillRect(0, y, width, panels[i + 1].top - y);
  }
}

/** A y-box for a panel that always includes 0, padded a little. */
export function withZero([lo, hi]: [number, number]): [number, number] {
  const a = Math.min(lo, 0);
  const b = Math.max(hi, 0);
  const pad = (b - a) * 0.05 || 1;
  return [a - (lo > 0 ? pad : 0), b + (hi < 0 ? pad : 0)];
}
