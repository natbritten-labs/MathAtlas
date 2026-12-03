/** Drawing helpers shared by the Deep Q-Learning demos. */

import { CATCH_SIZE, type CatchState } from '@/lib/rl/catch';
import { INK } from '../shared/canvas';
import { withAlpha } from '../PolicyGradient/helpers';

const BALL = '#e0f2fe';
const BALL_GLOW = '#38bdf8';

export interface FrameStyle {
  /** Draw unlit pixels as faint squares (the chunky big view). */
  grid?: boolean;
  /** Flash the bottom row: 'catch' green or 'miss' rose, with strength 0 … 1. */
  flash?: { kind: 'catch' | 'miss'; strength: number } | null;
  /** Earlier ball positions, oldest first, drawn as a fading trail. */
  trail?: readonly [number, number][];
  paddleColour?: string;
  glow?: boolean;
}

/** Draw a Catch frame as a square of side `size` pixels with its top-left at (x, y). */
export function drawCatchFrame(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, s: CatchState, style: FrameStyle = {}) {
  const c = size / CATCH_SIZE;
  const gap = style.grid ? Math.max(1, c * 0.08) : 0;
  ctx.save();
  ctx.fillStyle = '#070714';
  ctx.fillRect(x, y, size, size);
  if (style.grid) {
    for (let j = 0; j < CATCH_SIZE; j++) {
      for (let i = 0; i < CATCH_SIZE; i++) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
        ctx.fillRect(x + i * c + gap / 2, y + j * c + gap / 2, c - gap, c - gap);
      }
    }
  }
  if (style.flash && style.flash.strength > 0) {
    const col = style.flash.kind === 'catch' ? '#34d399' : '#fb7185';
    ctx.fillStyle = withAlpha(col, 0.35 * style.flash.strength);
    ctx.fillRect(x, y + (CATCH_SIZE - 1) * c, size, c);
  }
  if (style.trail) {
    style.trail.forEach(([tx, ty], k) => {
      const a = ((k + 1) / (style.trail!.length + 1)) * 0.35;
      ctx.fillStyle = withAlpha(BALL_GLOW, a);
      ctx.fillRect(x + tx * c + gap / 2, y + ty * c + gap / 2, c - gap, c - gap);
    });
  }
  // paddle
  const paddleColour = style.paddleColour ?? INK.agent;
  if (style.glow) {
    ctx.shadowColor = paddleColour;
    ctx.shadowBlur = c * 0.6;
  }
  ctx.fillStyle = paddleColour;
  for (let k = -1; k <= 1; k++) ctx.fillRect(x + (s.paddle + k) * c + gap / 2, y + (CATCH_SIZE - 1) * c + gap / 2, c - gap, c - gap);
  // ball
  if (style.glow) {
    ctx.shadowColor = BALL_GLOW;
    ctx.shadowBlur = c * 0.9;
  }
  ctx.fillStyle = BALL;
  ctx.fillRect(x + s.ballX * c + gap / 2, y + s.ballY * c + gap / 2, c - gap, c - gap);
  ctx.restore();
}

export const ACTION_GLYPHS = ['←', '·', '→'] as const;
/** Three horizontal Q-value bars on a symmetric axis, the chosen one highlighted. */
export function drawQBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  q: ArrayLike<number> | null,
  chosen: number,
  { range = 1.2, explored = false }: { range?: number; explored?: boolean } = {}
) {
  const rowH = h / 3;
  const compact = w < 170;
  const labelW = compact ? 50 : 56;
  const valW = compact ? 0 : 46;
  const bx = x + labelW;
  const bw = Math.max(10, w - labelW - valW);
  const zero = bx + bw / 2;
  const X = (v: number) => zero + (Math.max(-range, Math.min(range, v)) / range) * (bw / 2);
  ctx.save();
  ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  for (const v of [-1, 1]) {
    ctx.strokeStyle = INK.grid;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(X(v), y);
    ctx.lineTo(X(v), y + h);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = INK.axis;
  ctx.beginPath();
  ctx.moveTo(zero, y);
  ctx.lineTo(zero, y + h);
  ctx.stroke();
  for (let a = 0; a < 3; a++) {
    const cy = y + rowH * (a + 0.5);
    const isChosen = a === chosen;
    ctx.fillStyle = isChosen ? INK.text : INK.dim;
    ctx.textAlign = 'left';
    ctx.fillText(`Q(s, ${ACTION_GLYPHS[a]})`, x, cy);
    if (q) {
      const v = q[a];
      if (compact) ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      const bh = Math.min(22, rowH * 0.6);
      ctx.fillStyle = isChosen ? INK.agent : v >= 0 ? withAlpha('#34d399', 0.45) : withAlpha('#fb7185', 0.45);
      const x0 = Math.min(zero, X(v));
      ctx.fillRect(x0, cy - bh / 2, Math.max(1, Math.abs(X(v) - zero)), bh);
      if (!compact) {
        ctx.fillStyle = isChosen ? INK.agent : INK.dim;
        ctx.textAlign = 'right';
        ctx.fillText((v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2), x + w, cy);
      }
    }
  }
  ctx.fillStyle = INK.muted;
  ctx.textAlign = 'center';
  ctx.fillText('−1', X(-1), y + h + 10);
  ctx.fillText('0', zero, y + h + 10);
  ctx.fillText('+1', X(1), y + h + 10);
  if (explored) {
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'left';
    ctx.fillText('random action (ε)', bx, y - 10);
  }
  ctx.restore();
}

/** Rolling mean of the last `w` values at each index. */
export function rollingMean(values: readonly number[], w: number): number[] {
  const out: number[] = [];
  let s = 0;
  for (let i = 0; i < values.length; i++) {
    s += values[i];
    if (i >= w) s -= values[i - w];
    out.push(s / Math.min(i + 1, w));
  }
  return out;
}

/** Round a step count up to a tidy axis maximum, with a tick step. */
export function niceAxis(n: number, min = 100): { max: number; step: number } {
  const v = Math.max(min, n);
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const options: [number, number][] = [
    [1, 0.2],
    [2, 0.5],
    [2.5, 0.5],
    [5, 1],
    [10, 2],
  ];
  for (const [m, step] of options) {
    if (v <= m * pow) return { max: m * pow, step: step * pow };
  }
  return { max: 10 * pow, step: 2 * pow };
}
