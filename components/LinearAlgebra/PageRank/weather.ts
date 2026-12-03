'use client';

import { INK, label } from '@/components/LinearAlgebra/shared/canvas';
import { fmt, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { linkArrow, selfLoop, type Pt } from './draw';

/**
 * The three-state weather chain of the first demo: the states, their colours, the presets, and the
 * state diagram with each state drawn as a tank holding its probability.
 */

export const STATES = ['Sunny', 'Cloudy', 'Rainy'] as const;
/** Sunny amber, cloudy pale slate, rainy sky blue. */
export const STATE_INK = ['#fbbf24', '#cbd5e1', '#38bdf8'] as const;

/** Column j is tomorrow’s weather after a day of type j. */
export const WEATHER_PRESETS: { id: string; label: string; m: Matrix }[] = [
  {
    id: 'changeable',
    label: 'Changeable',
    m: [
      [0.7, 0.3, 0.2],
      [0.2, 0.4, 0.4],
      [0.1, 0.3, 0.4],
    ],
  },
  {
    id: 'spells',
    label: 'Long spells',
    m: [
      [0.9, 0.1, 0.05],
      [0.08, 0.8, 0.15],
      [0.02, 0.1, 0.8],
    ],
  },
  {
    id: 'rotation',
    label: 'Strict rotation',
    m: [
      [0, 0, 1],
      [1, 0, 0],
      [0, 1, 0],
    ],
  },
  {
    id: 'rain',
    label: 'Rain for ever',
    m: [
      [0.6, 0.3, 0],
      [0.3, 0.4, 0],
      [0.1, 0.3, 1],
    ],
  },
];

/** Where the three tanks sit, as fractions of the canvas. */
function layout(width: number, height: number) {
  const tw = Math.max(52, Math.min(84, width * 0.16));
  const th = Math.min(78, height * 0.2);
  const centres: Pt[] = [
    { x: width / 2, y: height * 0.27 },
    { x: Math.max(tw / 2 + 40, width * 0.2), y: height * 0.72 },
    { x: Math.min(width - tw / 2 - 40, width * 0.8), y: height * 0.72 },
  ];
  return { tw, th, centres };
}

/** Directions of each state’s loop back to itself: up, left, right. */
const LOOP_ANGLE = [-Math.PI / 2, Math.PI, 0];

export interface Flow {
  /** How far through the day’s pour (0 to 1); null for no droplets. */
  t: number | null;
  /** Yesterday’s distribution, for the size of each droplet. */
  from: Vec;
}

/**
 * The state diagram. Arrows from j to i are labelled M[i][j] and drawn thicker for larger
 * probabilities; each tank is filled to its probability. With a flow, droplets travel along the arrows,
 * each sized by the probability it carries, p[j]·M[i][j]. `walker` puts a dot on a tank, or between
 * two tanks (from, to, fraction).
 */
export function drawDiagram(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  m: Matrix,
  levels: Vec,
  flow: Flow | null,
  walker: { from: number; to: number; t: number } | null,
  highlightColumn: number | null,
) {
  const { tw, th, centres } = layout(width, height);
  const rim = Math.hypot(tw, th) / 2 + 2;
  const curves: (ReturnType<typeof linkArrow> | null)[][] = [[], [], []];
  // Arrows between tanks.
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 3; i++) {
      if (i === j) continue;
      const p = m[i][j];
      const lit = highlightColumn === null || highlightColumn === j;
      if (p <= 1e-9) {
        curves[j][i] = null;
        continue;
      }
      const alpha = lit ? 0.85 : 0.25;
      const colour = hexAlpha(STATE_INK[j], alpha);
      const curve = linkArrow(ctx, centres[j], centres[i], rim * 0.82, rim * 0.82, colour, 1 + 5 * p, 0.2, 9);
      curves[j][i] = curve;
      label(ctx, fmt(p, 2), curve.mid.x, curve.mid.y, lit ? STATE_INK[j] : INK.muted, 'center');
    }
  }
  // Loops back to the same state.
  for (let j = 0; j < 3; j++) {
    const p = m[j][j];
    if (p <= 1e-9) continue;
    const lit = highlightColumn === null || highlightColumn === j;
    const c = centres[j];
    const out = selfLoop(ctx, { x: c.x, y: c.y }, j === 0 ? th / 2 : tw / 2, LOOP_ANGLE[j], hexAlpha(STATE_INK[j], lit ? 0.85 : 0.25), 1 + 4 * p, 20);
    const dx = j === 0 ? 0 : j === 1 ? -4 : 4;
    const dy = j === 0 ? -8 : 0;
    label(ctx, fmt(p, 2), out.x + dx, out.y + dy, lit ? STATE_INK[j] : INK.muted, j === 1 ? 'right' : j === 2 ? 'left' : 'center');
  }
  // Droplets: the probability on its way.
  if (flow && flow.t !== null) {
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 3; i++) {
        const curve = curves[j][i];
        if (i === j || !curve) continue;
        const amount = flow.from[j] * m[i][j];
        if (amount < 0.002) continue;
        const q = curve.at(flow.t);
        ctx.save();
        ctx.fillStyle = STATE_INK[i];
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 2 + 9 * Math.sqrt(amount), 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  // Tanks.
  for (let i = 0; i < 3; i++) {
    const c = centres[i];
    const x = c.x - tw / 2;
    const y = c.y - th / 2;
    const level = Math.max(0, Math.min(1, levels[i] ?? 0));
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    roundRect(ctx, x, y, tw, th, 8);
    ctx.fill();
    ctx.save();
    roundRect(ctx, x, y, tw, th, 8);
    ctx.clip();
    ctx.fillStyle = hexAlpha(STATE_INK[i], 0.7);
    ctx.fillRect(x, y + th * (1 - level), tw, th * level);
    // A lighter surface line.
    if (level > 0.003) {
      ctx.fillStyle = hexAlpha(STATE_INK[i], 1);
      ctx.fillRect(x, y + th * (1 - level), tw, 2);
    }
    ctx.restore();
    ctx.strokeStyle = highlightColumn === i ? INK.accent : hexAlpha(STATE_INK[i], 0.9);
    ctx.lineWidth = highlightColumn === i ? 3 : 1.5;
    roundRect(ctx, x, y, tw, th, 8);
    ctx.stroke();
    ctx.restore();
    label(ctx, fmt(level, 3), c.x, c.y, INK.text, 'center', 'bold 13px ui-monospace, SFMono-Regular, Menlo, monospace');
    label(ctx, STATES[i], c.x, y + th + 12, STATE_INK[i], 'center');
  }
  // The walker.
  if (walker) {
    let p: Pt;
    if (walker.from === walker.to || walker.t >= 1) p = centres[walker.to];
    else {
      const curve = curves[walker.from][walker.to];
      p = curve ? curve.at(walker.t) : centres[walker.to];
    }
    ctx.save();
    ctx.shadowColor = INK.text;
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y + (walker.from === walker.to || walker.t >= 1 ? -th / 2 - 2 : 0), 7, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** '#rrggbb' with an alpha, as rgba(). */
export function hexAlpha(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}
