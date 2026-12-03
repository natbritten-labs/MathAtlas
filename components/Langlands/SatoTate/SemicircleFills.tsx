'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { getCurve } from '@/lib/langlands/elliptic';
import {
  CM_LAW,
  SATO_TATE_LAW,
  binCounts,
  ksDistance,
  lawBinMass,
  lawDistance,
  semicircleCdf,
  type AngleAccumulator,
  type TraceLaw,
} from '@/lib/langlands/sato-tate-sampling';
import { INK, MONO, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import {
  CURVE_OPTIONS,
  SECOND_CURVE,
  SECOND_CURVE_SOFT,
  count,
  fixed,
  hasCM,
  percent,
  startAccumulator,
} from './shared';

/**
 * Primes stream in, each dropping its normalised trace x_p = a_p / 2√p into a
 * histogram. Without complex multiplication the histogram fills a semicircle;
 * with it, half the primes pile up at 0 and the rest lean on the walls.
 */

type View = 'x' | 'theta';
type Speed = 'slow' | 'fast' | 'max';

const HEIGHT = 380;
const LIMIT = 200000;
const PREFILL = 1500;
const MARGIN = { left: 46, right: 14, top: 18, bottom: 40 };
const BALL_LIFE = 0.55;
const NONE = 'none';

interface Ball {
  index: number;
  born: number;
}

interface CurveStats {
  label: string;
  n: number;
  reached: number;
  zeroFraction: number;
  ks: number;
  ksOwn: number;
  moments: [number, number, number];
}

function lawOf(curveLabel: string): TraceLaw {
  return hasCM(curveLabel) ? CM_LAW : SATO_TATE_LAW;
}

function statsOf(curveLabel: string, acc: AngleAccumulator): CurveStats {
  const xs = acc.angles.map((a) => a.x);
  const law = lawOf(curveLabel);
  const ks = ksDistance(xs, xs.length, semicircleCdf);
  return {
    label: curveLabel,
    n: acc.count,
    reached: acc.reached,
    zeroFraction: acc.zeroFraction,
    ks,
    ksOwn: law === SATO_TATE_LAW ? ks : ksDistance(xs, xs.length, law.cdf, law.cdfLeft),
    moments: [acc.moment(2), acc.moment(4), acc.moment(6)],
  };
}

function binEdges(view: View, bins: number, b: number): [number, number] {
  const [lo, hi] = view === 'x' ? [-1, 1] : [0, Math.PI];
  return [lo + ((hi - lo) * b) / bins, b === bins - 1 ? hi : lo + ((hi - lo) * (b + 1)) / bins];
}

export function SemicircleFills() {
  const [curveLabel, setCurveLabel] = useState('11a');
  const [second, setSecond] = useState<string>(NONE);
  const [view, setView] = useState<View>('x');
  const [bins, setBins] = useState(41);
  const [speed, setSpeed] = useState<Speed>('fast');
  const [playing, setPlaying] = useState(false);
  const [frame, setFrame] = useState(0);
  const [statTick, setStatTick] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  const [epoch, setEpoch] = useState(0);

  // epoch changes on Reset, which starts the same curve again
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const acc = useMemo(() => startAccumulator(curveLabel, LIMIT, PREFILL), [curveLabel, epoch]);
  // the second curve starts empty and is brought level with the first by the loop below
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const acc2 = useMemo(() => (second === NONE ? null : startAccumulator(second, LIMIT, 0)), [second, epoch]);
  const behind = acc2 !== null && !acc2.isThrough(acc.reached);

  const balls = useRef<Ball[]>([]);
  const lastStat = useRef(0);
  const slowCounter = useRef(0);

  useChunkedLoop(
    (budgetMs) => {
      const now = performance.now();
      if (acc2 && !acc2.isThrough(acc.reached)) {
        // a newly chosen second curve catches up before anything else moves
        acc2.advanceThrough(acc.reached, budgetMs);
      } else if (playing) {
        const before = acc.count;
        if (speed === 'max') acc.advanceFor(acc2 ? budgetMs / 2 : budgetMs);
        else if (speed === 'fast') acc.advanceFor(budgetMs, 12);
        else if (slowCounter.current++ % 4 === 0) acc.advanceFor(budgetMs, 1);
        acc2?.advanceThrough(acc.reached);
        if (speed !== 'max') {
          for (let i = before; i < acc.count; i++) balls.current.push({ index: i, born: now });
        }
      }
      balls.current = balls.current.filter((b) => now - b.born < BALL_LIFE * 1000).slice(-160);
      setFrame((f) => f + 1);
      const caughtUp = !acc2 || acc2.isThrough(acc.reached);
      const more = playing ? !acc.done || !caughtUp : !caughtUp;
      if (now - lastStat.current > 160 || !more) {
        lastStat.current = now;
        setStatTick((t) => t + 1);
      }
      return more;
    },
    playing || behind,
    { budgetMs: 10, onDone: () => setPlaying(false) },
  );

  useEffect(() => {
    if (!playing) {
      balls.current = [];
      setFrame((f) => f + 1);
      setStatTick((t) => t + 1);
    }
  }, [playing]);

  const stats = useMemo(
    () => [statsOf(curveLabel, acc), ...(acc2 && second !== NONE ? [statsOf(second, acc2)] : [])],
    // statTick stands in for the accumulators' contents
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [curveLabel, second, acc, acc2, statTick],
  );

  const anyCM = hasCM(curveLabel) || (second !== NONE && hasCM(second));
  const allCM = hasCM(curveLabel) && (second === NONE || hasCM(second));
  const yMax = view === 'x' ? (anyCM ? 1.5 : 1.0) : anyCM && allCM ? 0.6 : 1.0;
  const xRange: [number, number] = view === 'x' ? [-1, 1] : [0, Math.PI];
  const binWidth = (xRange[1] - xRange[0]) / bins;

  const mainLaw = lawOf(curveLabel);

  const valuesOf = (a: AngleAccumulator) => a.angles.map((v) => (view === 'x' ? v.x : v.theta));

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, xRange, [0, yMax], MARGIN);
      const yTicks: number[] = [];
      for (let t = 0; t <= yMax + 1e-9; t += yMax > 1.2 ? 0.5 : 0.2) yTicks.push(Math.round(t * 10) / 10);
      drawAxes(
        ctx,
        plot,
        view === 'x' ? [-1, -0.5, 0, 0.5, 1] : [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI],
        yTicks,
        {
          xLabel: view === 'x' ? 'x_p = a_p / 2√p' : 'angle θ_p, where a_p = 2√p cos θ_p',
          yLabel: 'density of primes',
          fmtX:
            view === 'x'
              ? (v) => (v < 0 ? `−${Math.abs(v)}` : String(v))
              : (v) => ['0', 'π/4', 'π/2', '3π/4', 'π'][Math.round((4 * v) / Math.PI)],
        },
      );

      const base = plot.y(0);
      const bars = (a: AngleAccumulator, colour: string, soft: string, labelClipped: boolean) => {
        const n = a.count;
        if (n === 0) return [] as number[];
        const counts = binCounts(valuesOf(a), n, xRange[0], xRange[1], bins);
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.fillStyle = soft;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        counts.forEach((c, b) => {
          const density = c / (n * binWidth);
          const x0 = plot.x(xRange[0] + b * binWidth);
          const x1 = plot.x(xRange[0] + (b + 1) * binWidth);
          const top = plot.y(Math.min(density, yMax * 1.05));
          ctx.fillRect(x0, top, x1 - x0, base - top);
          if (b === 0) ctx.moveTo(x0, base);
          ctx.lineTo(x0, top);
          ctx.lineTo(x1, top);
          if (b === bins - 1) ctx.lineTo(x1, base);
        });
        ctx.stroke();
        ctx.restore();
        if (labelClipped) {
          counts.forEach((c, b) => {
            if (c / (n * binWidth) <= yMax) return;
            const mid = plot.x(xRange[0] + (b + 0.5) * binWidth);
            const edge = mid < plot.left + 60 || mid > plot.left + plot.width - 60;
            if (edge) return;
            label(ctx, `↑ ${percent(c / n)} of the primes`, mid + 8, plot.top + 30, colour);
          });
        }
        return counts;
      };

      const counts = bars(acc, INK.galois, INK.galoisSoft, true);
      if (acc2) bars(acc2, SECOND_CURVE, SECOND_CURVE_SOFT, false);

      // the predicted laws
      const drawLaw = (law: TraceLaw, colour: string, dash: number[], widthPx: number) => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 240; i++) {
          const v = xRange[0] + ((xRange[1] - xRange[0]) * i) / 240;
          const d = view === 'x' ? law.density(v) : law.angleDensity(v);
          pts.push([v, Math.min(d, yMax * 2)]);
        }
        drawCurve(ctx, plot, pts, colour, widthPx, dash);
        if (law.atom > 0) {
          const mid = (xRange[0] + xRange[1]) / 2;
          drawCurve(ctx, plot, [[mid, 0], [mid, yMax]], colour, widthPx, dash);
        }
      };
      if (mainLaw === CM_LAW) drawLaw(SATO_TATE_LAW, INK.open, [2, 5], 1.2);
      drawLaw(mainLaw, INK.truth, [7, 5], 2);
      if (second !== NONE && lawOf(second) !== mainLaw) drawLaw(lawOf(second), INK.truth, [2, 4], 1.6);

      // balls in flight
      const now = performance.now();
      const newest = balls.current[balls.current.length - 1];
      for (const ball of balls.current) {
        const a = acc.angles[ball.index];
        if (!a) continue;
        const v = view === 'x' ? a.x : a.theta;
        const b = Math.min(bins - 1, Math.max(0, Math.floor((v - xRange[0]) / binWidth)));
        const density = counts.length ? counts[b] / (acc.count * binWidth) : 0;
        const landing = plot.y(Math.min(density, yMax));
        const t = Math.min(1, (now - ball.born) / (BALL_LIFE * 1000));
        const py = plot.top + (landing - plot.top) * t * t;
        ctx.fillStyle = INK.galois;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(plot.x(v), py, 3, 0, 2 * Math.PI);
        ctx.fill();
        ctx.globalAlpha = 1;
        if (ball === newest && speed === 'slow') {
          const right = plot.x(v) > plot.left + plot.width - 80;
          label(ctx, `p = ${count(a.p)}`, plot.x(v) + (right ? -8 : 8), py, INK.galois, right ? 'right' : 'left', MONO);
        }
      }

      // the bin under the pointer
      if (hover !== null && hover < bins && counts.length) {
        const x0 = plot.x(xRange[0] + hover * binWidth);
        const x1 = plot.x(xRange[0] + (hover + 1) * binWidth);
        ctx.fillStyle = INK.accentSoft;
        ctx.fillRect(x0, plot.top, x1 - x0, plot.height);
      }

      // legend
      let ly = plot.top + 12;
      const legend = (text: string, colour: string) => {
        label(ctx, text, plot.left + 8, ly, colour);
        ly += 16;
      };
      legend(`${curveLabel}: ${count(acc.count)} primes`, INK.galois);
      if (acc2 && second !== NONE) legend(`${second}: ${count(acc2.count)} primes`, SECOND_CURVE);
      legend(
        mainLaw === CM_LAW
          ? 'dashed: the CM law'
          : view === 'x'
            ? 'dashed: (2/π)√(1 − x²)'
            : 'dashed: (2/π) sin² θ',
        INK.truth,
      );
    },
    [frame, acc, acc2, view, bins, hover, curveLabel, second, yMax, speed, mainLaw],
  );

  const onHover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, HEIGHT, xRange, [0, yMax], MARGIN);
    const v = plot.xInv(px);
    if (v < xRange[0] || v > xRange[1]) setHover(null);
    else setHover(Math.min(bins - 1, Math.floor((v - xRange[0]) / binWidth)));
  };

  const reset = (nextCurve = curveLabel) => {
    setPlaying(false);
    setHover(null);
    if (nextCurve === second) setSecond(NONE);
    setCurveLabel(nextCurve);
    setEpoch((e) => e + 1);
  };

  const main = stats[0];
  const hoverInfo = useMemo(() => {
    if (hover === null || hover >= bins || !acc.count) return null;
    const [lo, hi] = binEdges(view, bins, hover);
    const counts = binCounts(valuesOf(acc), acc.count, xRange[0], xRange[1], bins);
    return { lo, hi, share: counts[hover] / acc.count, predicted: lawBinMass(mainLaw, view, lo, hi) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hover, bins, view, acc, statTick, mainLaw]);

  const lawRows: { law: TraceLaw; ks: number }[] = [{ law: SATO_TATE_LAW, ks: 0 }];
  if (anyCM) lawRows.push({ law: CM_LAW, ks: lawDistance(CM_LAW, SATO_TATE_LAW) });

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair touch-none"
        style={{ height: HEIGHT }}
        aria-label="A histogram of the normalised traces of Frobenius of the chosen elliptic curve, one for each prime, with the predicted density drawn over it as a dashed curve"
        onPointerDown={onHover}
        onPointerMove={onHover}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Curve</span>
          <OptionGroup
            aria-label="Elliptic curve"
            value={curveLabel}
            onValueChange={(v) => reset(v)}
            options={CURVE_OPTIONS.map((o) => ({ ...o, tone: 'amber' as const }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Compare with</span>
          <OptionGroup
            aria-label="Second curve to compare"
            value={second}
            onValueChange={setSecond}
            options={[
              { value: NONE, label: 'nothing' },
              ...CURVE_OPTIONS.filter((o) => o.value !== curveLabel).map((o) => ({ ...o, tone: 'fuchsia' as const })),
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (acc.done) return;
              setPlaying(!playing);
            }}
            disabled={acc.done}
          >
            {playing ? 'Pause' : acc.done ? 'All primes used' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => reset()}>Reset</ActionButton>
          <OptionGroup<Speed>
            aria-label="Speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 'slow', label: 'Slow' },
              { value: 'fast', label: 'Fast' },
              { value: 'max', label: 'Flat out' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Plot</span>
            <OptionGroup<View>
              aria-label="Quantity plotted"
              value={view}
              onValueChange={(v) => {
                setHover(null);
                setView(v);
              }}
              options={[
                { value: 'x', label: 'x = cos θ' },
                { value: 'theta', label: 'the angle θ' },
              ]}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Bins</span>
            <OptionGroup<number>
              aria-label="Number of histogram bins"
              value={bins}
              onValueChange={(v) => {
                setHover(null);
                setBins(v);
              }}
              options={[
                { value: 21, label: '21' },
                { value: 41, label: '41' },
                { value: 81, label: '81' },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full whitespace-nowrap text-right font-mono text-xs tabular-nums">
            <thead className="font-sans text-muted-foreground">
              <tr className="border-b">
                <th className="px-3 py-1.5 text-left font-medium">Curve</th>
                <th className="px-3 py-1.5 font-medium">primes used</th>
                <th className="px-3 py-1.5 font-medium">
                  with a<sub>p</sub> = 0
                </th>
                <th className="px-3 py-1.5 font-medium">distance to semicircle</th>
                <th className="px-3 py-1.5 font-medium">2nd moment</th>
                <th className="px-3 py-1.5 font-medium">4th moment</th>
                <th className="px-3 py-1.5 font-medium">6th moment</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s, i) => (
                <tr key={s.label} className="border-b">
                  <td className={`px-3 py-1 text-left font-bold ${i === 0 ? 'text-amber-400' : 'text-fuchsia-400'}`}>
                    {s.label}
                    <span className="font-normal text-muted-foreground"> to p = {count(s.reached)}</span>
                  </td>
                  <td className="px-3 py-1">{count(s.n)}</td>
                  <td className="px-3 py-1">{percent(s.zeroFraction)}</td>
                  <td className="px-3 py-1">{fixed(s.ks, 4)}</td>
                  {s.moments.map((m, k) => (
                    <td key={k} className="px-3 py-1">
                      {fixed(m, 3)}
                    </td>
                  ))}
                </tr>
              ))}
              {lawRows.map(({ law, ks }) => (
                <tr key={law.name} className="border-b text-slate-300 last:border-b-0">
                  <td className="px-3 py-1 text-left font-sans">{law.name} (the limit)</td>
                  <td className="px-3 py-1">∞</td>
                  <td className="px-3 py-1">{percent(law.atom, 0)}</td>
                  <td className="px-3 py-1">{ks === 0 ? '0' : fixed(ks, 2)}</td>
                  {[2, 4, 6].map((k) => (
                    <td key={k} className="px-3 py-1">
                      {law.moment(k)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {main && (
          <DemoCallout tone={mainLaw === CM_LAW ? 'amber' : 'emerald'}>
            {hoverInfo ? (
              <>
                The highlighted bin, {view === 'x' ? 'x' : 'θ'} from {fixed(hoverInfo.lo, 2)} to {fixed(hoverInfo.hi, 2)}
                , holds <span className="font-mono">{percent(hoverInfo.share, 2)}</span> of the primes of {curveLabel} so
                far. The {mainLaw === CM_LAW ? 'CM law' : 'Sato–Tate law'} gives it{' '}
                <span className="font-mono">{percent(hoverInfo.predicted, 2)}</span>.
              </>
            ) : mainLaw === CM_LAW ? (
              <>
                {curveLabel} has complex multiplication, and the semicircle fails: {percent(main.zeroFraction)} of its
                primes have a<sub>p</sub> = 0 exactly, and the distance to the semicircle is stuck near{' '}
                <span className="font-mono">0.25</span>. It follows a different law (dashed), and the distance to that
                one is <span className="font-mono">{fixed(main.ksOwn, 4)}</span> and shrinking.
              </>
            ) : (
              <>
                After {count(main.n)} primes, the running total of the histogram of {curveLabel} is never more than{' '}
                <span className="font-mono">{fixed(main.ks, 4)}</span> away from the semicircle’s. Press
                Play: more primes make that number smaller, slowly.
              </>
            )}
          </DemoCallout>
        )}
        <DemoNote>
          Amber: one ball per prime p for the chosen curve{' '}
          <span className="font-mono">{getCurve(curveLabel).equation}</span>, dropped at the value of a<sub>p</sub>/2√p,
          where a<sub>p</sub> = p + 1 − (number of points modulo p) is counted afresh for every prime. Magenta: the
          second curve, if one is chosen. Dashed white: the predicted density, a formula that knows nothing about the
          curve. The distance is the Kolmogorov–Smirnov distance: the largest gap between the fraction of primes
          whose value is at most x and the area of the semicircle to the left of x. The k-th moment is the average of
          the k-th power of a<sub>p</sub>/√p. Primes run up to {count(LIMIT)}; move the pointer over the chart to
          read off one bin.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
