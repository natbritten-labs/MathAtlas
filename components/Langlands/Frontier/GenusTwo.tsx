'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import { primesUpTo } from '@/lib/langlands/arith';
import { countPointsBase } from '@/lib/langlands/function-fields';
import {
  GENUS_TWO_PRESETS,
  RM_LAW,
  TraceAccumulator,
  USP4_LAW,
  createSquareFieldCounter,
  eulerFactor,
  eulerFactorFromCounts,
  genusTwoBadPrimes,
  histogramCounts,
  lawFor,
  sampleUsp4Angles,
  traceDensity,
  type EulerFactor,
  type SquareFieldCounter,
} from '@/lib/langlands/frontier';
import { INK, MONO, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { PolynomialInT, count, fixed, signed } from './format';

/**
 * The next case after elliptic curves. For a curve y² = (a quintic), count
 * points over F_p and F_(p²), build the 4 × 4 Euler factor and plot its roots;
 * then let the primes run and compare the normalised traces with the trace of
 * a random matrix in USp(4).
 */

type View = 'traces' | 'angles';

const HEIGHT = 320;
const BINS = 41;
/** The prime stepper computes over F_(p²) on the spot, so it stops here. */
const STEPPER_LIMIT = 499;
/** Angle pairs need the count over F_(p²): p² work per prime. */
const ANGLE_LIMIT = 1500;
/** Traces need only the count over F_p. */
const TRACE_LIMIT = 50000;
const PREFILL = 3000;
const HIST_MARGIN = { left: 44, right: 12, top: 16, bottom: 40 };
const RANDOM_SEED = 1967;

interface AnglePoint {
  p: number;
  factor: EulerFactor;
}

interface AngleRun {
  primes: number[];
  next: number;
  counter: SquareFieldCounter | null;
  points: AnglePoint[];
  byPrime: Map<number, EulerFactor>;
}

function startAngleRun(f: readonly number[]): AngleRun {
  const bad = new Set(genusTwoBadPrimes(f));
  return {
    primes: primesUpTo(ANGLE_LIMIT).filter((p) => !bad.has(p)),
    next: 0,
    counter: null,
    points: [],
    byPrime: new Map(),
  };
}

/** The square plot of the two angles: θ₁ across, θ₂ up, both from 0 to π. */
function anglePlot(width: number, height: number) {
  const side = Math.max(60, Math.min(width - 60, height - 54));
  const left = Math.max(40, (width - side) / 2);
  const top = 14;
  return {
    side,
    left,
    top,
    x: (theta: number) => left + (theta / Math.PI) * side,
    y: (theta: number) => top + side - (theta / Math.PI) * side,
  };
}

export function GenusTwo() {
  const [presetId, setPresetId] = useState(GENUS_TWO_PRESETS[0].id);
  const [prime, setPrime] = useState(7);
  const [view, setView] = useState<View>('traces');
  const [playing, setPlaying] = useState(false);
  const [showRandom, setShowRandom] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [tick, setTick] = useState(0);
  const [anglesBusy, setAnglesBusy] = useState(true);

  const preset = GENUS_TWO_PRESETS.find((c) => c.id === presetId) ?? GENUS_TWO_PRESETS[0];
  const law = lawFor(preset);
  const bad = useMemo(() => genusTwoBadPrimes(preset.f), [preset]);
  const stepperPrimes = useMemo(() => primesUpTo(STEPPER_LIMIT).filter((p) => !bad.includes(p)), [bad]);

  // epoch changes on Reset, which starts the same curve again
  const acc = useMemo(() => {
    const a = new TraceAccumulator(preset.f, TRACE_LIMIT);
    a.advanceThrough(PREFILL);
    return a;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, epoch]);

  // a mutable record of the angle pairs found so far; a new one for each curve
  const run = useMemo(() => startAngleRun(preset.f), [preset]);

  const lastPaint = useRef(0);
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const r = run;
      // the angle pairs first, a slice at a time
      while (r.next < r.primes.length && performance.now() - start < budgetMs) {
        const p = r.primes[r.next];
        if (!r.counter) r.counter = createSquareFieldCounter(preset.f, p);
        if (r.counter.step(budgetMs - (performance.now() - start))) break;
        const factor = eulerFactorFromCounts(p, countPointsBase(preset.f, p), r.counter.count);
        r.points.push({ p, factor });
        r.byPrime.set(p, factor);
        r.counter = null;
        r.next++;
      }
      const anglesLeft = r.next < r.primes.length;
      if (!anglesLeft && anglesBusy) setAnglesBusy(false);
      if (playing && !anglesLeft) acc.advanceFor(Math.max(1, budgetMs - (performance.now() - start)));
      const more = anglesLeft || (playing && !acc.done);
      const nowMs = performance.now();
      if (nowMs - lastPaint.current > 90 || !more) {
        lastPaint.current = nowMs;
        setTick((t) => t + 1);
      }
      return more;
    },
    anglesBusy || playing,
    { budgetMs: 9, onDone: () => setPlaying(false) },
  );

  // The Euler factor at the chosen prime: from the run if it is there, otherwise counted now.
  const factor = useMemo(
    () => run.byPrime.get(prime) ?? eulerFactor(preset.f, prime),
    [preset, prime, run],
  );

  const density = useMemo(() => traceDensity(law, BINS), [law]);
  const genericDensity = useMemo(() => (law === USP4_LAW ? null : traceDensity(USP4_LAW, BINS)), [law]);
  const random = useMemo(() => sampleUsp4Angles(300, RANDOM_SEED), []);

  // ----- left: the four roots of L_p(T) -----
  const rootsRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 4;
      const R = Math.min(width, height) / 2 - 34;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - R - 22, cy);
      ctx.lineTo(cx + R + 22, cy);
      ctx.moveTo(cx, cy - R - 22);
      ctx.lineTo(cx, cy + R + 22);
      ctx.stroke();
      ctx.strokeStyle = INK.truth;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);

      const scale = R * Math.sqrt(factor.p);
      const [t1, t2] = factor.angles;
      // the two angles, drawn in the upper half-plane
      [t1, t2].forEach((theta, i) => {
        const colour = INK.galois;
        ctx.strokeStyle = colour;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + R * Math.cos(theta), cy - R * Math.sin(theta));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 20 + 12 * i, -theta, 0);
        ctx.stroke();
        ctx.globalAlpha = 1;
        const mid = theta / 2;
        label(ctx, i === 0 ? 'θ₁' : 'θ₂', cx + (34 + 12 * i) * Math.cos(mid), cy - (34 + 12 * i) * Math.sin(mid), colour, 'center');
      });
      for (const z of factor.roots) {
        const px = cx + z.re * scale;
        const py = cy - z.im * scale;
        disc(ctx, px, py, 6, INK.background);
        disc(ctx, px, py, 4.5, INK.galois);
      }
      label(ctx, `p = ${factor.p}`, 10, 14, INK.text, 'left', MONO);
      label(ctx, 'dashed: |T| = 1/√p', width - 10, 14, INK.truth, 'right');
      label(ctx, 'the four roots of L_p(T)', width / 2, height - 12, INK.galois, 'center');
    },
    [factor],
  );

  // ----- right: many primes -----
  const yMax = law === USP4_LAW ? 0.5 : 0.36;
  const mainRef = useCanvas(
    (ctx, width, height) => {
      if (view === 'traces') {
        const plot = makePlot(width, height, [-4, 4], [0, yMax], HIST_MARGIN);
        drawAxes(ctx, plot, [-4, -2, 0, 2, 4], law === USP4_LAW ? [0, 0.1, 0.2, 0.3, 0.4, 0.5] : [0, 0.1, 0.2, 0.3], {
          xLabel: 'normalised trace t_p = −c₁/√p',
          fmtX: (v) => (v < 0 ? `−${Math.abs(v)}` : String(v)),
        });
        const n = acc.count;
        const width1 = 8 / BINS;
        const counts = histogramCounts(acc.traces, n, -4, 4, BINS);
        const base = plot.y(0);
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.fillStyle = INK.galoisSoft;
        ctx.strokeStyle = INK.galois;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        counts.forEach((c, b) => {
          const d = n ? c / (n * width1) : 0;
          const x0 = plot.x(-4 + b * width1);
          const x1 = plot.x(-4 + (b + 1) * width1);
          const top = plot.y(Math.min(d, yMax * 1.05));
          ctx.fillRect(x0, top, x1 - x0, base - top);
          if (b === 0) ctx.moveTo(x0, base);
          ctx.lineTo(x0, top);
          ctx.lineTo(x1, top);
          if (b === BINS - 1) ctx.lineTo(x1, base);
        });
        ctx.stroke();
        ctx.restore();

        const curve = (values: number[], colour: string, dash: number[], w: number) =>
          drawCurve(
            ctx,
            plot,
            values.map((d, b) => [-4 + (b + 0.5) * width1, d] as [number, number]),
            colour,
            w,
            dash,
          );
        if (genericDensity) curve(genericDensity, INK.open, [2, 5], 1.2);
        curve(density, INK.truth, [7, 5], 2);
        if (law.atom > 0) {
          drawCurve(ctx, plot, [[0, 0], [0, yMax]], INK.truth, 2, [7, 5]);
          label(ctx, `↑ ${(100 * (n ? acc.zeros / n : 0)).toFixed(1)}% at exactly 0`, plot.x(0) + 8, plot.top + 30, INK.galois);
        }
        // the chosen prime
        const px = plot.x(factor.trace);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, base);
        ctx.stroke();
        const right = px > plot.left + plot.width - 70;
        label(ctx, `p = ${factor.p}`, px + (right ? -6 : 6), base - 12, INK.accent, right ? 'right' : 'left', MONO);

        label(ctx, `${count(n)} primes, up to ${count(acc.reached)}`, plot.left + 8, plot.top + 12, INK.galois);
        label(ctx, `dashed: random matrix in ${law.group}`, plot.left + 8, plot.top + (law.atom > 0 ? 48 : 28), INK.truth);
        if (genericDensity) label(ctx, 'dotted: USp(4), for contrast', plot.left + 8, plot.top + 64, INK.open);
        return;
      }

      // the two angles
      const sq = anglePlot(width, height);
      const cells = 44;
      const step = Math.PI / cells;
      let peak = 0;
      for (let i = 0; i < cells; i++) for (let j = i; j < cells; j++) peak = Math.max(peak, law.density((i + 0.5) * step, (j + 0.5) * step));
      const cell = sq.side / cells;
      for (let i = 0; i < cells; i++) {
        for (let j = i; j < cells; j++) {
          const d = law.density((i + 0.5) * step, (j + 0.5) * step) / peak;
          if (d < 0.02) continue;
          ctx.fillStyle = `rgba(226, 232, 240, ${(0.34 * d).toFixed(3)})`;
          ctx.fillRect(sq.left + i * cell, sq.top + sq.side - (j + 1) * cell, cell + 0.5, cell + 0.5);
        }
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(sq.left, sq.top, sq.side, sq.side);
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(sq.x(0), sq.y(0));
      ctx.lineTo(sq.x(Math.PI), sq.y(Math.PI));
      ctx.stroke();
      if (law.atom > 0) {
        ctx.strokeStyle = INK.truth;
        ctx.setLineDash([7, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sq.x(0), sq.y(Math.PI));
        ctx.lineTo(sq.x(Math.PI / 2), sq.y(Math.PI / 2));
        ctx.stroke();
        ctx.setLineDash([]);
      }
      for (const [v, text] of [[0, '0'], [Math.PI / 2, 'π/2'], [Math.PI, 'π']] as [number, string][]) {
        label(ctx, text, sq.x(v), sq.top + sq.side + 12, INK.dim, 'center');
        label(ctx, text, sq.left - 8, sq.y(v), INK.dim, 'right');
      }
      label(ctx, 'smaller angle θ₁', sq.left + sq.side / 2, sq.top + sq.side + 30, INK.text, 'center');
      ctx.save();
      ctx.translate(sq.left - 30, sq.top + sq.side / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'larger angle θ₂', 0, 0, INK.text, 'center');
      ctx.restore();

      const points = run.points;
      if (showRandom && law === USP4_LAW) {
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 1;
        const shown = Math.min(points.length, random.length / 2);
        for (let i = 0; i < shown; i++) {
          ctx.beginPath();
          ctx.arc(sq.x(random[2 * i]), sq.y(random[2 * i + 1]), 2.5, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      for (const pt of points) disc(ctx, sq.x(pt.factor.angles[0]), sq.y(pt.factor.angles[1]), 2.6, INK.galois);
      const sx = sq.x(factor.angles[0]);
      const sy = sq.y(factor.angles[1]);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, 2 * Math.PI);
      ctx.stroke();
      disc(ctx, sx, sy, 3, INK.accent);

      // legend, in the empty half of the square
      const lx = sq.left + sq.side - 6;
      let ly = sq.top + sq.side - 12;
      const legend = (text: string, colour: string) => {
        label(ctx, text, lx, ly, colour, 'right');
        ly -= 16;
      };
      if (showRandom && law === USP4_LAW) legend('rings: random matrices', INK.truth);
      legend(`shading: ${law.group}`, INK.truth);
      legend(`p = ${factor.p}`, INK.accent);
      legend(`${points.length} primes, up to ${points.length ? points[points.length - 1].p : 0}`, INK.galois);
    },
    [view, tick, acc, run, factor, law, density, genericDensity, showRandom, yMax],
  );

  const pickPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (view !== 'angles') return;
    const [px, py] = pointerPos(e);
    const sq = anglePlot(e.currentTarget.clientWidth, HEIGHT);
    let best: AnglePoint | null = null;
    let bestDistance = 22;
    for (const pt of run.points) {
      const d = Math.hypot(sq.x(pt.factor.angles[0]) - px, sq.y(pt.factor.angles[1]) - py);
      if (d < bestDistance) {
        bestDistance = d;
        best = pt;
      }
    }
    if (best) setPrime(best.p);
  };

  const choosePreset = (id: string) => {
    const next = GENUS_TWO_PRESETS.find((c) => c.id === id) ?? GENUS_TWO_PRESETS[0];
    setPlaying(false);
    setPresetId(id);
    setAnglesBusy(true);
    // 7 is a good prime for every preset; a prime beyond the stepper would be slow to count on the spot
    if (prime > STEPPER_LIMIT || genusTwoBadPrimes(next.f).includes(prime)) setPrime(7);
  };

  const stepperIndex = stepperPrimes.indexOf(prime);
  const stepPrime = (delta: number) => {
    // from a prime picked off the scatter beyond the stepper's range, step back into it
    const from = stepperIndex >= 0 ? stepperIndex : stepperPrimes.length - (delta > 0 ? 1 : 0);
    const next = Math.max(0, Math.min(stepperPrimes.length - 1, from + delta));
    setPrime(stepperPrimes[next]);
  };

  const moments: [number, number, number] = [acc.moment(2), acc.moment(4), acc.moment(6)];
  const zeroShare = acc.count ? acc.zeros / acc.count : 0;
  const total = run.primes.length;
  const anglesDone = run.points.length;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <canvas
          ref={rootsRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          aria-label="The complex plane with a dashed circle of radius one over the square root of p and the four roots of the Euler factor on it, in two conjugate pairs"
        />
        <canvas
          ref={mainRef}
          className={`block w-full border-t lg:border-l lg:border-t-0 ${view === 'angles' ? 'cursor-pointer' : ''}`}
          style={{ height: HEIGHT }}
          aria-label={
            view === 'traces'
              ? 'A histogram of the normalised traces of Frobenius of the chosen genus 2 curve over many primes, with the predicted density drawn as a dashed curve'
              : 'A scatter plot of the two Frobenius angles of the chosen genus 2 curve for each prime, over a shaded map of the predicted density'
          }
          onPointerDown={pickPoint}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Curve</span>
          <OptionGroup
            aria-label="Genus 2 curve"
            value={presetId}
            onValueChange={choosePreset}
            options={GENUS_TWO_PRESETS.map((c) => ({ value: c.id, label: c.label, tone: 'amber' as const }))}
          />
        </div>

        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <div className="flex items-center gap-2">
            <ActionButton onClick={() => stepPrime(-1)} disabled={stepperIndex === 0} aria-label="Previous prime">
              ‹ Prime
            </ActionButton>
            <ActionButton
              onClick={() => stepPrime(1)}
              disabled={stepperIndex === stepperPrimes.length - 1}
              aria-label="Next prime"
            >
              Prime ›
            </ActionButton>
          </div>
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Prime p"
            value={stepperIndex >= 0 ? stepperIndex : stepperPrimes.length - 1}
            displayValue={`p = ${prime}`}
            min={0}
            max={stepperPrimes.length - 1}
            onValueChange={(i) => setPrime(stepperPrimes[Math.round(i)])}
          />
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          <DemoStat tone="amber" value={signed(factor.n1)} label={<>N₁: points over F<sub>p</sub></>} />
          <DemoStat tone="amber" value={signed(factor.n2)} label={<>N₂: points over F<sub>p²</sub></>} />
          <DemoStat tone="amber" value={signed(factor.c1)} label="c₁ = N₁ − p − 1" />
          <DemoStat tone="amber" value={signed(factor.c2)} label="c₂ = (N₂ − p² − 1 + c₁²)/2" />
          <DemoStat tone="amber" value={fixed(factor.angles[0], 3)} label="θ₁ (radians)" />
          <DemoStat tone="amber" value={fixed(factor.angles[1], 3)} label="θ₂ (radians)" />
          <DemoStat tone="amber" value={fixed(factor.trace, 3)} label={<>t<sub>p</sub> = 2cos θ₁ + 2cos θ₂</>} />
          <DemoStat
            tone="emerald"
            value={fixed(Math.max(...factor.roots.map((z) => Math.hypot(z.re, z.im))) * Math.sqrt(factor.p), 6)}
            label="largest |root| × √p"
          />
        </div>
        <div className="overflow-x-auto rounded-lg border bg-muted/30 px-3 py-2 text-sm">
          <span className="whitespace-nowrap">
            L<sub>{prime}</sub>(T) = <PolynomialInT coefficients={factor.poly} />
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<View>
            aria-label="What the right-hand chart shows"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'traces', label: 'Histogram of traces' },
              { value: 'angles', label: 'The two angles' },
            ]}
          />
          <ActionButton
            primary
            disabled={acc.done}
            onClick={() => {
              if (!playing) setView('traces');
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : acc.done ? 'All primes used' : 'Play more primes'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setEpoch((e) => e + 1);
            }}
          >
            Reset
          </ActionButton>
          {view === 'angles' && law === USP4_LAW && (
            <ToggleButton pressed={showRandom} onPressedChange={setShowRandom}>
              Show random matrices
            </ToggleButton>
          )}
          {anglesBusy && (
            <span className="text-xs text-muted-foreground">
              Counting over F<sub>p²</sub>: {anglesDone} of {total} primes
            </span>
          )}
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full whitespace-nowrap text-right font-mono text-xs tabular-nums">
            <thead className="font-sans text-muted-foreground">
              <tr className="border-b">
                <th className="px-3 py-1.5 text-left font-medium">Average of</th>
                <th className="px-3 py-1.5 font-medium">
                  t<sub>p</sub>
                  <sup>2</sup>
                </th>
                <th className="px-3 py-1.5 font-medium">
                  t<sub>p</sub>
                  <sup>4</sup>
                </th>
                <th className="px-3 py-1.5 font-medium">
                  t<sub>p</sub>
                  <sup>6</sup>
                </th>
                <th className="px-3 py-1.5 font-medium">
                  share with t<sub>p</sub> = 0
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="px-3 py-1 text-left font-sans font-bold text-amber-400">
                  this curve, {count(acc.count)} primes
                </td>
                {moments.map((m, i) => (
                  <td key={i} className="px-3 py-1">
                    {fixed(m, 3)}
                  </td>
                ))}
                <td className="px-3 py-1">{(100 * zeroShare).toFixed(1)}%</td>
              </tr>
              <tr className={`text-slate-300 ${law === USP4_LAW ? '' : 'border-b'}`}>
                <td className="px-3 py-1 text-left font-sans">random matrix in {law.group}</td>
                {law.moments.slice(0, 3).map((m, i) => (
                  <td key={i} className="px-3 py-1">
                    {m}
                  </td>
                ))}
                <td className="px-3 py-1">{100 * law.atom}%</td>
              </tr>
              {law !== USP4_LAW && (
                <tr className="text-slate-500">
                  <td className="px-3 py-1 text-left font-sans">random matrix in USp(4), for contrast</td>
                  {USP4_LAW.moments.slice(0, 3).map((m, i) => (
                    <td key={i} className="px-3 py-1">
                      {m}
                    </td>
                  ))}
                  <td className="px-3 py-1">0%</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {law === RM_LAW ? (
          <DemoCallout tone="amber">
            This curve is not typical. It belongs to a family whose Jacobians have an extra symmetry, real
            multiplication by (1 + √5)/2, and its traces follow a different law: t<sub>p</sub> is exactly 0 at{' '}
            <span className="font-mono">{(100 * zeroShare).toFixed(1)}%</span> of the primes so far (those with p ≡ ±2
            mod 5), and the fourth moment heads for 5, not 3. The extra symmetry shrinks the group from USp(4) to a
            smaller one.
          </DemoCallout>
        ) : (
          <DemoCallout tone="emerald">
            After {count(acc.count)} primes the averages of t<sub>p</sub>
            <sup>2</sup>, t<sub>p</sub>
            <sup>4</sup> and t<sub>p</sub>
            <sup>6</sup> are <span className="font-mono">{fixed(moments[0], 2)}</span>,{' '}
            <span className="font-mono">{fixed(moments[1], 2)}</span> and{' '}
            <span className="font-mono">{fixed(moments[2], 2)}</span>, against 1, 3 and 14 for a random matrix in
            USp(4). This is numerical evidence. That the traces of this curve follow the USp(4) law is the generalised
            Sato–Tate conjecture, and it is not proved.
          </DemoCallout>
        )}
        <DemoNote>
          Amber: computed from the curve by counting points, with one point at infinity. Left, the four roots of the
          Euler factor L<sub>p</sub>(T) = 1 + c₁T + c₂T² + pc₁T³ + p²T⁴; that they sit on the dashed circle is
          Weil’s theorem, and the two angles θ₁ ≤ θ₂ pin down a conjugacy class in the compact symplectic group
          USp(4). Right, either a histogram of t<sub>p</sub> over all good primes up to {count(TRACE_LIMIT)} (Play
          adds more), or the pair of angles for each good prime up to {count(ANGLE_LIMIT)}; tap a dot to send that
          prime to the left-hand panel. Dashed white and the pale shading: the prediction from random matrices,
          which knows nothing about the curve. Violet marks the prime in hand. Primes that are bad for this model (
          {bad.join(', ')}) are skipped. There is no sky-blue automorphic side here: this page does not compute the
          Siegel modular forms that should match.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
