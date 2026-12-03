'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  type DoublePendulum,
  EQUAL_PENDULUM,
  type LyapunovEstimate,
  PENDULUM_STEP,
  type ReturnCheck,
  flipForbidden,
  forecastTime,
  growthFit,
  lyapunovRun,
  normalModes,
  pendulumEnergy,
  pendulumStepper,
  reversalRun,
  stateSeparation,
  trustRun,
} from '@/lib/mechanics/chaos';
import {
  INK,
  arrow,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, line, useRedraw, useStepBudget } from '../Oscillations/shared';
import { DEG, decades, tenTo } from './shared';

/**
 * A double pendulum the reader drags and releases, with a second one started
 * a hair away from it (or a crowd of fifty). Stepped with an eighth-order
 * Runge–Kutta method at 400 steps a second, which leaves only the rounding of
 * the arithmetic as a source of error.
 *
 * After each release a background job measures, for that start: how long the
 * run can be trusted, its largest Lyapunov exponent, and how well the motion
 * comes back when it is reversed.
 */

type Mode = 'pair' | 'crowd';
type Chart = 'apart' | 'back';

const CROWD = 50;
const CROWD_SPREAD = 1e-3 * DEG;
/** Two states this far apart are counted as having parted company, degrees. */
const PARTED = 10;
/** The chart of separations stops here, s. */
const CHART_LIMIT = 120;
const TRAIL = 900;
const LYAPUNOV_TIME = 400;
const RETURN_TIMES = Array.from({ length: 40 }, (_, i) => i + 1);

const STARTS: { label: string; a: number; b: number }[] = [
  { label: 'Small swing', a: 10, b: 10 },
  { label: 'Level arms', a: 90, b: 90 },
  { label: 'High', a: 120, b: 120 },
  { label: 'Nearly upside down', a: 175, b: 170 },
];

interface Sim {
  p: DoublePendulum;
  /** The angles released, radians. */
  start: [number, number];
  states: number[][];
  /** Steps taken since release. */
  n: number;
  reversing: boolean;
  trails: [number, number][][];
  ts: number[];
  ds: number[];
  backT: number[];
  backD: number[];
  /** Separation from the start on coming back to t = 0, degrees. */
  returned: number;
}

interface Analysis {
  lyapunov: LyapunovEstimate | null;
  lyapunovDone: boolean;
  /** Seconds until h and h/2 disagree by PARTED degrees; Infinity if not within the check. */
  trust: number | null;
  returns: ReturnCheck[];
  finished: boolean;
}

const newAnalysis = (): Analysis => ({ lyapunov: null, lyapunovDone: false, trust: null, returns: [], finished: false });

function newSim(p: DoublePendulum, start: [number, number], mode: Mode, hair: number): Sim {
  const states =
    mode === 'pair'
      ? [
          [start[0], start[1], 0, 0],
          [start[0] + hair, start[1], 0, 0],
        ]
      : Array.from({ length: CROWD }, (_, i) => [start[0] + (CROWD_SPREAD * i) / (CROWD - 1), start[1], 0, 0]);
  return {
    p,
    start,
    states,
    n: 0,
    reversing: false,
    trails: [[], []],
    ts: [],
    ds: [],
    backT: [],
    backD: [],
    returned: NaN,
  };
}

/** The largest separation from the first copy, degrees. */
function spread(sim: Sim): number {
  let d = 0;
  for (let i = 1; i < sim.states.length; i++) d = Math.max(d, stateSeparation(sim.p, sim.states[0], sim.states[i]));
  return d / DEG;
}

/** Positions of the two bobs, metres, y upwards. */
function bobs(p: DoublePendulum, y: ArrayLike<number>): [number, number, number, number] {
  const x1 = p.l1 * Math.sin(y[0]);
  const y1 = -p.l1 * Math.cos(y[0]);
  return [x1, y1, x1 + p.l2 * Math.sin(y[1]), y1 - p.l2 * Math.cos(y[1])];
}

function* analyse(p: DoublePendulum, start: readonly number[], into: Analysis): Generator<void> {
  for (const c of trustRun(p, start, CHART_LIMIT)) {
    if (c.error > PARTED * DEG) {
      into.trust = c.t;
      break;
    }
    yield;
  }
  into.trust ??= Infinity;
  for (const e of lyapunovRun(p, start, LYAPUNOV_TIME)) {
    into.lyapunov = e;
    yield;
  }
  into.lyapunovDone = true;
  for (const r of reversalRun(p, start, RETURN_TIMES)) {
    if (r) into.returns.push(r);
    yield;
  }
  into.finished = true;
}

/** A length in words the size of things. */
function length(metres: number): string {
  if (metres >= 0.01) return `${sig(metres * 100, 2)} cm`;
  if (metres >= 1e-3) return `${sig(metres * 1e3, 2)} mm`;
  if (metres >= 1e-6) return `${sig(metres * 1e6, 2)} μm`;
  if (metres >= 1e-9) return `${sig(metres * 1e9, 2)} nm`;
  return `${sig(metres * 1e12, 2)} pm`;
}

const seconds = (t: number) => (Number.isFinite(t) ? `${fixed(t, 1)} s` : '—');

export function AHairApart() {
  const [mode, setMode] = useState<Mode>('pair');
  const [chart, setChart] = useState<Chart>('apart');
  const [hairPower, setHairPower] = useState(-6);
  const [m2, setM2] = useState(1);
  const [l2, setL2] = useState(1);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [showTrail, setShowTrail] = useState(true);
  const [showVelocity, setShowVelocity] = useState(false);
  const [decimals, setDecimals] = useState(6);
  const [working, setWorking] = useState(false);
  const [tick, redraw] = useRedraw();

  const hair = 10 ** hairPower * DEG;
  const sim = useRef<Sim | null>(null);
  if (!sim.current) sim.current = newSim(EQUAL_PENDULUM, [120 * DEG, 120 * DEG], 'pair', hair);
  const analysis = useRef<Analysis>(newAnalysis());
  const job = useRef<Generator<void> | null>(null);
  const grabbed = useRef<0 | 1 | 2>(0);
  const stepper = useRef(pendulumStepper(EQUAL_PENDULUM));
  const budget = useStepBudget(PENDULUM_STEP);

  const study = (s: Sim) => {
    analysis.current = newAnalysis();
    job.current = analyse(s.p, [s.start[0], s.start[1], 0, 0], analysis.current);
    setWorking(true);
  };

  useEffect(() => {
    if (sim.current) study(sim.current);
  }, []);

  useChunkedLoop(
    (ms) => {
      const until = performance.now() + ms;
      while (performance.now() < until) {
        for (let i = 0; i < 4; i++) if (!job.current || job.current.next().done) return false;
      }
      if (!running) redraw();
      return true;
    },
    working,
    {
      budgetMs: 6,
      onDone: () => {
        setWorking(false);
        redraw();
      },
    },
  );

  const release = (
    change: { start?: [number, number]; mode?: Mode; hair?: number; m2?: number; l2?: number; keepAnalysis?: boolean } = {},
  ) => {
    const s = sim.current!;
    const p = { ...EQUAL_PENDULUM, m2: change.m2 ?? m2, l2: change.l2 ?? l2 };
    stepper.current = pendulumStepper(p);
    sim.current = newSim(p, change.start ?? s.start, change.mode ?? mode, change.hair ?? hair);
    if (!change.keepAnalysis) study(sim.current);
    setRunning(true);
    redraw();
  };

  const advance = (steps: number) => {
    const s = sim.current!;
    const h = s.reversing ? -PENDULUM_STEP : PENDULUM_STEP;
    for (let k = 0; k < steps; k++) {
      if (s.reversing && s.n === 0) break;
      for (const y of s.states) stepper.current(y, h);
      s.n += s.reversing ? -1 : 1;
      if (s.n % 4 === 0) {
        const shown = Math.min(2, s.states.length);
        for (let i = 0; i < shown; i++) {
          const [, , x, y] = bobs(s.p, s.states[i]);
          s.trails[i].push([x, y]);
          if (s.trails[i].length > TRAIL) s.trails[i].shift();
        }
      }
      if (s.n % 20 === 0 && s.n * PENDULUM_STEP <= CHART_LIMIT) {
        const t = s.n * PENDULUM_STEP;
        if (s.reversing) {
          s.backT.push(t);
          s.backD.push(spread(s));
        } else if (!s.ts.length || t > s.ts[s.ts.length - 1]) {
          s.ts.push(t);
          s.ds.push(spread(s));
        }
      }
    }
    if (s.reversing && s.n === 0) {
      s.returned = stateSeparation(s.p, s.states[0], [s.start[0], s.start[1], 0, 0]) / DEG;
      s.reversing = false;
      setRunning(false);
    }
    redraw();
  };

  useAnimationLoop((dt) => {
    if (!grabbed.current) advance(budget(dt * (slow ? 0.25 : 1)));
  }, running);

  const s = sim.current;
  const main = s.states[0];
  const t = s.n * PENDULUM_STEP;
  const energy = pendulumEnergy(s.p, main);
  const energy2 = pendulumEnergy(s.p, s.states[s.states.length - 1]);
  const apart = s.n === 0 && !Number.isFinite(s.returned) ? (mode === 'pair' ? hair : CROWD_SPREAD) / DEG : spread(s);
  const initial = (mode === 'pair' ? hair : CROWD_SPREAD) / DEG;
  const found = analysis.current;
  const lambda = found.lyapunov && found.lyapunov.t > 60 ? found.lyapunov.lambda : NaN;
  const chaotic = lambda > 0.08;
  const partedAt = s.ds.findIndex((d) => d > PARTED);
  const measuredParting = partedAt >= 0 ? s.ts[partedAt] : NaN;
  const predictedParting = chaotic ? forecastTime(lambda, initial, PARTED) : NaN;
  const growing = s.ds.findIndex((d) => d > 3);
  const used = growing >= 0 ? growing : s.ds.length;
  const fit = used > 30 ? growthFit(s.ts.slice(0, used), s.ds.slice(0, used)) : { rate: NaN, start: NaN };
  const [slowMode, fastMode] = normalModes(s.p);
  const small = flipForbidden(s.p, s.start[0], s.start[1]);
  const untrusted = found.trust !== null && t > found.trust;

  const geometry = (width: number, height: number) => ({
    cx: width / 2,
    cy: (height - 34) / 2 + 6,
    scale: Math.min(width - 20, height - 60) / 2 / (s.p.l1 + s.p.l2 + 0.1),
  });

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const { cx, cy, scale } = geometry(width, height);
      const X = (x: number) => cx + x * scale;
      const Y = (y: number) => cy - y * scale;
      if (showTrail) {
        for (let i = Math.min(s.trails.length, s.states.length) - 1; i >= 0; i--) {
          if (mode === 'crowd' && i > 0) continue;
          const trail = s.trails[i];
          ctx.lineWidth = 1.25;
          ctx.strokeStyle = i ? INK.other : INK.body;
          const chunk = 60;
          for (let k = 0; k < trail.length - 1; k += chunk) {
            ctx.globalAlpha = 0.08 + 0.5 * ((k + chunk) / Math.max(chunk, trail.length)) ** 2;
            ctx.beginPath();
            for (let j = k; j <= Math.min(k + chunk, trail.length - 1); j++) {
              const [x, y] = trail[j];
              if (j === k) ctx.moveTo(X(x), Y(y));
              else ctx.lineTo(X(x), Y(y));
            }
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      }
      const drawOne = (state: number[], colour: string, rod: string, faint: boolean) => {
        const [x1, y1, x2, y2] = bobs(s.p, state);
        ctx.globalAlpha = faint ? 0.55 : 1;
        line(ctx, X(0), Y(0), X(x1), Y(y1), rod, faint ? 1 : 2.5);
        line(ctx, X(x1), Y(y1), X(x2), Y(y2), rod, faint ? 1 : 2.5);
        disc(ctx, X(x1), Y(y1), faint ? 3 : 8, colour);
        disc(ctx, X(x2), Y(y2), faint ? 3.5 : 5 + 4 * Math.sqrt(s.p.m2), colour);
        ctx.globalAlpha = 1;
      };
      if (mode === 'crowd') {
        for (let i = CROWD - 1; i > 0; i--) {
          drawOne(s.states[i], `hsl(${30 + (i / (CROWD - 1)) * 250}, 85%, 65%)`, 'rgba(226, 232, 240, 0.35)', true);
        }
        drawOne(main, INK.body, 'rgba(226, 232, 240, 0.9)', false);
      } else {
        drawOne(s.states[1], INK.other, 'rgba(163, 230, 53, 0.7)', false);
        drawOne(main, INK.body, 'rgba(226, 232, 240, 0.9)', false);
      }
      disc(ctx, X(0), Y(0), 4, INK.text);
      if (showVelocity) {
        const [x1, y1, x2, y2] = bobs(s.p, main);
        const vx1 = s.p.l1 * main[2] * Math.cos(main[0]);
        const vy1 = s.p.l1 * main[2] * Math.sin(main[0]);
        const vx2 = vx1 + s.p.l2 * main[3] * Math.cos(main[1]);
        const vy2 = vy1 + s.p.l2 * main[3] * Math.sin(main[1]);
        arrow(ctx, X(x1), Y(y1), vx1 * 8, -vy1 * 8, INK.velocity, 2);
        arrow(ctx, X(x2), Y(y2), vx2 * 8, -vy2 * 8, INK.velocity, 2);
      }
      // Energy: two parts of one bar whose length does not change.
      const x0 = 12;
      const full = width - 24;
      const top = height - 16;
      const share = energy.total > 0 ? clamp(energy.kinetic / energy.total, 0, 1) : 0;
      ctx.fillStyle = INK.kinetic;
      ctx.fillRect(x0, top, full * share, 8);
      ctx.fillStyle = INK.potential;
      ctx.fillRect(x0 + full * share, top, full * (1 - share), 8);
      ctx.strokeStyle = INK.conserved;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x0, top, full, 8);
      label(ctx, 'kinetic', x0, top - 9, INK.kinetic);
      label(ctx, 'potential', x0 + full, top - 9, INK.potential, 'right');
      label(ctx, `${s.reversing ? '◀ ' : ''}t = ${fixed(t, 1)} s`, 12, 16, s.reversing ? INK.force : INK.text);
      label(ctx, 'drag a bob and let go', width - 12, 16, INK.dim, 'right');
    },
    [tick, mode, showTrail, showVelocity],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const margin = { left: 62, right: 12, top: 16, bottom: 38 };
      if (chart === 'apart') {
        const k0 = Math.floor(Math.log10(initial)) - 1;
        const last = s.ts.length ? s.ts[s.ts.length - 1] : 0;
        const tMax = clamp(Math.ceil(Math.max(last * 1.05, 15) / 5) * 5, 15, CHART_LIMIT);
        const plot = makePlot(width, height, [0, tMax], [k0, 3], margin);
        const every = tMax <= 30 ? 5 : tMax <= 60 ? 10 : 20;
        drawAxes(
          ctx,
          plot,
          Array.from({ length: Math.floor(tMax / every) + 1 }, (_, i) => i * every),
          decades(k0, 3),
          { xLabel: 'time since release (s)', yLabel: 'separation (degrees)', fmtY: tenTo },
        );
        if (chaotic) {
          const end = forecastTime(lambda, initial, 180);
          drawCurve(
            ctx,
            plot,
            [
              [0, Math.log10(initial)],
              [end, Math.log10(180)],
            ],
            INK.exact,
            1.75,
            [6, 5],
          );
        }
        drawCurve(ctx, plot, [[0, Math.log10(initial)], ...s.ts.map((v, i): [number, number] => [v, Math.log10(Math.max(s.ds[i], 1e-16))])], INK.other, 2);
        if (s.backT.length) drawCurve(ctx, plot, s.backT.map((v, i): [number, number] => [v, Math.log10(Math.max(s.backD[i], 1e-16))]), INK.text, 1.25, [2, 3]);
        line(ctx, plot.left, plot.y(Math.log10(PARTED)), plot.left + plot.width, plot.y(Math.log10(PARTED)), INK.muted, 1, [2, 4]);
        label(ctx, `${PARTED}°: parted company`, plot.left + 8, plot.y(Math.log10(PARTED)) - 9, INK.dim);
        if (found.trust !== null && found.trust < tMax) {
          const x = plot.x(found.trust);
          line(ctx, x, plot.top, x, plot.top + plot.height, INK.heat, 1.25, [4, 4]);
          label(ctx, 'arithmetic trusted to here', x - 6, plot.top + plot.height - 12, INK.heat, 'right');
        }
        if (t <= tMax) disc(ctx, plot.x(t), clamp(plot.y(Math.log10(Math.max(apart, 1e-16))), plot.top, plot.top + plot.height), 4.5, INK.other);
        if (chaotic) label(ctx, 'e^{λt}', plot.left + 8, plot.top + 12, INK.exact);
      } else {
        const plot = makePlot(width, height, [0, 40], [-16, 3], margin);
        drawAxes(ctx, plot, [0, 10, 20, 30, 40], decades(-16, 3), {
          xLabel: 'time run before reversing (s)',
          yLabel: 'misses the start by (degrees)',
          fmtY: tenTo,
        });
        for (const r of found.returns) disc(ctx, plot.x(r.T), clamp(plot.y(Math.log10(Math.max(r.error / DEG, 1e-16))), plot.top, plot.top + plot.height), 3, INK.body);
        if (chaotic) {
          // Rounding of about one part in 10¹⁶, grown at e^{λt}.
          const seed = 1e-15;
          drawCurve(
            ctx,
            plot,
            [
              [0, Math.log10(seed / DEG)],
              [forecastTime(lambda, seed / DEG, 180), Math.log10(180)],
            ],
            INK.exact,
            1.5,
            [6, 5],
          );
          label(ctx, 'rounding errors × e^{λt}', plot.left + 8, plot.top + 12, INK.exact);
        }
        if (working) label(ctx, 'calculating…', plot.left + plot.width - 6, plot.top + 12, INK.dim, 'right');
      }
    },
    [tick, chart, hairPower, mode, working],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const { cx, cy, scale } = geometry(canvas.clientWidth, canvas.clientHeight);
    const [mx, my] = pointerPos(e);
    const x = (mx - cx) / scale;
    const y = (cy - my) / scale;
    const cur = sim.current!;
    const [x1, y1, x2, y2] = bobs(cur.p, cur.states[0]);
    if (e.type === 'pointerdown') {
      const d1 = Math.hypot(x - x1, y - y1) * scale;
      const d2 = Math.hypot(x - x2, y - y2) * scale;
      if (Math.min(d1, d2) > 42) return;
      grabbed.current = d2 <= d1 ? 2 : 1;
      canvas.setPointerCapture(e.pointerId);
      // Stop where it is.
      sim.current = newSim(cur.p, [cur.states[0][0], cur.states[0][1]], mode, hair);
      analysis.current = newAnalysis();
      job.current = null;
    }
    if (!grabbed.current) return;
    const now = sim.current!;
    const [a, b] = now.start;
    const next: [number, number] =
      grabbed.current === 1
        ? [Math.atan2(x, -y), b]
        : [a, Math.atan2(x - now.p.l1 * Math.sin(a), -(y + now.p.l1 * Math.cos(a)))];
    sim.current = newSim(now.p, next.map((v) => Math.atan2(Math.sin(v), Math.cos(v))) as [number, number], mode, hair);
    redraw();
  };
  const onRelease = () => {
    if (!grabbed.current) return;
    grabbed.current = 0;
    release();
  };

  let story: React.ReactNode;
  if (Number.isFinite(s.returned)) {
    story =
      s.returned < 1 ? (
        <>
          Run backwards, the motion found its way home to within {sig(s.returned, 2)}°. The laws are reversible, and so is this
          motion. Let it run for longer before reversing and it will miss.
        </>
      ) : (
        <>
          It missed: the reversed motion ended {sig(s.returned, 3)}° from where it began. The laws are reversible, but the
          arithmetic rounds in its sixteenth digit, and that error grows like any other. See “Coming back” for how the miss
          grows.
        </>
      );
  } else if (s.reversing) {
    story = <>Every step is being undone. Nothing in the laws prefers forwards to backwards.</>;
  } else if (mode === 'crowd') {
    story =
      apart < PARTED ? (
        <>Fifty pendulums within a thousandth of a degree, drawn on top of one another. So far they look like one.</>
      ) : (
        <>The fifty have fanned out into fifty different motions, though every one obeys the same exact law.</>
      );
  } else if (Number.isFinite(lambda) && !chaotic) {
    story = (
      <>
        Regular motion. The two stay together: their separation never grows like an exponential, and the forecast is good for as
        long as you like.
        {small && ' This start has too little energy for either arm ever to go over the top.'}
      </>
    );
  } else if (apart < PARTED && !(measuredParting < t)) {
    story = (
      <>
        Moving as one, as far as the eye can tell. The chart tells another story: on its logarithmic scale the separation is
        climbing in a straight line, which is exponential growth.
      </>
    );
  } else if (untrusted) {
    story = (
      <>
        Past {seconds(found.trust ?? NaN)}, halving the step of this simulation gives a different motion. What you see now is a
        typical motion of a double pendulum, not the true future of this exact start.
      </>
    );
  } else {
    story = (
      <>
        They parted company {Number.isFinite(measuredParting) ? `after ${fixed(measuredParting, 1)} s` : ''} and have nothing more
        to do with each other. The energy of each is as constant as before: nothing was lost but the forecast.
      </>
    );
  }

  const delta = 10 ** -decimals;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[380px] w-full cursor-grab touch-none lg:h-[440px]"
          role="img"
          aria-label="Double pendulum: drag either bob and let go."
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerUp={onRelease}
          onPointerCancel={onRelease}
        />
        <canvas
          ref={chartRef}
          className="h-[320px] w-full border-t border-white/10 lg:h-[440px] lg:border-l lg:border-t-0"
          role="img"
          aria-label={
            chart === 'apart'
              ? `Separation against time on a logarithmic scale; now ${sig(apart, 3)} degrees.`
              : 'How far the reversed motion misses its start, against the time run first, on a logarithmic scale.'
          }
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 'pair', label: 'Two copies' },
              { value: 'crowd', label: 'Fifty copies' },
            ]}
            value={mode}
            onValueChange={(next: Mode) => {
              setMode(next);
              release({ mode: next, keepAnalysis: true });
            }}
            aria-label="How many copies to release"
          />
          <OptionGroup
            options={[
              { value: 'apart', label: 'Chart: separation' },
              { value: 'back', label: 'Chart: coming back' },
            ]}
            value={chart}
            onValueChange={(next: Chart) => setChart(next)}
            aria-label="Which chart to show"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {STARTS.map((start) => (
            <ActionButton key={start.label} onClick={() => release({ start: [start.a * DEG, start.b * DEG] })}>
              {start.label}
            </ActionButton>
          ))}
        </div>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => advance(8)}
          onReset={() => release({ keepAnalysis: true })}
          resetLabel="Release again"
          slow={slow}
          onSlow={setSlow}
        >
          <ActionButton
            tone="rose"
            disabled={s.n === 0 && !s.reversing}
            onClick={() => {
              s.reversing = !s.reversing;
              s.backT = [];
              s.backD = [];
              s.returned = NaN;
              setRunning(true);
              redraw();
            }}
          >
            {s.reversing ? 'Forwards again' : 'Reverse time'}
          </ActionButton>
          <ToggleButton pressed={showTrail} onPressedChange={setShowTrail}>
            Trail
          </ToggleButton>
          <ToggleButton pressed={showVelocity} onPressedChange={setShowVelocity} tone="blue">
            Velocity arrows
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Difference in the first angle"
            value={hairPower}
            displayValue={mode === 'crowd' ? 'spread over 0.001°' : hairPower === 0 ? '1°' : hairPower === -9 ? 'a billionth of a degree' : `${tenTo(hairPower)} degrees`}
            min={-9}
            max={0}
            step={1}
            disabled={mode === 'crowd'}
            onValueChange={(k) => {
              setHairPower(k);
              release({ hair: 10 ** k * DEG, keepAnalysis: true });
            }}
          />
          <LabeledSlider
            label="Mass of the lower bob"
            value={m2}
            displayValue={`${fixed(m2, 1)} kg`}
            min={0.2}
            max={3}
            step={0.1}
            onValueChange={(v) => {
              setM2(v);
              release({ m2: v });
            }}
          />
          <LabeledSlider
            label="Length of the lower rod"
            value={l2}
            displayValue={`${fixed(l2, 2)} m`}
            min={0.4}
            max={1.4}
            step={0.05}
            onValueChange={(v) => {
              setL2(v);
              release({ l2: v });
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(energy.total, 8)} J`} label="energy, first copy" tone="emerald" />
          <DemoStat value={`${fixed(energy2.total, 8)} J`} label={mode === 'pair' ? 'energy, second copy' : 'energy, fiftieth copy'} tone="emerald" />
          <DemoStat value={`${sig(apart, 3)} degrees`} label={mode === 'pair' ? 'separation of the two states now' : 'largest separation from the first copy now'} />
          <DemoStat
            value={Number.isFinite(fit.rate) ? `${fixed(fit.rate, 2)} per s` : '—'}
            label="growth rate measured on this run (slope of the chart until 3°)"
          />
          <DemoStat
            value={found.lyapunov ? `${fixed(found.lyapunov.lambda, 2)} per s` : '—'}
            label={`Lyapunov exponent λ: average growth over ${found.lyapunov ? fixed(found.lyapunov.t, 0) : '0'} s of this motion`}
            tone="teal"
          />
          <DemoStat value={chaotic ? seconds(Math.LN2 / lambda) : '—'} label="time for a small separation to double, ln 2/λ" tone="teal" />
          <DemoStat value={seconds(predictedParting)} label="predicted parting (10° apart), from λ" tone="teal" />
          <DemoStat value={seconds(measuredParting)} label="measured parting" />
          <DemoStat
            value={found.trust === null ? '…' : found.trust === Infinity ? `over ${CHART_LIMIT} s` : seconds(found.trust)}
            label="the arithmetic can be trusted for (step against half-step)"
            tone="rose"
            alarming={untrusted}
          />
          <DemoStat value={`${fixed((2 * Math.PI) / slowMode, 2)} s, ${fixed((2 * Math.PI) / fastMode, 2)} s`} label="periods of the two small-swing modes" tone="teal" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <div className="space-y-3 rounded-lg border p-3">
          <div className="text-sm font-medium">What does precision buy?</div>
          <LabeledSlider
            label="Starting angle known to this many decimal places of a degree"
            value={decimals}
            displayValue={`${decimals} (to ${length(delta * DEG * s.p.l1)} at the first bob)`}
            min={0}
            max={15}
            step={1}
            onValueChange={setDecimals}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={chaotic ? seconds(forecastTime(lambda, delta, PARTED)) : Number.isFinite(lambda) ? 'no limit' : '—'} label="the forecast stays within 10° for" tone="teal" />
            <DemoStat value={chaotic ? `+${fixed(Math.LN10 / lambda, 2)} s` : '—'} label="bought by each extra decimal place, ln 10/λ" tone="teal" />
            <DemoStat
              value={chaotic ? `${sig((delta * delta) / PARTED, 2)} degrees` : '—'}
              label="precision needed to forecast for twice as long"
              tone="teal"
            />
          </div>
        </div>
        <Legend>
          <Key colour={INK.body}>first copy</Key>
          <Key colour={INK.other}>second copy, and the separation</Key>
          <Key colour={INK.exact} dashed>
            growth predicted from λ
          </Key>
          <Key colour={INK.text} dashed>
            separation on the way back
          </Key>
          <Key colour={INK.heat} dashed>
            end of trust
          </Key>
        </Legend>
        <DemoNote>
          Point masses on rigid, massless rods, with no friction; the upper arm is 1 kg on 1 m. The separation combines the
          differences in both angles and, multiplied by √(l/g), in both angular velocities. Stepped with an eighth-order
          Runge–Kutta method 400 times a second, accurate to the last digits of the arithmetic; those digits are then magnified
          like any other difference. λ is an average over a long stretch of the motion, so a single run’s growth rate and
          parting time scatter about the predictions. The chart of separations stops at {CHART_LIMIT} s.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
