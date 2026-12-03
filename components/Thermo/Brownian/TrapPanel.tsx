'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { lorentzian, periodogram, sampledLorentzian, stokesDrag, trapStep, waterViscosity } from '@/lib/thermo/brownian';
import { K_B, ZERO_C } from '@/lib/thermo/constants';
import { makeRng } from '@/lib/mechanics/numerics';
import { drawBars, line, useVisible } from '../Gas/shared';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { useRedraw } from '../SecondLaw/shared';
import { GRAIN, durationText, powerTick, powerTicks, scaleBar } from './shared';

/** A bead held by light: its jiggling calibrates the trap, and then the trap weighs forces. */

interface Setup {
  logK: number; // trap stiffness, pN/µm
  radius: number; // µm
  celsius: number;
  flow: number; // µm/s
}
const DEFAULT: Setup = { logK: 1, radius: 0.5, celsius: 20, flow: 0 };
const PER_TAU = 8;
const WINDOW = 1024;
const BINS = 41;
const VIEW = 160; // nm, half the height of the picture, at least
const ENOUGH = 400_000;

/** Nanometres, seconds and piconewtons. */
function physics(setup: Setup) {
  const T = ZERO_C + setup.celsius;
  const k = 10 ** setup.logK; // pN/µm, the same number in fN/nm
  const drag = stokesDrag(waterViscosity(T), setup.radius * 1e-6); // N s/m
  const tau = drag / (k * 1e-6);
  const variance = ((K_B * T) / (k * 1e-6)) * 1e18; // nm²
  const force = drag * setup.flow * 1e-6 * 1e12; // pN
  return { T, k, drag, tau, variance, force, shift: (force / k) * 1000, corner: 1 / (2 * Math.PI * tau) };
}

function make(seed: number, reach: number) {
  return {
    seed,
    rng: makeRng(seed),
    x: 0,
    y: 0,
    cx: 0,
    cy: 0,
    trail: [] as [number, number][],
    reach,
    bins: new Float64Array(BINS),
    n: 0,
    sumX: 0,
    sumSquares: 0,
    window: [] as number[],
    spectrum: new Float64Array(WINDOW / 2 + 1),
    windows: 0,
  };
}

export function TrapPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [running, setRunning] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const p = useMemo(() => physics(setup), [setup]);
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(1, 4.2 * Math.sqrt(physics(DEFAULT).variance));
  const s = sim.current;
  const dt = p.tau / PER_TAU;
  /** Readings to skip after something has moved. */
  const skip = useRef(40);
  const target = useRef(0);

  const sample = (count: number, measure: boolean) => {
    for (let i = 0; i < count; i++) {
      s.x = trapStep(s.x, s.cx + p.shift, dt, p.tau, p.variance, s.rng);
      s.y = trapStep(s.y, s.cy, dt, p.tau, p.variance, s.rng);
      if (!measure) continue;
      if (skip.current > 0) {
        skip.current--;
        continue;
      }
      const u = s.x - s.cx;
      const v = s.y - s.cy;
      s.n++;
      s.sumX += u;
      s.sumSquares += v * v;
      const b = Math.floor(((v + s.reach) / (2 * s.reach)) * BINS);
      if (b >= 0 && b < BINS) s.bins[b]++;
      s.window.push(v);
      if (s.window.length === WINDOW) {
        const spectrum = periodogram(s.window, dt);
        for (let k = 0; k < spectrum.length; k++) s.spectrum[k] += spectrum[k];
        s.windows++;
        s.window = [];
      }
    }
  };
  const advance = () => {
    for (let k = 0; k < 4; k++) {
      sample(2, !dragging);
      s.trail.push([s.x, s.y]);
      if (s.trail.length > 240) s.trail.shift();
    }
    redraw();
  };
  const owed = useRef(0);
  useAnimationLoop((frame) => {
    owed.current = Math.min(2, owed.current + frame * 60);
    while (owed.current >= 1) {
      owed.current--;
      advance();
    }
  }, running && visible && !collecting);

  useChunkedLoop(
    (budget) => {
      const deadline = performance.now() + budget;
      while (performance.now() < deadline && s.n < target.current) sample(500, true);
      redraw();
      return s.n < target.current;
    },
    collecting && visible,
    { budgetMs: 8, onDone: () => setCollecting(false) },
  );

  const restart = (next: Setup) => {
    const q = physics(next);
    const old = s;
    sim.current = make(old.seed + 1, 4.2 * Math.sqrt(q.variance));
    Object.assign(sim.current, { x: old.x, y: old.y, cx: old.cx, cy: old.cy });
    skip.current = 60;
    setCollecting(false);
    redraw();
  };
  const change = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    setSetup(next);
    restart(next);
  };

  // A strong flow on a weak trap pushes the bead far off: draw more of the neighbourhood.
  const view = Math.max(VIEW, 0.9 * p.shift);
  const place = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { clientWidth: w, clientHeight: h } = e.currentTarget;
    const scale = h / 2 / view;
    const halfW = w / 2 / scale;
    s.cx = clamp((px - w / 2) / scale, -0.85 * halfW, 0.85 * halfW);
    s.cy = clamp((h / 2 - py) / scale, -0.85 * view, 0.85 * view);
    skip.current = 60;
    s.window = [];
    redraw();
  };

  const trapRef = useCanvas(
    (ctx, w, h) => {
      const scale = h / 2 / view;
      const X = (x: number) => w / 2 + x * scale;
      const Y = (y: number) => h / 2 - y * scale;
      const sd = Math.sqrt(p.variance);
      const glow = ctx.createRadialGradient(X(s.cx), Y(s.cy), 2, X(s.cx), Y(s.cy), Math.max(40, 4 * sd * scale));
      glow.addColorStop(0, 'rgba(232, 121, 249, 0.4)');
      glow.addColorStop(1, 'rgba(232, 121, 249, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      if (setup.flow > 0) {
        for (let k = 0; k < 4; k++) arrow(ctx, 14, (h * (k + 0.5)) / 4, 12 + setup.flow * 0.4, 0, INK.coldSoft, 2);
        label(ctx, 'flow of water', 14, 14, INK.cold);
      }
      for (const radius of [1, 2, 3]) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.arc(X(s.cx), Y(s.cy), radius * sd * scale, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      s.trail.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y))));
      ctx.stroke();
      line(ctx, X(s.cx) - 8, Y(s.cy), X(s.cx) + 8, Y(s.cy), INK.pressure, 1.5);
      line(ctx, X(s.cx), Y(s.cy) - 8, X(s.cx), Y(s.cy) + 8, INK.pressure, 1.5);
      disc(ctx, X(s.x), Y(s.y), 6, GRAIN);
      const bar = view > 400 ? 200 : 50;
      scaleBar(ctx, 14, h - 14, bar * scale, `${bar} nm`);
      label(ctx, `slowed down ${sig(1 / (60 * p.tau), 2)} times`, w - 12, h - 14, INK.dim, 'right');
    },
    [tick, setup],
  );
  const histRef = useCanvas(
    (ctx, w, h) => {
      const sd = Math.sqrt(p.variance);
      const width = (2 * s.reach) / BINS;
      const peak = 1 / (sd * Math.sqrt(2 * Math.PI));
      const plot = makePlot(w, h, [-s.reach, s.reach], [0, 1.4 * peak], { left: 14, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(-s.reach, s.reach, 5), [], { xLabel: 'distance from the centre, across the flow, nm', fmtX: (v) => sig(v, 3) });
      if (s.n > 0) drawBars(ctx, plot, s.bins.map((c) => c / (s.n * width)), -s.reach, s.reach, INK.measured);
      drawCurve(ctx, plot, Array.from({ length: 100 }, (_, i) => {
        const x = -s.reach + (2 * s.reach * i) / 99;
        return [x, peak * Math.exp((-x * x) / (2 * p.variance))];
      }), INK.exact, 2, [6, 4]);
    },
    [tick, setup],
  );
  const spectrumRef = useCanvas(
    (ctx, w, h) => {
      const f0 = 1 / (WINDOW * dt);
      const f1 = 0.5 / dt;
      const top = lorentzian(0, p.tau, p.variance);
      const plot = makePlot(w, h, [Math.log10(f0), Math.log10(f1)], [Math.log10(top) - 3, Math.log10(top) + 0.8], { left: 54, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, powerTicks(Math.log10(f0), Math.log10(f1), 6), powerTicks(Math.log10(top) - 3, Math.log10(top) + 0.8, 6), {
        xLabel: 'frequency, Hz',
        yLabel: 'power, nm²/Hz',
        fmtX: powerTick,
        fmtY: powerTick,
      });
      if (s.windows > 0) {
        // Average neighbouring frequencies, in equal steps of the logarithm.
        const points: [number, number][] = [];
        for (let from = 1; from < WINDOW / 2; ) {
          let to = Math.max(from + 1, Math.ceil(from * 1.12));
          if (to > 0.92 * (WINDOW / 2)) to = WINDOW / 2;
          let sum = 0;
          for (let k = from; k < to; k++) sum += s.spectrum[k];
          points.push([Math.log10(f0 * ((from + to - 1) / 2)), Math.log10(sum / (to - from) / s.windows)]);
          from = to;
        }
        drawCurve(ctx, plot, points, INK.measured, 1.5);
        for (const [x, y] of points) if (y > Math.log10(top) - 3) disc(ctx, plot.x(x), clamp(plot.y(y), plot.top, plot.top + plot.height), 2, INK.measured);
      } else {
        label(ctx, 'the first stretch is being recorded…', plot.left + plot.width / 2, plot.top + plot.height - 16, INK.dim, 'center');
      }
      const along = Array.from({ length: 90 }, (_, i) => 10 ** (Math.log10(f0) + (Math.log10(f1 / f0) * i) / 89));
      drawCurve(ctx, plot, along.map((f) => [Math.log10(f), Math.log10(sampledLorentzian(f, dt, p.tau, p.variance))]), INK.exact, 2, [6, 4]);
      const cx = plot.x(Math.log10(p.corner));
      line(ctx, cx, plot.top, cx, plot.top + plot.height, INK.accentSoft, 2);
      label(ctx, `corner ${sig(p.corner, 3)} Hz`, cx - 6, plot.top + plot.height - 34, INK.accent, 'right');
    },
    [tick, setup],
  );

  const variance = s.n > 20 ? s.sumSquares / s.n : NaN;
  // Successive readings are alike for about a memory time: fewer independent ones.
  const c2 = Math.exp(-2 / PER_TAU);
  const independent = (s.n * (1 - c2)) / (1 + c2);
  const stiffness = ((K_B * p.T) / (variance * 1e-18)) * 1e6; // pN/µm
  const kError = stiffness * Math.sqrt(2 / Math.max(4, independent));
  const c1 = Math.exp(-1 / PER_TAU);
  const shift = s.n > 20 ? s.sumX / s.n : NaN;
  const shiftError = Math.sqrt((p.variance * (1 + c1)) / (1 - c1) / Math.max(1, s.n));
  const forceFound = (shift * stiffness) / 1000;
  const forceError = Math.abs(stiffness / 1000) * Math.hypot(shiftError, shift * (kError / stiffness));

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={trapRef}
          className="h-[260px] w-full cursor-move touch-none sm:h-[300px]"
          role="img"
          aria-label="A bead jiggling in an optical trap. Drag to move the trap."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            setCollecting(false);
            place(e);
          }}
          onPointerMove={(e) => {
            if (dragging) place(e);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        />
        <div className="grid md:grid-cols-2">
          <canvas ref={histRef} className="h-[230px] w-full" role="img" aria-label="Histogram of the bead’s distance from the centre, with Boltzmann’s prediction." />
          <canvas ref={spectrumRef} className="h-[230px] w-full" role="img" aria-label="Power spectrum of the bead’s motion, with the Lorentzian." />
        </div>
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={advance} onReset={() => restart(setup)} resetLabel="Measure afresh">
          <ActionButton
            primary
            disabled={collecting || s.n >= ENOUGH}
            onClick={() => {
              target.current = Math.min(ENOUGH, s.n + 100_000);
              setCollecting(true);
            }}
          >
            Take 100,000 readings
          </ActionButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Stiffness of the trap (laser power)" value={setup.logK} displayValue={`${sig(p.k, 2)} pN/µm`} min={0.3} max={1.8} step={0.1} onValueChange={(logK) => change({ logK })} />
          <LabeledSlider label="Speed of the flow" value={setup.flow} displayValue={`${setup.flow} µm/s`} min={0} max={100} step={5} onValueChange={(flow) => change({ flow })} tone="cyan" />
          <LabeledSlider label="Radius of the bead" value={setup.radius} displayValue={`${fixed(setup.radius, 2)} µm`} min={0.25} max={1} step={0.05} onValueChange={(radius) => change({ radius })} tone="amber" />
          <LabeledSlider label="Temperature" value={setup.celsius} displayValue={`${setup.celsius} °C`} min={5} max={60} onValueChange={(celsius) => change({ celsius })} tone="rose" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(variance) ? `${fixed(Math.sqrt(variance), 1)} nm` : '—'} label={`spread of the bead; √(kT/κ) = ${fixed(Math.sqrt(p.variance), 1)} nm`} />
          <DemoStat value={Number.isFinite(stiffness) ? `${sig(stiffness, 3)} ± ${sig(kError, 1)} pN/µm` : '—'} label={`stiffness found from it: kT/⟨x²⟩ (set to ${sig(p.k, 2)})`} tone="rose" />
          <DemoStat value={Number.isFinite(forceFound) ? `${fixed(forceFound, 2)} ± ${fixed(forceError, 2)} pN` : '—'} label={`force of the flow, from how far the bead is pushed; Stokes 6πηav = ${fixed(p.force, 2)} pN`} tone="cyan" />
          <DemoStat value={durationText(p.tau)} label={`time to fall back to the centre, ζ/κ; ${s.n.toLocaleString('en-US')} readings`} />
        </div>
        <DemoCallout>
          {dragging
            ? 'Drag the trap and the bead follows, always a little behind and never still. Readings wait until you let go.'
            : setup.flow > 0
              ? 'Now the trap is a force gauge. Its stiffness was found from nothing but the jiggling, so the push of the flow comes out in piconewtons. The pull of a single molecular motor has been measured like this.'
              : 'A spring and a thermometer: each axis of the trap holds an average of ½kT, so the spread tells you the stiffness. Drag the trap, then switch on a flow and weigh it.'}
        </DemoCallout>
        <Legend>
          <Key colour={GRAIN}>the bead’s centre (its size not to scale)</Key>
          <Key colour={INK.pressure}>the trap</Key>
          <Key colour={INK.measured}>measured</Key>
          <Key colour={INK.exact} dashed>
            <span>
              Boltzmann e<sup>−κx²/2kT</sup>; predicted spectrum
            </span>
          </Key>
        </Legend>
        <DemoNote>
          Real sizes: a bead in water, with the inertia of the bead left out (it is forgotten in under a microsecond) and exact steps of the trapped motion. The rings are one, two and three times √(kT/κ). Readings are taken eight times in each ζ/κ; below the corner the bead
          feels the trap; above it the bead wanders freely and the power falls as 1/f². The trap is taken to be a perfect spring however far the bead is pushed; real ones give out after a few hundred nanometres. The prediction includes the slight upturn at the highest frequencies that comes of seeing the motion only at intervals.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
