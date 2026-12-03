'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, toDegrees, vec } from '@/lib/geometry/core';
import { formatDegrees, formatPiMultiple, unwrapAngle } from '@/lib/geometry/trig';
import { evaluateSinusoid, sinusoidFeatures } from '@/lib/geometry/waves';
import { type Board, useBoard } from '../shared/board';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * A point goes round a circle; its height, carried across by a dashed line,
 * draws a graph against time: the sine curve. Turning faster squeezes the
 * wave, a bigger circle makes it taller. The reader can turn the point by
 * hand or scrub along the graph.
 *
 * The state is the angle θ turned through (radians, unwrapped, any number of
 * turns). Time is t = θ / (2πf), so changing the speed keeps the point where
 * it is and squeezes or stretches the wave already drawn.
 */

/** Half the side of the square around the largest circle, in units. */
const BOX = 1.35;
const R_MAX = 1.2;
/** Seconds of time the graph shows at once. */
const WINDOW = 8;
const START_TURNS = 1.25;

/** Where things go on a w × h canvas, in world units (the circle's centre is the origin). */
function layout(w: number, h: number) {
  const s = Math.max(10, Math.min(w / 6.2, h / 3.2));
  const xMin = -BOX - 0.12;
  // Centre the figure (from the time labels below to the top of the circle) vertically.
  const yMax = Math.max(BOX + 0.2, -0.05 + h / s / 2);
  const xMax = xMin + w / s;
  return {
    view: { xMin, xMax, yMin: yMax - h / s, yMax },
    gx0: BOX + 0.55,
    gx1: Math.max(BOX + 1.2, xMax - 0.2),
  };
}

type Layout = ReturnType<typeof layout>;

/** The stretch of time [lo, lo + WINDOW] shown: from 0 while it fits, then following t. */
function windowStart(t: number): number {
  return t < 0 ? t - 0.2 * WINDOW : Math.max(0, t - 0.8 * WINDOW);
}

export function UnrollingTheCircle() {
  const [theta, setTheta] = useState(START_TURNS * 2 * Math.PI);
  const [trail, setTrail] = useState<[number, number]>([0, START_TURNS * 2 * Math.PI]);
  const [running, setRunning] = useState(false);
  const [freq, setFreq] = useState(0.25);
  const [radius, setRadius] = useState(1);
  const [showCos, setShowCos] = useState(false);
  const [size, setSize] = useState({ w: 720, h: 380 });

  const thetaRef = useRef(theta);
  thetaRef.current = theta;
  const omega = 2 * Math.PI * freq;
  const t = theta / omega;
  const g = layout(size.w, size.h);

  // While the reader scrubs along the graph, the window holds still.
  const frozen = useRef<number | null>(null);
  const lo = frozen.current ?? windowStart(t);
  const loRef = useRef(lo);
  loRef.current = lo;

  const go = (next: number) => {
    thetaRef.current = next;
    setTheta(next);
    setTrail(([a, b]) => [Math.min(a, next), Math.max(b, next)]);
  };

  const sine = { A: radius, B: omega, C: 0, D: 0 };
  const cosine = { A: radius, B: omega, C: -Math.PI / 2 / omega, D: 0 };
  const gxOf = (time: number, lay: Layout, start: number) => lay.gx0 + ((time - start) / WINDOW) * (lay.gx1 - lay.gx0);
  const pointAt = (th: number): Vec => vec(radius * Math.cos(th), radius * Math.sin(th));
  const scrubAt = (th: number): Vec => vec(gxOf(th / omega, g, loRef.current), evaluateSinusoid(sine, th / omega));

  const { ref, setPoints, active, bind } = useBoard<'P' | 'S'>({
    view: g.view,
    initial: { P: pointAt(theta), S: scrubAt(theta) },
    constrain: (id, p) => {
      if (id === 'P') {
        if (Math.hypot(p.x, p.y) < 1e-6) return pointAt(thetaRef.current);
        const next = unwrapAngle(thetaRef.current, Math.atan2(p.y, p.x));
        go(next);
        return pointAt(next);
      }
      if (frozen.current === null) frozen.current = loRef.current;
      const start = frozen.current;
      const u = Math.max(0, Math.min(1, (p.x - g.gx0) / (g.gx1 - g.gx0)));
      const time = start + u * WINDOW;
      go(time * omega);
      return vec(gxOf(time, g, start), evaluateSinusoid(sine, time));
    },
    onDragEnd: () => {
      frozen.current = null;
    },
    deps: [size.w, size.h, radius, freq, showCos, trail[0], trail[1], theta],
    draw: (b) => drawFigure(b, layout(b.width, b.height), thetaRef.current, trail, radius, freq, showCos, loRef.current),
  });

  // Keep both handles where θ says, whatever moved it.
  useEffect(() => {
    setPoints({ P: pointAt(theta), S: scrubAt(theta) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theta, radius, freq, size.w, size.h, active]);

  // The layout depends on the canvas size, so watch it.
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

  useAnimationLoop((dt) => go(thetaRef.current + omega * dt), running);

  const step = () => {
    const eighth = Math.PI / 4;
    go(Math.floor(thetaRef.current / eighth + 1e-9) * eighth + eighth);
  };
  const reset = () => {
    setRunning(false);
    setTrail([0, 0]);
    go(0);
  };

  const features = sinusoidFeatures(sine);
  const height = evaluateSinusoid(sine, t);
  const across = evaluateSinusoid(cosine, t);
  const pi = formatPiMultiple(theta);
  const turns = theta / (2 * Math.PI);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[230px] w-full touch-none sm:h-[380px]"
          aria-label={`A point P going round a circle of radius ${fixed(radius, 1)}, at angle ${formatDegrees(toDegrees(theta), 0)}, height ${fixed(height, 2)}. Beside it, the graph of its height against time, a sine curve, with a dot S at time ${fixed(t, 2)} seconds. Drag P round the circle or drag S along the graph; or focus the picture, use the arrow keys, and press Space to switch between P and S.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={step} onReset={reset} />
          <ToggleButton pressed={showCos} onPressedChange={setShowCos} tone="cyan">
            Show the cosine too
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Speed of turning (frequency)"
            value={freq}
            min={0.1}
            max={1}
            step={0.05}
            displayValue={`${fixed(freq, 2)} turns per second`}
            onValueChange={setFreq}
          />
          <LabeledSlider
            label="Radius of the circle (amplitude)"
            value={radius}
            min={0.3}
            max={R_MAX}
            step={0.05}
            displayValue={`${fixed(radius, 2)} units`}
            onValueChange={setRadius}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat label={`angle θ (${fixed(turns, 2)} turns)`} value={formatDegrees(toDegrees(theta), 1)} tone="violet" />
          <DemoStat label={pi ? `θ in radians = ${pi}` : 'θ in radians'} value={fixed(theta, 2)} tone="violet" />
          <DemoStat label="height of P, r sin θ" value={`${fixed(height, 2)} units`} tone="rose" />
          <DemoStat label="time t" value={`${fixed(t, 2)} s`} />
          <DemoStat label={`period 1 ÷ frequency`} value={`${fixed(features.period ?? Number.NaN, 2)} s`} tone="emerald" />
        </div>
        <DemoCallout>
          One turn takes {fixed(features.period ?? Number.NaN, 2)} s, so the wave repeats every {fixed(features.period ?? Number.NaN, 2)} s: that is its{' '}
          <strong>period</strong>, and {fixed(freq, 2)} turns per second is its <strong>frequency</strong>. Its highest and lowest
          points are ±{fixed(radius, 2)} units, the radius: that is its <strong>amplitude</strong>.
          {showCos
            ? ` The cosine, the horizontal position of P (now ${fixed(across, 2)} units), is the same wave a quarter of a period earlier: its peaks come ${fixed((features.period ?? 0) / 4, 2)} s before the sine’s.`
            : ''}
        </DemoCallout>
        <Legend>
          <Key colour={INK.sine}>height of P, sin</Key>
          {showCos && <Key colour={INK.cosine}>horizontal position of P, cos</Key>}
          <Key colour={INK.angle}>θ, the angle turned</Key>
          <Key colour={INK.handle}>P and S, drag them</Key>
        </Legend>
        <DemoNote>
          Drag P round the circle (forwards or backwards), drag S along the graph, or press Play. The dashed line carries
          the height of P straight across to the graph, which uses the same scale as the circle. Time runs along the graph
          in seconds; the bright part is where P has been, the faint part is still to come. Change the speed and the wave
          already drawn squeezes or stretches, because the same turns now take less or more time. Readouts are measured
          from the drawing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function drawFigure(
  b: Board,
  g: Layout,
  theta: number,
  trail: [number, number],
  radius: number,
  freq: number,
  showCos: boolean,
  lo: number,
) {
  const omega = 2 * Math.PI * freq;
  const t = theta / omega;
  const sine = { A: radius, B: omega, C: 0, D: 0 };
  const cosine = { A: radius, B: omega, C: -Math.PI / 2 / omega, D: 0 };
  const gx = (time: number) => g.gx0 + ((time - lo) / WINDOW) * (g.gx1 - g.gx0);
  const O = vec(0, 0);
  const P = vec(radius * Math.cos(theta), radius * Math.sin(theta));
  const Q = vec(P.x, 0);
  const bottom = -BOX - 0.02;

  // The circle and its axes.
  b.segment(vec(-BOX, 0), vec(BOX, 0), { colour: INK.axis, width: 1 });
  b.segment(vec(0, -BOX), vec(0, BOX), { colour: INK.axis, width: 1 });
  b.circle(O, radius, { colour: INK.measured, width: 1.5 });

  // θ as an arc from the positive x-axis (only the part beyond whole turns, so it stays readable).
  const turns = Math.floor(theta / (2 * Math.PI));
  const rest = theta - turns * 2 * Math.PI;
  const r0 = Math.min(0.22, radius * 0.4);
  if (rest > 0.02) b.arc(O, r0, 0, rest, { colour: INK.angle, width: 2 });
  if (rest > 0.35) b.text(vec(1.9 * r0 * Math.cos(rest / 2), 1.9 * r0 * Math.sin(rest / 2)), 'θ', { colour: INK.angle, align: 'center', dy: 4 });

  b.segment(O, P, { colour: INK.measured, width: 1.25 });
  if (showCos) b.segment(O, Q, { colour: INK.cosine, width: 3.5 });
  b.segment(Q, P, { colour: INK.sine, width: 3.5 });

  // The graph: a frame at ±r and 0, with ticks every second (or two).
  const top = radius;
  b.segment(vec(g.gx0, 0), vec(g.gx1, 0), { colour: INK.axis, width: 1 });
  b.segment(vec(g.gx0, -BOX + 0.05), vec(g.gx0, BOX - 0.05), { colour: INK.axis, width: 1 });
  for (const v of [-top, top]) b.segment(vec(g.gx0, v), vec(g.gx1, v), { colour: INK.grid, width: 1 });
  b.text(vec(g.gx0, top), fixed(top, 2), { colour: INK.muted, align: 'right', dx: -5, dy: 4 });
  b.text(vec(g.gx0, -top), `−${fixed(top, 2)}`, { colour: INK.muted, align: 'right', dx: -5, dy: 4 });
  const pxPerSecond = ((g.gx1 - g.gx0) / WINDOW) * b.scale;
  const tick = pxPerSecond < 26 ? 2 : 1;
  for (let k = Math.ceil(lo / tick) * tick; k <= lo + WINDOW + 1e-9; k += tick) {
    const x = gx(k);
    b.segment(vec(x, -top), vec(x, top), { colour: INK.grid, width: 1 });
    b.text(vec(x, bottom), `${k < 0 ? '−' : ''}${Math.abs(k)} s`, { colour: INK.dim, align: 'center', dy: 12 });
  }
  b.text(vec(g.gx1, top), 'time →', { colour: INK.muted, align: 'right', dy: -8 });

  // The whole wave over the window, faint, and the part P has been through, bright.
  const curve = (wave: typeof sine, a: number, z: number) => {
    const n = Math.max(2, Math.ceil(((z - a) / WINDOW) * 500));
    const pts: Vec[] = [];
    for (let k = 0; k <= n; k++) {
      const time = a + ((z - a) * k) / n;
      pts.push(vec(gx(time), evaluateSinusoid(wave, time)));
    }
    return pts;
  };
  const a = Math.max(lo, trail[0] / omega);
  const z = Math.min(lo + WINDOW, trail[1] / omega);
  if (showCos) {
    b.path(curve(cosine, lo, lo + WINDOW), { colour: 'rgba(56, 189, 248, 0.25)', width: 1.25 });
    if (z > a) b.path(curve(cosine, a, z), { colour: INK.cosine, width: 2.25 });
  }
  b.path(curve(sine, lo, lo + WINDOW), { colour: 'rgba(251, 113, 133, 0.28)', width: 1.25 });
  if (z > a) b.path(curve(sine, a, z), { colour: INK.sine, width: 2.75 });

  // The period, marked under the first full wave in view.
  const T = 1 / freq;
  const p0 = Math.ceil(lo / T - 1e-9) * T;
  if (p0 + T <= lo + WINDOW + 1e-9 && (g.gx1 - g.gx0) * (T / WINDOW) * b.scale > 34) {
    const y = -top - 0.12;
    b.arrow(vec(gx(p0 + T / 2), y), vec(gx(p0), y), INK.result, 1.25);
    b.arrow(vec(gx(p0 + T / 2), y), vec(gx(p0 + T), y), INK.result, 1.25);
    b.text(vec(gx(p0 + T / 2), y), 'period', { colour: INK.result, align: 'center', dy: -5 });
  }

  // Carry the height across, and the current values.
  const S = vec(gx(t), evaluateSinusoid(sine, t));
  b.segment(P, S, { colour: INK.sine, width: 1.25, dash: [5, 4] });
  if (showCos) {
    const Cq = vec(gx(t), evaluateSinusoid(cosine, t));
    b.point(Cq, INK.cosine, 4.5);
  }
  b.point(O, INK.text, 2.5);
  b.handle(S, 'S');
  b.handle(P, 'P');
}
