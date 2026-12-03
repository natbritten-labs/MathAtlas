'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, DEG, toDegrees, vec } from '@/lib/geometry/core';
import { cosDeg, formatDegrees, formatPiMultiple, fullTurns, quadrant, referenceAngle, sinDeg, unwrapAngle } from '@/lib/geometry/trig';
import { type Board, useBoard } from '../shared/board';
import { INK, label, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { dashedLine, piTickLabel } from './draw';

/**
 * A point going round the unit circle: its x-coordinate is cos θ and its
 * y-coordinate is sin θ. Beside the circle, the graph of sin θ is traced at
 * the height of the point; below it, the graph of cos θ runs downwards under
 * the point's x-coordinate. Angles keep counting past a full turn and below 0.
 */

/** Half the side of the square around the circle, in units. */
const BOX = 1.3;
/** Degrees per second when playing. */
const SPEED = 45;
/** Widest stretch of θ the graphs show at once, radians. */
const WINDOW = 4 * Math.PI;
const START = 120;

type Direction = 'anticlockwise' | 'clockwise';
const DIRECTIONS: { value: Direction; label: string }[] = [
  { value: 'anticlockwise', label: 'Anticlockwise' },
  { value: 'clockwise', label: 'Clockwise' },
];

const onCircle = (degrees: number): Vec => vec(cosDeg(degrees), sinDeg(degrees));

/** Where things go on a canvas of w × h CSS pixels. */
function layout(w: number, h: number) {
  const s = Math.max(10, Math.min(w / 6, h / 4.5));
  const box = 2 * BOX * s;
  return {
    view: { xMin: -BOX, xMax: -BOX + w / s, yMin: BOX - h / s, yMax: BOX },
    // The sine graph, beside the circle (screen pixels).
    sx0: box + 30,
    sx1: w - 14,
    // The cosine graph, under the circle, running down the page.
    cy0: box + 34,
    cy1: h - 12,
  };
}

/** The stretch of θ (radians) the graphs show: all of the trail if it fits, else a window that follows θ. */
function graphWindow(theta: number, lo: number, hi: number): [number, number] {
  const a = Math.min(lo, 0);
  const b = Math.max(hi, 2 * Math.PI);
  if (b - a <= WINDOW) return [a, b];
  const start = Math.min(Math.max(theta - 0.75 * WINDOW, a), b - WINDOW);
  return [start, start + WINDOW];
}

function quadrantText(degrees: number): string {
  const q = quadrant(degrees);
  if (q === null) {
    const r = Math.round(((degrees % 360) + 360) % 360) % 360;
    return {
      0: 'P is on the positive x-axis: cos θ = 1 and sin θ = 0.',
      90: 'P is at the top, on the positive y-axis: cos θ = 0 and sin θ = 1.',
      180: 'P is on the negative x-axis: cos θ = −1 and sin θ = 0.',
      270: 'P is at the bottom, on the negative y-axis: cos θ = 0 and sin θ = −1.',
    }[r] ?? '';
  }
  const signs = { 1: ['positive', 'positive'], 2: ['negative', 'positive'], 3: ['negative', 'negative'], 4: ['positive', 'negative'] }[q];
  const roman = ['I', 'II', 'III', 'IV'][q - 1];
  return `Quadrant ${roman}: cos θ is ${signs[0]} and sin θ is ${signs[1]}. The reference angle (to the x-axis) is ${formatDegrees(referenceAngle(degrees), 1)}.`;
}

export function RoundTheCircle() {
  const [degrees, setDegrees] = useState(START);
  const [trail, setTrail] = useState<[number, number]>([0, START]);
  const [running, setRunning] = useState(false);
  const [direction, setDirection] = useState<Direction>('anticlockwise');
  const [snap, setSnap] = useState(false);
  const [triangle, setTriangle] = useState(false);
  const [size, setSize] = useState({ w: 640, h: 460 });

  const degRef = useRef(degrees);
  degRef.current = degrees;
  const snapRef = useRef(snap);
  snapRef.current = snap;

  const geometry = layout(size.w, size.h);

  const go = (next: number) => {
    degRef.current = next;
    setDegrees(next);
    setTrail(([lo, hi]) => [Math.min(lo, next), Math.max(hi, next)]);
  };

  const { ref, points, setPoints, bind } = useBoard({
    view: geometry.view,
    initial: { P: onCircle(START) },
    constrain: (_id, p) => {
      if (Math.hypot(p.x, p.y) < 1e-6) return onCircle(degRef.current);
      let next = toDegrees(unwrapAngle(degRef.current * DEG, Math.atan2(p.y, p.x)));
      if (snapRef.current) next = Math.round(next / 15) * 15;
      go(next);
      return onCircle(next);
    },
    deps: [size.w, size.h, triangle, trail[0], trail[1]],
    draw: (b, { P }) => drawFigure(b, P, degRef.current, trail, triangle, layout(b.width, b.height)),
  });

  // The figure's layout depends on the canvas size, so watch it.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize((old) => (old.w === r.width && old.h === r.height ? old : { w: r.width, h: r.height }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  const moveTo = (next: number) => {
    go(next);
    setPoints({ P: onCircle(next) });
  };

  const sign = direction === 'anticlockwise' ? 1 : -1;
  const step = () => {
    const d = degRef.current;
    moveTo(sign > 0 ? Math.floor(d / 15 + 1e-9) * 15 + 15 : Math.ceil(d / 15 - 1e-9) * 15 - 15);
  };
  // With snapping on, Play jumps 15° at a time at the same average speed.
  const pending = useRef(0);
  useAnimationLoop((dt) => {
    if (!snapRef.current) {
      moveTo(degRef.current + sign * SPEED * dt);
      return;
    }
    pending.current += dt;
    if (pending.current >= 15 / SPEED) {
      pending.current = 0;
      step();
    }
  }, running);
  const reset = () => {
    setRunning(false);
    setTrail([0, START]);
    moveTo(START);
  };

  const { P } = points;
  const radians = degrees * DEG;
  const pi = formatPiMultiple(radians);
  const turns = fullTurns(degrees);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[440px] w-full touch-none sm:h-[480px]"
          aria-label={`A unit circle with the point P at ${formatDegrees(degrees, 0)}: cos θ = ${fixed(P.x, 2)}, sin θ = ${fixed(P.y, 2)}. Beside it the graph of sin θ, below it the graph of cos θ. Drag P round the circle, or focus the picture and use the arrow keys.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={step} onReset={reset} />
          <OptionGroup options={DIRECTIONS} value={direction} onValueChange={setDirection} aria-label="Direction" />
          <ToggleButton
            pressed={snap}
            onPressedChange={(on) => {
              setSnap(on);
              if (on) moveTo(Math.round(degRef.current / 15) * 15);
            }}
          >
            Snap to 15°
          </ToggleButton>
          <ToggleButton pressed={triangle} onPressedChange={setTriangle}>
            Right triangle
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat label="θ in degrees" value={formatDegrees(degrees, 1)} tone="violet" />
          <DemoStat label={pi ? `θ in radians = ${pi}` : 'θ in radians'} value={fixed(radians, 3)} tone="violet" />
          <DemoStat label="cos θ, the x of P" value={fixed(P.x, 3)} tone="cyan" />
          <DemoStat label="sin θ, the y of P" value={fixed(P.y, 3)} tone="rose" />
          <DemoStat label="full turns" value={turns === 0 ? '0' : `${turns < 0 ? '−' : ''}${Math.abs(turns)}`} />
        </div>
        <DemoCallout>
          {quadrantText(degrees)}
          {triangle && P.y !== 0 && P.x !== 0
            ? ' In the triangle, the hypotenuse is the radius, 1, so sin θ = opposite ÷ 1 and cos θ = adjacent ÷ 1.'
            : ''}
        </DemoCallout>
        <Legend>
          <Key colour={INK.cosine}>cos θ, the horizontal coordinate</Key>
          <Key colour={INK.sine}>sin θ, the vertical coordinate</Key>
          <Key colour={INK.angle}>θ, from the positive x-axis (a spiral once it passes a full turn)</Key>
          <Key colour={INK.handle}>P, drag it</Key>
        </Legend>
        <DemoNote>
          Drag the blue point P round the circle, or press Play. The circle has radius 1, so P is (cos θ, sin θ). The sine
          graph is drawn level with P and the cosine graph straight below it; the dashed lines join P to the current
          values. Angles are measured anticlockwise from the positive x-axis; going clockwise past 0 makes them negative,
          and they keep counting past 360°. Readouts are measured from the drawing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function drawFigure(b: Board, P: Vec, degrees: number, trail: [number, number], triangle: boolean, g: ReturnType<typeof layout>) {
  const { ctx } = b;
  const theta = degrees * DEG;
  const O = vec(0, 0);
  const Q = vec(P.x, 0);

  // The circle and its axes.
  b.segment(vec(-BOX, 0), vec(BOX, 0), { colour: INK.axis, width: 1 });
  b.segment(vec(0, -BOX), vec(0, BOX), { colour: INK.axis, width: 1 });
  b.circle(O, 1, { colour: INK.measured, width: 1.5 });
  b.text(vec(1, 0), '1', { colour: INK.muted, dx: 4, dy: 12 });

  // θ as an arc, which becomes a spiral once it passes a full turn, so the winding shows.
  const steps = Math.max(2, Math.ceil(Math.abs(theta) / (Math.PI / 90)));
  const spiral: Vec[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = (theta * k) / steps;
    const r = 0.2 + 0.045 * Math.min(Math.abs(t) / (2 * Math.PI), 10);
    spiral.push(vec(r * Math.cos(t), r * Math.sin(t)));
  }
  b.path(spiral, { colour: INK.angle, width: 2 });
  const tip = spiral[spiral.length - 1];
  if (Math.abs(theta) > 0.05) {
    const back = spiral[Math.max(0, spiral.length - 4)];
    b.arrow(back, tip, INK.angle, 1.5);
  }
  const mid = theta / 2;
  const labelR = 0.42 + 0.045 * Math.min(Math.abs(theta) / (2 * Math.PI), 10);
  if (Math.abs(theta) > 0.2) b.text(vec(labelR * Math.cos(Math.abs(theta) > 2 * Math.PI ? theta : mid), labelR * Math.sin(Math.abs(theta) > 2 * Math.PI ? theta : mid)), 'θ', { colour: INK.angle, align: 'center', dy: 4 });

  // The radius, the cosine and the sine.
  if (triangle) {
    b.polygon([O, Q, P], { fill: 'rgba(148, 163, 184, 0.1)', colour: 'none' });
    if (Math.abs(P.x) > 0.04 && Math.abs(P.y) > 0.04) b.angle(Q, O, P, { colour: INK.measured, radiusPx: 12 });
  }
  b.segment(O, P, { colour: INK.measured, width: triangle ? 2.5 : 1.25 });
  b.segment(O, Q, { colour: INK.cosine, width: 3.5 });
  b.segment(Q, P, { colour: INK.sine, width: 3.5 });
  const right = P.x >= 0;
  b.text(vec(P.x / 2, 0), triangle ? 'adjacent = cos θ' : 'cos θ', { colour: INK.cosine, align: 'center', dy: P.y >= 0 ? 15 : -8 });
  b.text(vec(P.x, P.y / 2), triangle ? 'opposite = sin θ' : 'sin θ', { colour: INK.sine, align: right ? 'left' : 'right', dx: right ? 6 : -6, dy: 4 });
  if (triangle) b.text(vec(P.x / 2, P.y / 2), 'hyp = 1', { colour: INK.measured, align: right ? 'right' : 'left', dx: right ? -6 : 6, dy: P.y >= 0 ? -6 : 14 });

  // The graphs.
  const [lo, hi] = graphWindow(theta, trail[0] * DEG, trail[1] * DEG);
  const span = Math.max(1e-9, hi - lo);
  const sx = (t: number) => g.sx0 + ((t - lo) / span) * (g.sx1 - g.sx0);
  const cy = (t: number) => g.cy0 + ((t - lo) / span) * (g.cy1 - g.cy0);
  const yOf = (v: number) => b.toScreen(vec(0, v))[1];
  const xOf = (v: number) => b.toScreen(vec(v, 0))[0];
  const [px, py] = b.toScreen(P);
  /** Ticks every quarter, half or whole turn, whichever gives at most `most` of them. */
  const tickStep = (most: number) => [Math.PI / 2, Math.PI, 2 * Math.PI].find((st) => span / st <= most) ?? 2 * Math.PI;

  ctx.save();
  // Sine graph frame: the lines at −1, 0 and 1, and ticks every quarter or half turn.
  if (g.sx1 - g.sx0 > 40) {
    ctx.strokeStyle = INK.grid;
    ctx.lineWidth = 1;
    for (const v of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(g.sx0, yOf(v));
      ctx.lineTo(g.sx1, yOf(v));
      ctx.stroke();
    }
    ctx.strokeStyle = INK.axis;
    ctx.beginPath();
    ctx.moveTo(g.sx0, yOf(0));
    ctx.lineTo(g.sx1, yOf(0));
    ctx.moveTo(g.sx0, yOf(-1.1));
    ctx.lineTo(g.sx0, yOf(1.1));
    ctx.stroke();
    label(ctx, '1', g.sx0 - 6, yOf(1), INK.muted, 'right');
    label(ctx, '−1', g.sx0 - 6, yOf(-1), INK.muted, 'right');
    label(ctx, 'sin θ', g.sx0 + 4, yOf(1) - 12, INK.sine);
    const st = tickStep((g.sx1 - g.sx0) / 48);
    for (let t = Math.ceil(lo / st - 1e-9) * st; t <= hi + 1e-9; t += st) {
      const x = sx(t);
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(x, yOf(1));
      ctx.lineTo(x, yOf(-1));
      ctx.stroke();
      const [deg, rad] = piTickLabel(t);
      label(ctx, deg, x, yOf(-1) + 12, INK.dim, 'center');
      if (yOf(-1) + 26 < g.cy0 - 4) label(ctx, rad, x, yOf(-1) + 25, INK.muted, 'center');
    }
    // The trail: sin over every angle P has passed through.
    const pts: Vec[] = [];
    const a = Math.max(lo, trail[0] * DEG);
    const z = Math.min(hi, trail[1] * DEG);
    const n = Math.max(2, Math.ceil(((z - a) / span) * 400));
    for (let k = 0; k <= n && z >= a; k++) {
      const t = a + ((z - a) * k) / n;
      pts.push(vec(sx(t), yOf(Math.sin(t))));
    }
    strokeScreen(ctx, pts, INK.sine, 2.5);
  }

  // Cosine graph: θ runs down the page, cos θ across, under the circle.
  if (g.cy1 - g.cy0 > 40) {
    ctx.strokeStyle = INK.grid;
    ctx.lineWidth = 1;
    for (const v of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(xOf(v), g.cy0);
      ctx.lineTo(xOf(v), g.cy1);
      ctx.stroke();
    }
    ctx.strokeStyle = INK.axis;
    ctx.beginPath();
    ctx.moveTo(xOf(0), g.cy0);
    ctx.lineTo(xOf(0), g.cy1);
    ctx.moveTo(xOf(-1.1), g.cy0);
    ctx.lineTo(xOf(1.1), g.cy0);
    ctx.stroke();
    label(ctx, '−1', xOf(-1), g.cy0 - 9, INK.muted, 'center');
    label(ctx, '1', xOf(1), g.cy0 - 9, INK.muted, 'center');
    label(ctx, 'cos θ', xOf(1) + 6, g.cy0 + 10, INK.cosine);
    const st = tickStep((g.cy1 - g.cy0) / 30);
    for (let t = Math.ceil(lo / st - 1e-9) * st; t <= hi + 1e-9; t += st) {
      const y = cy(t);
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(xOf(-1), y);
      ctx.lineTo(xOf(1), y);
      ctx.stroke();
      const [deg, rad] = piTickLabel(t);
      if (y > g.cy0 + 20) label(ctx, rad === deg || rad === '0' ? deg : `${deg} = ${rad}`, xOf(1) + 8, y, INK.dim, 'left');
    }
    const pts: Vec[] = [];
    const a = Math.max(lo, trail[0] * DEG);
    const z = Math.min(hi, trail[1] * DEG);
    const n = Math.max(2, Math.ceil(((z - a) / span) * 400));
    for (let k = 0; k <= n && z >= a; k++) {
      const t = a + ((z - a) * k) / n;
      pts.push(vec(xOf(Math.cos(t)), cy(t)));
    }
    strokeScreen(ctx, pts, INK.cosine, 2.5);
  }
  ctx.restore();

  // Join P to the current values.
  if (g.sx1 - g.sx0 > 40) {
    dashedLine(ctx, px, py, sx(theta), py, INK.sine);
    dot(ctx, sx(theta), py, INK.sine);
  }
  if (g.cy1 - g.cy0 > 40) {
    dashedLine(ctx, px, py, px, cy(theta), INK.cosine);
    dot(ctx, px, cy(theta), INK.cosine);
  }

  b.point(O, INK.text, 2.5);
  b.handle(P, 'P');
}

function strokeScreen(ctx: CanvasRenderingContext2D, pts: Vec[], colour: string, width: number) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}
