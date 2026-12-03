'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { EQUAL_PENDULUM, FLIP_STEP, PENDULUM_STEP, flipForbidden, flipTime, pendulumStepper } from '@/lib/mechanics/chaos';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, line, useRedraw, useStepBudget } from '../Oscillations/shared';
import { type Box, DEG, DRAG_PX, strokeBox, yInv } from './shared';

/**
 * How long until either arm flips over, for a grid of starting angles released
 * from rest. Coarse blocks first, then refined to single cells, in slices.
 */

const P = EQUAL_PENDULUM;
const N = 224;
const PASSES = [16, 8, 4, 2, 1];
const LIMIT = 40;
const FASTEST = 0.4;

interface View {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
const WHOLE: View = { x0: -Math.PI, x1: Math.PI, y0: -Math.PI, y1: Math.PI };

const STOPS: [number, number, number][] = [
  [255, 247, 205],
  [251, 191, 36],
  [251, 113, 60],
  [219, 39, 119],
  [109, 40, 217],
  [37, 60, 160],
];
const FORBIDDEN: [number, number, number] = [30, 41, 59];
const PATIENT: [number, number, number] = [5, 8, 22];

/** Bright for an early flip, dark for a late one, on a logarithmic scale. */
function colour(t: number): [number, number, number] {
  const u = Math.max(0, Math.min(1, Math.log(t / FASTEST) / Math.log(LIMIT / FASTEST))) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(u));
  const f = u - i;
  return [0, 1, 2].map((k) => STOPS[i][k] + f * (STOPS[i + 1][k] - STOPS[i][k])) as [number, number, number];
}

interface Grid {
  times: Float32Array;
  done: Uint8Array;
  pass: number;
  index: number;
  tile: HTMLCanvasElement;
  image: ImageData;
}

const SIZE_OPTIONS = [
  { value: 0, label: 'Whole map' },
  { value: 1, label: 'Edge of the lens' },
  { value: 2, label: 'Deep in the tangle' },
];
const VIEWS: View[] = [
  WHOLE,
  { x0: 40 * DEG, x1: 100 * DEG, y0: 60 * DEG, y1: 120 * DEG },
  { x0: 70 * DEG, x1: 82 * DEG, y0: 105 * DEG, y1: 117 * DEG },
];

const seconds = (t: number) => (Number.isFinite(t) ? `${fixed(t, 2)} s` : `over ${LIMIT} s`);

export function FlipPanel() {
  const [view, setView] = useState<View>(WHOLE);
  const [pick, setPick] = useState<[number, number]>([72 * DEG, 114 * DEG]);
  const [times, setTimes] = useState<{ here: number; near: number[]; never: boolean } | null>(null);
  const [working, setWorking] = useState(true);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const grid = useRef<Grid | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const box = useRef<Box | null>(null);
  const live = useRef({ y: [72 * DEG, 114 * DEG, 0, 0], n: 0, hold: 0, flipped: 0 });
  const stepper = useRef(pendulumStepper(P));
  const budget = useStepBudget(PENDULUM_STEP);

  useEffect(() => {
    const [a, b] = pick;
    const e = 0.1 * DEG;
    const near = [
      [a + e, b],
      [a - e, b],
      [a, b + e],
      [a, b - e],
    ].map(([u, v]) => flipTime(P, u, v, LIMIT));
    setTimes({ here: flipTime(P, a, b, LIMIT), near, never: flipForbidden(P, a, b) });
    live.current = { y: [a, b, 0, 0], n: 0, hold: 0, flipped: 0 };
  }, [pick]);

  const restart = (v: View) => {
    setView(v);
    grid.current = null;
    setWorking(true);
    redraw();
  };

  const fresh = (): Grid | null => {
    const tile = document.createElement('canvas');
    tile.width = N;
    tile.height = N;
    const ctx = tile.getContext('2d');
    if (!ctx) return null;
    return { times: new Float32Array(N * N), done: new Uint8Array(N * N), pass: 0, index: 0, tile, image: ctx.createImageData(N, N) };
  };

  useChunkedLoop(
    (ms) => {
      const g = (grid.current ??= fresh());
      if (!g) return false;
      const until = performance.now() + ms;
      while (g.pass < PASSES.length && performance.now() < until) {
        const size = PASSES[g.pass];
        const across = N / size;
        const i = (g.index % across) * size;
        const j = Math.floor(g.index / across) * size;
        const cell = j * N + i;
        if (!g.done[cell]) {
          g.done[cell] = 1;
          const a = view.x0 + ((view.x1 - view.x0) * (i + 0.5)) / N;
          const b = view.y1 - ((view.y1 - view.y0) * (j + 0.5)) / N;
          const t = flipTime(P, a, b, LIMIT);
          const c = flipForbidden(P, a, b) ? FORBIDDEN : t === Infinity ? PATIENT : colour(t);
          for (let v = j; v < j + size; v++) {
            for (let u = i; u < i + size; u++) {
              const k = 4 * (v * N + u);
              if (g.done[v * N + u] && (u !== i || v !== j)) continue;
              g.image.data[k] = c[0];
              g.image.data[k + 1] = c[1];
              g.image.data[k + 2] = c[2];
              g.image.data[k + 3] = 255;
            }
          }
        }
        if (++g.index >= across * across) {
          g.index = 0;
          g.pass++;
        }
      }
      g.tile.getContext('2d')?.putImageData(g.image, 0, 0);
      redraw();
      return g.pass < PASSES.length;
    },
    working,
    { budgetMs: 10, onDone: () => setWorking(false) },
  );

  useAnimationLoop((dt) => {
    const l = live.current;
    if (l.hold > 0) {
      l.hold -= dt;
      if (l.hold <= 0) live.current = { y: [pick[0], pick[1], 0, 0], n: 0, hold: 0, flipped: 0 };
    } else {
      const steps = budget(dt);
      for (let i = 0; i < steps && !l.hold; i++) {
        stepper.current(l.y, PENDULUM_STEP);
        l.n++;
        if (Math.abs(l.y[0]) > Math.PI || Math.abs(l.y[1]) > Math.PI) {
          l.flipped = Math.abs(l.y[0]) > Math.PI ? 1 : 2;
          l.hold = 1.6;
        }
      }
    }
    redraw();
  }, running);

  const plotFor = (width: number, height: number) =>
    makePlot(width, height, [view.x0, view.x1], [view.y0, view.y1], { left: 58, right: 16, top: 12, bottom: 38 });

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      const fmt = (v: number) => sig(v / DEG, 4);
      drawAxes(ctx, plot, niceTicks(view.x0 / DEG, view.x1 / DEG, 5).map((v) => v * DEG), niceTicks(view.y0 / DEG, view.y1 / DEG, 5).map((v) => v * DEG), {
        xLabel: 'upper arm starts at θ_1 (degrees)',
        yLabel: 'lower arm starts at θ_2 (degrees)',
        fmtX: fmt,
        fmtY: fmt,
      });
      if (grid.current) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(grid.current.tile, plot.left, plot.top, plot.width, plot.height);
      }
      // The edge of the region energy forbids: 2 cos θ₁ + cos θ₂ = 1.
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.strokeStyle = INK.exact;
      ctx.lineWidth = 1.75;
      ctx.setLineDash([6, 4]);
      for (const sign of [1, -1]) {
        ctx.beginPath();
        for (let i = 0; i <= 240; i++) {
          const a = (Math.PI / 2) * (-1 + i / 120);
          const x = plot.x(a);
          const y = plot.y(sign * Math.acos(Math.max(-1, Math.min(1, 1 - 2 * Math.cos(a)))));
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
      const [a, b] = pick;
      if (a >= view.x0 && a <= view.x1 && b >= view.y0 && b <= view.y1) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(a), plot.y(b), 7, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (box.current) strokeBox(ctx, box.current);
    },
    [tick, view, pick],
  );

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const l = live.current;
      const scale = Math.min(width - 24, height - 60) / 2 / (P.l1 + P.l2);
      const cx = width / 2;
      const cy = height / 2;
      const x1 = cx + scale * Math.sin(l.y[0]);
      const y1 = cy + scale * Math.cos(l.y[0]);
      const x2 = x1 + scale * Math.sin(l.y[1]);
      const y2 = y1 + scale * Math.cos(l.y[1]);
      line(ctx, cx, cy, x1, y1, l.flipped === 1 ? INK.kinetic : INK.text, l.flipped === 1 ? 5 : 2.5);
      line(ctx, x1, y1, x2, y2, l.flipped === 2 ? INK.kinetic : INK.text, l.flipped === 2 ? 5 : 2.5);
      disc(ctx, cx, cy, 3, INK.text);
      disc(ctx, x1, y1, 8, INK.body);
      disc(ctx, x2, y2, 8, INK.body);
      label(ctx, `t = ${fixed(l.n * PENDULUM_STEP, 1)} s${l.flipped ? `: the ${l.flipped === 1 ? 'upper' : 'lower'} arm flips` : ''}`, 10, 16, l.flipped ? INK.kinetic : INK.text);
      // Colour scale.
      const w = width - 60;
      for (let i = 0; i < w; i++) {
        const t = FASTEST * (LIMIT / FASTEST) ** (i / w);
        const c = colour(t);
        ctx.fillStyle = `rgb(${c.map(Math.round).join(',')})`;
        ctx.fillRect(30 + i, height - 30, 1.5, 8);
      }
      for (const t of [0.5, 1, 2, 5, 10, 20, 40]) {
        label(ctx, `${t}`, 30 + (w * Math.log(t / FASTEST)) / Math.log(LIMIT / FASTEST), height - 12, INK.dim, 'center');
      }
      label(ctx, 'seconds until a flip', 30, height - 40, INK.dim);
    },
    [tick],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId);
      press.current = { x, y };
      return;
    }
    const from = press.current;
    if (!from) return;
    if (e.type === 'pointermove') {
      box.current = Math.hypot(x - from.x, y - from.y) > DRAG_PX ? { x0: from.x, y0: from.y, x1: x, y1: y } : null;
      redraw();
      return;
    }
    press.current = null;
    const dragged = box.current;
    box.current = null;
    if (e.type === 'pointerup') {
      const X = (px: number) => Math.max(view.x0, Math.min(view.x1, plot.xInv(px)));
      const Y = (py: number) => Math.max(view.y0, Math.min(view.y1, yInv(plot, py)));
      if (dragged && Math.abs(x - from.x) > DRAG_PX && Math.abs(y - from.y) > DRAG_PX) {
        // Keep the box square in the plane, so the picture is not stretched.
        const [ax, bx] = [X(from.x), X(x)];
        const [ay, by] = [Y(from.y), Y(y)];
        const half = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / 2;
        const cx = Math.max(-Math.PI + half, Math.min(Math.PI - half, (ax + bx) / 2));
        const cy = Math.max(-Math.PI + half, Math.min(Math.PI - half, (ay + by) / 2));
        if (half > 1e-6) restart({ x0: cx - half, x1: cx + half, y0: cy - half, y1: cy + half });
      } else if (!dragged) {
        setPick([X(x), Y(y)]);
      }
    }
    redraw();
  };

  const progress = grid.current ? (grid.current.pass + grid.current.index / (N / PASSES[Math.min(grid.current.pass, PASSES.length - 1)]) ** 2) / PASSES.length : 0;
  const lo = times ? Math.min(...times.near) : NaN;
  const hi = times ? Math.max(...times.near) : NaN;
  const preset = VIEWS.indexOf(view);

  return (
    <>
      <div className="grid lg:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[420px] w-full cursor-crosshair touch-none lg:h-[540px]"
          role="img"
          aria-label="Map of starting angles coloured by the time until either arm flips: click to run a start, drag a box to zoom."
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerUp={onPointer}
          onPointerCancel={onPointer}
        />
        <canvas
          ref={sceneRef}
          className="h-[320px] w-full border-t border-white/10 lg:h-[540px] lg:border-l lg:border-t-0"
          role="img"
          aria-label="The double pendulum released from the chosen starting angles."
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SIZE_OPTIONS} value={preset} onValueChange={(i) => restart(VIEWS[i])} aria-label="Part of the map" />
          <ActionButton onClick={() => setRunning((v) => !v)}>{running ? 'Pause the pendulum' : 'Run the pendulum'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(pick[0] / DEG, 1)}°, ${fixed(pick[1] / DEG, 1)}°`} label="start chosen (upper, lower)" tone="orange" />
          <DemoStat value={times ? (times.never ? 'never' : seconds(times.here)) : '—'} label="first flip from there" tone="amber" />
          <DemoStat
            value={times ? (times.never ? 'never' : `${Number.isFinite(lo) ? fixed(lo, 2) : `> ${LIMIT}`} to ${seconds(hi)}`) : '—'}
            label="from four starts a tenth of a degree away"
            tone="amber"
          />
          <DemoStat value={working ? `${fixed(100 * Math.min(1, progress), 0)}%` : 'done'} label={`map of ${(N * N).toLocaleString('en-GB')} starts`} />
        </div>
        <DemoCallout>
          {times?.never
            ? 'Inside the dashed lens there is not enough energy to stand either arm on end. No flip will ever happen, and no simulation is needed to know it.'
            : times && Number.isFinite(times.here) && hi - lo < 0.2 * times.here
              ? 'Here the neighbours flip at nearly the same time: a smooth patch of the map, where the outcome can be forecast.'
              : times
                ? 'Here a tenth of a degree makes a great difference to when the flip comes. Zoom in, and there is more tangle inside the tangle.'
                : 'Click anywhere on the map to release a pendulum from there.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            <span>
              2 cos θ<sub>1</sub> + cos θ<sub>2</sub> = 1
            </span>
          </Key>
          <Key colour={`rgb(${FORBIDDEN.join(',')})`}>energy forbids a flip</Key>
          <Key colour="#6d28d9">late flip</Key>
          <Key colour="#fbbf24">early flip</Key>
        </Legend>
        <DemoNote>
          Equal bobs on equal 1 m arms, released from rest. For the lower arm to stand upright while the upper hangs, the energy must
          satisfy 2 cos θ<sub>1</sub> + cos θ<sub>2</sub> ≤ 1. Near-black cells have enough energy but had not flipped after {LIMIT} s. The map uses fourth-order
          Runge–Kutta with a {fixed(FLIP_STEP * 1000, 0)} ms step, coarse enough that a single late cell may be wrong while the pattern is
          right; the pendulum on the right is run more accurately, so late flips can disagree. Click to choose a start, drag a box to zoom.
        </DemoNote>
      </DemoControls>
    </>
  );
}
