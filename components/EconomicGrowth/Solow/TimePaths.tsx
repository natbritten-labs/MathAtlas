'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { DEFAULT_SOLOW, consumptionFallCause, simulateSolow, steadyStateC, steadyStateK } from '@/lib/economic-growth/solow';
import { ECON, PART, TINY_FONT, drawScreenText, frame, legend, line, pct, vMarker } from '../shared/chart';
import { legendSpace } from '../Compounding/legendSpace';

/**
 * An economy at its steady state changes policy in year 20: a new saving
 * rate, or faster population growth. The top panel shows log output (or
 * consumption) per worker against the old path; the bottom panel shows the
 * growth rate, which spurts and then returns to the rate of technology.
 */

const HEIGHT = 420;
const SHOCK = 20;
const T = 150;
type Show = 'output' | 'consumption';

export function TimePaths() {
  const [s1, setS1] = useState(0.35);
  const [n1, setN1] = useState(1);
  const [show, setShow] = useState<Show>('output');
  const base = DEFAULT_SOLOW;
  const k0 = steadyStateK(base);
  const rows = useMemo(() => simulateSolow(base, k0, T, (t) => (t >= SHOCK ? { s: s1, n: n1 / 100 } : {}), 0.25), [base, k0, s1, n1]);
  const baseline = useMemo(() => simulateSolow(base, k0, T, () => ({}), 0.25), [base, k0]);

  const value = (r: (typeof rows)[number]) => (show === 'output' ? r.logYPerWorker : r.logYPerWorker + Math.log(1 - r.s));
  const series = rows.map((r) => [r.t, value(r)] as [number, number]);
  const baseSeries = baseline.map((r) => [r.t, value(r)] as [number, number]);
  const finalGap = series[series.length - 1][1] - baseSeries[baseSeries.length - 1][1];
  const peak = rows.reduce((m, r) => (r.growth > m.growth ? r : m), rows[0]);
  const trough = rows.reduce((m, r) => (r.growth < m.growth ? r : m), rows[0]);
  const shockGap = series.find((p) => p[0] >= SHOCK + 0.25)![1] - baseSeries.find((p) => p[0] >= SHOCK + 0.25)![1];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const half = height * 0.55;
      const all = [...series, ...baseSeries].map((p) => p[1]);
      const lo = Math.min(...all);
      const hi = Math.max(...all);
      const top = frame(ctx, width, height, {
        xMin: 0,
        xMax: T,
        yMin: lo - 0.1,
        yMax: hi + 0.1,
        size: [width, half],
        xFormat: () => '',
        yFormat: (v) => v.toFixed(1),
        yLabel: show === 'output' ? 'log output per worker' : 'log consumption per worker',
        pad: [legendSpace(ctx, ['new policy', 'old path'], 44 + 4, width - 10), 14, 8, 44],
      });
      line(ctx, top, baseSeries, ECON.muted, { width: 1.5, dash: [5, 4] });
      line(ctx, top, series, show === 'output' ? ECON.text : '#34d399', { width: 2.4 });
      vMarker(ctx, top, SHOCK, 'policy changes', ECON.price);
      legend(ctx, [
        { label: 'new policy', color: show === 'output' ? ECON.text : '#34d399' },
        { label: 'old path', color: ECON.muted },
      ], top.left + 4, 6, width - 10);

      const gs = rows.map((r) => r.growth);
      const gLo = Math.min(0, ...gs);
      const gHi = Math.max(0.04, ...gs);
      const bottom = frame(ctx, width, height, {
        xMin: 0,
        xMax: T,
        yMin: gLo,
        yMax: gHi * 1.1,
        origin: [0, half],
        size: [width, height - half],
        noClear: true,
        xFormat: (v) => `${Math.round(v)}`,
        yFormat: (v) => pct(v, 0),
        xLabel: 'years',
        yLabel: 'growth of output per worker',
        pad: [22, 14, 32, 44],
      });
      line(ctx, bottom, [[0, base.g], [T, base.g]], ECON.muted, { width: 1, dash: [3, 4] });
      line(ctx, bottom, rows.map((r) => [r.t, r.growth]), PART.tfp, { width: 2.2 });
      vMarker(ctx, bottom, SHOCK, '', ECON.price);
      drawScreenText(ctx, `g = ${pct(base.g, 0)}`, bottom.right - 4, bottom.Y(base.g) - 3, { color: ECON.muted, align: 'right', baseline: 'bottom', font: TINY_FONT });
    },
    [rows, show]
  );

  const cOld = steadyStateC(base);
  const cNew = steadyStateC({ ...base, s: s1, n: n1 / 100 });
  const noChange = Math.abs(s1 - base.s) < 0.005 && Math.abs(n1 / 100 - base.n) < 0.0005;

  let verdict: React.ReactNode;
  if (noChange) {
    verdict = <>The economy sits on its steady-state path, growing at the 2% rate of technology. Change the saving rate or population growth from year 20.</>;
  } else if (show === 'output') {
    verdict = (
      <>
        After year 20 growth {peak.growth > base.g + 0.0005 ? `jumps to ${pct(peak.growth, 1)}` : `drops to ${pct(trough.growth, 1)}`} and then fades back to 2%:
        the change shifts the level of the path, by {pct(Math.exp(finalGap) - 1, 0)} in the long run, but not its slope. In the Solow model, only technology
        can sustain growth. Saving more makes a country richer, not faster-growing.
      </>
    );
  } else {
    const cause = consumptionFallCause(base, s1, n1 / 100);
    verdict =
      cause === 'oversaving' ? (
        <>
          Consumption {shockGap < 0 ? 'drops at once, because more output is saved,' : 'changes'} and ends {pct(Math.abs(cNew / cOld - 1), 0)} below the old path: the new saving rate,{' '}
          {pct(s1, 0)}, is so far above the golden rule (s = α = {base.alpha.toFixed(2)}) that the extra machines cost more to maintain than they yield.
        </>
      ) : cause === 'undersaving' ? (
        <>
          Consumption {shockGap > 0 ? 'jumps at once, because less output is saved,' : 'changes'} and then ends {pct(Math.abs(cNew / cOld - 1), 0)} below the old path: saving{' '}
          {pct(s1, 0)} moves further below the golden rule (s = α = {base.alpha.toFixed(2)}), leaving too few machines.
        </>
      ) : cause === 'population' ? (
        <>Consumption ends {pct(Math.abs(cNew / cOld - 1), 0)} below the old path: faster population growth spreads the same saving over more new workers, so each has less capital.</>
      ) : (
        <>
          Consumption {shockGap < -1e-4 ? 'dips at first, because more of output is saved, then overtakes the old path' : shockGap > 1e-4 ? 'jumps at once' : 'rises gradually'} and ends{' '}
          {pct(cNew / cOld - 1, 0)} higher.{shockGap < -1e-4 ? ' Whether that is worth the early sacrifice depends on how much people value the future.' : ''}
        </>
      );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Solow time paths after a policy change in year ${SHOCK}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pct(peak.growth > base.g + 0.0005 ? peak.growth : trough.growth, 1)} label="growth just after the change" tone="emerald" />
          <DemoStat value={pct(rows[rows.length - 1].growth, 1)} label={`growth in year ${T}`} />
          <DemoStat value={pct(Math.exp(rows[rows.length - 1].logYPerWorker - baseline[baseline.length - 1].logYPerWorker) - 1, 0)} label="output vs old path, long run" />
          <DemoStat value={pct(cNew / cOld - 1, 0)} label="consumption vs old path, long run" tone="amber" />
        </div>
        <DemoCallout>{verdict}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="New saving rate (was 25%)" value={s1} displayValue={pct(s1, 0)} min={0.05} max={0.6} step={0.01} onValueChange={setS1} tone="orange" />
          <LabeledSlider label="New population growth (was 1%)" value={n1} displayValue={`${n1.toFixed(1)}%`} min={-1} max={4} step={0.1} onValueChange={setN1} />
        </div>
        <OptionGroup
          aria-label="What to plot"
          options={[
            { value: 'output' as Show, label: 'Output per worker' },
            { value: 'consumption' as Show, label: 'Consumption per worker' },
          ]}
          value={show}
          onValueChange={setShow}
        />
        <DemoNote>
          Parameters before the change: s = 25%, α = 1/3, n = 1%, δ = 5%, g = 2%. The vertical axis is a natural log, so a rise of 0.1 is about 10%.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
