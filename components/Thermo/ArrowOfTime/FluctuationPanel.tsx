'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { createFluctuations, log10Recurrence, meanAndError, tickFluctuations, urnMean } from '@/lib/thermo/reversal';
import { line, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { powerText, useRedraw } from './shared';

/** Urns left alone for ever: what comes before and after every large fluctuation, averaged. */

const SIZES = [
  { value: 20, label: '20 balls' },
  { value: 50, label: '50' },
  { value: 100, label: '100' },
  { value: 200, label: '200' },
];
type View = 'both' | 'after';
const VIEWS: { value: View; label: string }[] = [
  { value: 'both', label: 'Before and after' },
  { value: 'after', label: 'After only' },
];
const MAX_TICKS_PER_FRAME = 120_000;

const levelOf = (n: number, sigmas: number) => Math.min(n, Math.round(n / 2 + (sigmas * Math.sqrt(n)) / 2));

export function FluctuationPanel() {
  const [n, setN] = useState(100);
  const [sigmas, setSigmas] = useState(3);
  const [view, setView] = useState<View>('both');
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const seed = useRef(31);
  const ref = useRef<ReturnType<typeof createFluctuations> | null>(null);
  ref.current ??= createFluctuations(n, levelOf(n, sigmas), seed.current);
  const f = ref.current;

  const rebuild = (over: Partial<{ n: number; sigmas: number }> = {}) => {
    const next = { n, sigmas, ...over };
    seed.current++;
    ref.current = createFluctuations(next.n, levelOf(next.n, next.sigmas), seed.current);
    setRunning(true);
    redraw();
  };
  const advance = (_: number, ticks = MAX_TICKS_PER_FRAME) => {
    const sim = ref.current;
    if (!sim) return;
    const deadline = performance.now() + 7;
    for (let k = 0; k < ticks && performance.now() < deadline; k += 500) for (let j = 0; j < 500; j++) tickFluctuations(sim);
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const lags = f.reach / f.stride;
  const [difference, error] = meanAndError(f.batches);
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const x0 = view === 'both' ? -f.reach : 0;
      const spread = Math.sqrt(n) / 2;
      const y0 = Math.max(0, n / 2 - 2.5 * spread);
      const y1 = Math.min(n, f.level + 1.2 * spread);
      const plot = makePlot(w, h, [x0, f.reach], [y0, y1], { left: 54, right: 22, top: 16, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(x0, f.reach, 4), niceTicks(y0, y1, 4), { xLabel: 'ticks before (−) and after (+) the visit', yLabel: 'balls in the first urn', fmtX: (v) => fixed(v, 0), fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(n / 2), plot.left + plot.width, plot.y(n / 2), INK.muted, 1, [3, 4]);
      const at = (k: number) => (k - lags) * f.stride;
      if (f.latest) drawCurve(ctx, plot, Array.from(f.latest, (v, k) => [at(k), v] as [number, number]).filter(([x]) => x >= x0), 'rgba(163, 230, 53, 0.6)', 1.25);
      const predicted: [number, number][] = [];
      for (let k = 0; k <= 2 * lags; k++) if (at(k) >= x0) predicted.push([at(k), urnMean(n, f.level, Math.abs(at(k)))]);
      if (f.count > 0) drawCurve(ctx, plot, Array.from(f.sum, (v, k) => [at(k), v / f.count] as [number, number]).filter(([x]) => x >= x0), INK.measured, 3);
      drawCurve(ctx, plot, predicted, INK.exact, 2, [6, 5]);
      disc(ctx, plot.x(0), plot.y(f.level), 5, INK.accent);
      if (f.count === 0) label(ctx, `waiting for the count to reach ${f.level}…`, plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [tick, n, sigmas, view],
  );

  return (
    <div ref={watch}>
      <canvas ref={chartRef} className="h-[300px] w-full sm:h-[360px]" role="img" aria-label={`Average course of the count before and after every visit to ${f.level} of ${n}, from ${f.count} visits.`} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0, 2000)} onReset={() => rebuild()} resetLabel="Start again" />
          <OptionGroup
            options={SIZES}
            value={n}
            onValueChange={(value) => {
              setN(value);
              rebuild({ n: value });
            }}
            aria-label="Number of balls"
          />
          <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What to show" />
        </div>
        <LabeledSlider
          label="How rare a fluctuation to wait for, in standard deviations above half"
          value={sigmas}
          displayValue={`${fixed(sigmas, 1)} (${levelOf(n, sigmas)} of ${n} balls)`}
          min={1}
          max={3.6}
          step={0.2}
          onValueChange={(v) => {
            setSigmas(v);
            rebuild({ sigmas: v });
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={f.urns.t.toLocaleString('en-US')} label="ticks so far" />
          <DemoStat value={f.count.toLocaleString('en-US')} label={`visits to ${f.level} averaged`} />
          <DemoStat value={powerText(log10Recurrence(n, f.level), 1)} label="average ticks between visits (exact)" tone="teal" />
          <DemoStat value={Number.isFinite(error) ? `${fixed(difference, 2)} ± ${fixed(error, 2)}` : '—'} label="average count after, less average before, in balls" tone="purple" />
        </div>
        <DemoCallout>
          {view === 'after'
            ? 'Shown only what follows, you would say the count runs down from high to even, like a gas spreading out. Now look at what came before.'
            : 'The two sides match. A large fluctuation climbs out of the crowd just as steeply as it sinks back, so a film of it has no direction. If you find the urns lopsided, the likeliest past is the same as the likeliest future: more even. An arrow needs somebody to have put the balls there.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>average over all visits</Key>
          <Key colour={INK.exact} dashed>
            <span>
              exact: N/2 + (n<sub>0</sub> − N/2)(1 − 2/N)<sup>|t|</sup> from the level n<sub>0</sub>, both ways
            </span>
          </Key>
          <Key colour={INK.other}>the latest visit alone</Key>
          <Key colour={INK.accent}>the moment of the visit</Key>
        </Legend>
        <DemoNote>
          The urns start even and settle before anything is counted. Every tick at which the count equals the chosen level is included, whatever came before
          or after it; choosing only the first visits, say, would build an arrow in by hand. The ± is one standard error, from batches of visits.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
