'use client';

import { INK as BASE, Keep, label, line, SMALL } from '@/components/Chaos/shared/kit';
import type { Kind } from '@/lib/diff-equations/plane';

export { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
export { arrow, BOLD, Callout, chart, clamp, disc, fmt, Grip, Keep, Key, label, LabeledSlider, layout, Legend, line, Pair, Panel, paste, picture, PlayButtons, polyline, sci, SMALL, Stage, tens, TextField, trace, useRunning, useSimLoop, type Axes, type Points } from '@/components/Chaos/shared/kit';
export { holdsStill, Row, Sliders, Stats } from '@/components/PartialDifferentialEquations/shared/kit';

/**
 * Shared pieces for the lessons on differential equations.
 *
 * Colour code, the same in every lesson:
 *  - the solution being followed:                   INK.path (cyan)
 *  - what the reader has set, drawn or dragged:     INK.start (amber)
 *  - a second solution, species or method:          INK.other (violet)
 *  - an exact formula:                              INK.exact (white), dashed
 *  - at rest and holding; safe:                     INK.good (green), a filled disc
 *  - at rest but giving way; danger:                INK.warn (rose), a hollow ring, or a cross for a saddle
 *  - the field of directions; things that stand:    INK.field and INK.wall (slate)
 */
export const INK = {
  background: BASE.background,
  grid: BASE.grid,
  axis: BASE.axis,
  text: BASE.text,
  dim: 'rgba(226, 232, 240, 0.72)',
  path: '#22d3ee',
  pathSoft: 'rgba(34, 211, 238, 0.22)',
  start: '#fbbf24',
  startSoft: 'rgba(251, 191, 36, 0.25)',
  other: '#c084fc',
  otherSoft: 'rgba(192, 132, 252, 0.25)',
  exact: '#f8fafc',
  good: '#4ade80',
  goodSoft: 'rgba(74, 222, 128, 0.2)',
  warn: '#fb7185',
  warnSoft: 'rgba(251, 113, 133, 0.22)',
  field: 'rgba(125, 150, 200, 0.6)',
  wall: '#94a3b8',
};

export const HOLDS = (k: Kind): boolean | null => (k === 'sink' || k === 'spiral sink' ? true : k === 'centre' || k === 'degenerate' ? null : false);
/** A point of rest: a filled disc where neighbours come home, a ring where they leave, a cross at a saddle, a ring with a dot at a centre. */
export function restMark(ctx: CanvasRenderingContext2D, x: number, y: number, kind: Kind, r = 6) {
  if (!Number.isFinite(x + y)) return;
  const colour = HOLDS(kind) === true ? INK.good : HOLDS(kind) === false ? INK.warn : INK.exact;
  ctx.save();
  ctx.fillStyle = INK.background;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  if (kind === 'saddle') {
    ctx.fill();
    ctx.beginPath();
    for (const s of [-1, 1]) {
      ctx.moveTo(x - r * 0.8, y - s * r * 0.8);
      ctx.lineTo(x + r * 0.8, y + s * r * 0.8);
    }
  } else {
    if (HOLDS(kind) === true) ctx.fillStyle = colour;
    ctx.fill();
  }
  ctx.stroke();
  if (HOLDS(kind) === null) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}
/** The marks explained, for a legend. */
export function RestKeys({ centre = true }: { centre?: boolean }) {
  const mark = (style: React.CSSProperties, text: string, cross = false) => (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="inline-flex h-3 w-3 items-center justify-center rounded-full text-sm font-bold leading-none" style={style}>
        {cross ? '×' : ''}
      </span>
      <span>{text}</span>
    </span>
  );
  return (
    <>
      {mark({ background: INK.good }, 'draws paths in')}
      {mark({ border: `2px solid ${INK.warn}` }, 'sends them away')}
      {mark({ color: INK.warn }, 'saddle', true)}
      {centre ? mark({ border: '2px solid currentColor' }, 'circled') : null}
    </>
  );
}
/** A horizontal bar with a mark on it, for a value between two ends. */
export function gauge(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, share: number, colour: string, name: string) {
  ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.fillRect(x, y, w, 7);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, share)), 7);
  label(ctx, name, x, y - 9, INK.dim, 'left', SMALL);
}
/** Hatching along a line that stands still: floor, wall or ceiling. */
export function ground(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, up = false) {
  line(ctx, x0, y, x1, y, INK.wall, 1.8);
  for (let x = x0 + 4; x < x1; x += 11) line(ctx, x, y, x - 6, y + (up ? -7 : 7), 'rgba(148, 163, 184, 0.45)', 1);
}
/** A spring between two points. */
export function spring(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, turns = 9, wide = 7, width = 1.8) {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const d = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / d, dy / d];
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  const end = Math.min(10, d * 0.12);
  for (let i = 0; i <= 2 * turns; i++) {
    const s = end + ((d - 2 * end) * (i + 0.5)) / (2 * turns + 1);
    const o = (i % 2 ? 1 : -1) * wide;
    ctx.lineTo(x0 + s * ux - o * uy, y0 + s * uy + o * ux);
  }
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}
/** A damper: a piston in a cup. */
export function dashpot(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, wide = 7) {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const d = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / d, dy / d];
  const at = (s: number, o: number): [number, number] => [x0 + s * ux - o * uy, y0 + s * uy + o * ux];
  const go = (a: [number, number], b: [number, number]) => line(ctx, a[0], a[1], b[0], b[1], colour, 1.8);
  go(at(0, 0), at(d * 0.32, 0));
  go(at(d * 0.32, -wide), at(d * 0.32, wide));
  for (const s of [-1, 1]) go(at(d * 0.32, s * wide), at(d * 0.72, s * wide));
  go(at(d * 0.52, -wide * 0.7), at(d * 0.52, wide * 0.7));
  go(at(d * 0.52, 0), at(d, 0));
}
/** Runs `dt` in even pieces of `h`, carrying what is left over to the next picture. */
export function pieces(rest: { current: number }, dt: number, h: number, step: () => void, most = 400) {
  rest.current = Math.min(rest.current + dt, h * most);
  while (rest.current >= h) {
    rest.current -= h;
    step();
  }
}

/** Puts a dragged point into the demo's share link, one coordinate at a time. */
export function KeepPair({ name, value, x, y, onRestore }: { name: string; value: readonly [number, number]; x: [number, number]; y: [number, number]; onRestore: (value: [number, number]) => void }) {
  const [a, b] = value;
  return (
    <>
      <Keep name={`${name} across`} value={a} min={x[0]} max={x[1]} onRestore={(v) => onRestore([v, b])} />
      <Keep name={`${name} up`} value={b} min={y[0]} max={y[1]} onRestore={(v) => onRestore([a, v])} />
    </>
  );
}
