'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { powerLaw } from '@/lib/thermo/ising';
import { EXPONENTS } from '@/lib/thermo/criticality';
import { type Percolation, THRESHOLDS, spanningThreshold } from '@/lib/thermo/percolation';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { plusMinus } from '../Ising/shared';
import { drawPower } from './shared';

/** The chance of a way across, sharpening into a step as the square grows. */

const SIZES = [8, 16, 32, 64, 128];
const COLOURS = [INK.energy, INK.cold, INK.entropy, INK.work, INK.hot];
const TRIALS = 2000;
const HALF = 0.16;
const MARGIN = { left: 54, right: 14, top: 14, bottom: 38 };
const KINDS: { value: Percolation; label: string }[] = [
  { value: 'square-site', label: 'Sites of a square lattice' },
  { value: 'square-bond', label: 'Bonds of a square lattice' },
  { value: 'triangular-site', label: 'Sites with six neighbours' },
];

interface Data {
  kind: Percolation;
  seed: number;
  rng: ReturnType<typeof makeRng>;
  found: number[][];
  next: number;
}

const fresh = (kind: Percolation, seed: number): Data => ({ kind, seed, rng: makeRng(seed), found: SIZES.map(() => []), next: 0 });

function spread(values: readonly number[]): { mean: number; sd: number } {
  const n = values.length;
  let mean = 0;
  for (const v of values) mean += v / n;
  let sum = 0;
  for (const v of values) sum += (v - mean) ** 2;
  return { mean, sd: n > 1 ? Math.sqrt(sum / (n - 1)) : NaN };
}

export function EdgePanel() {
  const [kind, setKind] = useState<Percolation>('square-site');
  const [p, setP] = useState(0.56);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const data = useRef<Data | null>(null);
  if (data.current?.kind !== kind) data.current = fresh(kind, (data.current?.seed ?? 3) + 1);
  const d = data.current;
  const n = d.found[SIZES.length - 1].length;
  useChunkedLoop(
    (budget) => {
      const now = data.current as Data;
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        if (now.next === 0 && now.found[SIZES.length - 1].length >= TRIALS) {
          redraw();
          return false;
        }
        now.found[now.next].push(spanningThreshold(now.kind, SIZES[now.next], now.rng));
        now.next = (now.next + 1) % SIZES.length;
      }
      redraw();
      return true;
    },
    running && visible && n < TRIALS,
    { budgetMs: 8 },
  );

  const pc = THRESHOLDS[kind];
  const xRange: [number, number] = [pc - HALF, pc + HALF];
  const here = clamp(p, xRange[0], xRange[1]);
  const below = (values: readonly number[], q: number) => {
    let count = 0;
    for (const v of values) if (v < q) count++;
    return values.length ? count / values.length : NaN;
  };
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, xRange, [0, 1.03], MARGIN);
      const ticks = [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75].filter((v) => v >= xRange[0] && v <= xRange[1]);
      drawAxes(ctx, plot, w < 420 ? ticks.filter((_, i) => i % 2 === 1) : ticks, [0, 0.25, 0.5, 0.75, 1], { xLabel: kind === 'square-bond' ? 'share of bonds open, p (drag)' : 'share of sites open, p (drag)', yLabel: 'chance of a way across', fmtX: (v) => fixed(v, 2), fmtY: (v) => fixed(v, 2) });
      line(ctx, plot.x(pc), plot.top, plot.x(pc), plot.top + plot.height, INK.exact, 1.25, [3, 4]);
      label(ctx, `p_c = ${kind === 'square-site' ? '0.5927' : '½'}`, plot.x(pc) + 5, plot.top + plot.height - 12, INK.exact, 'left', SMALL);
      d.found.forEach((values, k) => {
        if (values.length < 2) return;
        // The share of squares whose threshold is below p, at 200 values of p.
        const sorted = values.slice().sort((a, b) => a - b);
        const pts: [number, number][] = [];
        let i = 0;
        for (let j = 0; j <= 200; j++) {
          const q = xRange[0] + (2 * HALF * j) / 200;
          while (i < sorted.length && sorted[i] < q) i++;
          pts.push([q, i / sorted.length]);
        }
        drawCurve(ctx, plot, pts, COLOURS[k], 2);
      });
      line(ctx, plot.x(here), plot.top, plot.x(here), plot.top + plot.height, INK.accent, 2);
    },
    [tick, kind, here],
  );
  const drag = useDrag((px) => {
    const el = ref.current;
    if (el) setP(clamp(Number(makePlot(el.clientWidth, el.clientHeight, xRange, [0, 1], MARGIN).xInv(px).toFixed(4)), xRange[0], xRange[1]));
  });

  const stats = d.found.map(spread);
  const widths = stats.map((s, k) => ({ value: s.sd, error: s.sd / Math.sqrt(2 * Math.max(1, d.found[k].length)) }));
  const ready = n >= 50;
  // The smallest sizes are still settling into the power law.
  const fit = ready ? powerLaw(SIZES.slice(2), widths.slice(2)) : null;
  const slope = -1 / EXPONENTS.percolation2.nu;
  const widthRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0.8, 2.25], [-2.15, -0.85], MARGIN);
      drawAxes(ctx, plot, SIZES.map(Math.log10), [0.01, 0.02, 0.05, 0.1].map(Math.log10), { xLabel: 'side of the square', yLabel: 'width of the step', fmtX: (v) => fixed(10 ** v, 0), fmtY: (v) => sig(10 ** v, 1) });
      if (!ready) return;
      drawPower(ctx, plot, Math.log10(widths[3].value) - slope * Math.log10(SIZES[3]), slope, 0.8, 2.25);
      widths.forEach((v, k) => errorDot(ctx, plot, Math.log10(SIZES[k]), Math.log10(v.value), v.error / v.value / Math.LN10, COLOURS[k], 4));
    },
    [tick, kind],
  );

  const last = stats[SIZES.length - 1];
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[340px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Chance that open sites join top to bottom, against the share open, at five sizes. Drag the line." {...drag} />
        <canvas ref={widthRef} className="h-[280px] w-full md:h-[340px]" role="img" aria-label="Width of the step against the side of the square, both axes marked by factors." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={KINDS}
            value={kind}
            onValueChange={(v) => {
              setKind(v);
              setP(THRESHOLDS[v] - 0.03);
            }}
            aria-label="What is open or closed"
          />
          <ActionButton onClick={() => setRunning((v) => !v)} disabled={n >= TRIALS}>
            {n >= TRIALS ? 'Finished' : running ? 'Pause' : 'Go on measuring'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              data.current = fresh(kind, d.seed + 1);
              redraw();
            }}
          >
            Measure afresh
          </ActionButton>
        </div>
        <LabeledSlider label="Your line, at p" value={here} displayValue={fixed(here, 4)} min={xRange[0]} max={xRange[1]} step={0.0005} onValueChange={setP} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n ? SIZES.map((_, k) => fixed(100 * below(d.found[k], here), 0)).join(' · ') : '—'} label={`per cent of squares with a way across at your line, sides ${SIZES.join(', ')}`} tone="rose" />
          <DemoStat value={ready ? plusMinus(last.mean, last.sd / Math.sqrt(n)) : '—'} label={`where a way across first opens, on average, at side ${SIZES[SIZES.length - 1]}`} />
          <DemoStat value={kind === 'square-site' ? '0.59275' : '½ exactly'} label={kind === 'square-site' ? 'p_c for an endless lattice: no formula is known' : kind === 'square-bond' ? 'p_c (proved by Kesten, 1980)' : 'p_c for an endless lattice'} tone="teal" />
          <DemoStat value={fit ? plusMinus(fit.exponent.value, fit.exponent.error) : '—'} label="power of the side in the width of the step, sides 32 to 128. Predicted: −1/ν = −3/4" />
        </div>
        <DemoCallout>
          {Math.abs(here - pc) < 0.004
            ? 'Here the curves cross: the chance of a way across a square is about one half, whatever its size. John Cardy worked out the chance for rectangles of any shape in 1992; it does not depend on the lattice.'
            : here < pc
              ? 'To this side of the crossing, the larger the square the less likely a way across. Make it endless and there is none.'
              : 'To this side of the crossing, the larger the square the more likely a way across. Make it endless and there always is one.'}
        </DemoCallout>
        <Legend>
          {SIZES.map((L, k) => (
            <Key key={L} colour={COLOURS[k]}>
              {L} × {L}
            </Key>
          ))}
          <Key colour={INK.exact} dashed>
            <span>
              p<sub>c</sub>, and slope −3/4
            </span>
          </Key>
        </Legend>
        <DemoNote>
          One trial: give every {kind === 'square-bond' ? 'bond' : 'site'} a random number and open them in order until top and bottom are first joined; the number reached is the p at which that square opens. A curve is the share of {n.toLocaleString('en-US')} trials (of {TRIALS.toLocaleString('en-US')}) below p, and the width of a step
          is the standard deviation. Different lattices, different p<sub>c</sub>, the same power.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
