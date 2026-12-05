'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawPoint, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { ADAS_BASE, adOutput, longRun, shortRun, srasPrice, type ADAS } from '@/lib/macroeconomics/adas';
import { SMALL_FONT, chartView, clearChart, drawAxes, drawPath, drawVLine, fmt, signed } from '../shared/chart';

/**
 * The aggregate demand and aggregate supply diagram. Shift demand, hit the
 * economy with a cost shock, change expectations or potential output, and
 * see the short-run equilibrium (where AD meets short-run AS) and the long
 * run (where AD meets the vertical long-run AS at potential). The starting
 * curves stay faintly in place for comparison.
 */

const X0 = 88;
const X1 = 112;
const Y0 = 88;
const Y1 = 112;

const PRESETS: { label: string; m: Partial<ADAS> }[] = [
  { label: 'Oil price shock', m: { supplyShock: 4 } },
  { label: 'Credit crunch', m: { demand: 95 } },
  { label: 'Stimulus', m: { demand: 104 } },
  { label: 'Productivity boom', m: { potential: 104, supplyShock: -1 } },
];

export function ADASModel() {
  const [m, setM] = useState<ADAS>(ADAS_BASE);
  const set = (k: keyof ADAS) => (v: number) => setM((x) => ({ ...x, [k]: v }));
  const sr = shortRun(m);
  const lr = longRun(m);
  const gap = sr.Y - m.potential;
  const inflation = sr.P - 100;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = chartView(width, height, { xMin: X0, xMax: X1, yMin: Y0, yMax: Y1 });
      clearChart(ctx, width, height);
      drawAxes(ctx, view, { xLabel: 'Real output (potential = 100)', yLabel: 'Price level (last year = 100)', xFormat: (v) => fmt(v, 0), yFormat: (v) => fmt(v, 0) });
      const adLine = (mm: ADAS): [number, number][] => [
        [adOutput(mm, Y1), Y1],
        [adOutput(mm, Y0), Y0],
      ];
      const asLine = (mm: ADAS): [number, number][] => [
        [X0, srasPrice(mm, X0)],
        [X1, srasPrice(mm, X1)],
      ];
      // faint originals
      drawPath(ctx, view, adLine(ADAS_BASE), { color: 'rgba(56,189,248,0.25)', width: 1.5 });
      drawPath(ctx, view, asLine(ADAS_BASE), { color: 'rgba(251,146,60,0.25)', width: 1.5 });
      drawVLine(ctx, view, ADAS_BASE.potential, 'rgba(203,213,225,0.2)', '', []);
      // current
      drawVLine(ctx, view, m.potential, ECON.potential, 'LRAS (potential)', []);
      drawPath(ctx, view, adLine(m), { color: ECON.demand, width: 2.5 });
      drawPath(ctx, view, asLine(m), { color: ECON.supply, width: 2.5 });
      const adLabelP = Math.min(Y1 - 1, Math.max(Y0 + 1, 100 + (m.demand - X1 + 1) / m.eta));
      drawScreenText(ctx, 'AD', view.sx(adOutput(m, adLabelP)) + 6, view.sy(adLabelP), { color: ECON.demand, font: SMALL_FONT });
      const asLabelY = X1 - 1;
      drawScreenText(ctx, 'SRAS', view.sx(asLabelY) - 4, view.sy(srasPrice(m, asLabelY)) - 6, { color: ECON.supply, align: 'right', baseline: 'bottom', font: SMALL_FONT });
      if (Math.abs(lr.P - sr.P) > 0.05 || Math.abs(lr.Y - sr.Y) > 0.05) {
        drawPoint(ctx, view, lr.Y, Math.max(Y0, Math.min(Y1, lr.P)), { color: ECON.potential, r: 5 });
        drawScreenText(ctx, 'long run', view.sx(lr.Y) + 8, view.sy(Math.max(Y0, Math.min(Y1, lr.P))) + 4, { color: ECON.muted, font: SMALL_FONT });
      }
      drawPoint(ctx, view, sr.Y, sr.P, { color: ECON.equilibrium, r: 6 });
      drawScreenText(ctx, 'short run', view.sx(sr.Y) - 8, view.sy(sr.P) - 8, { color: ECON.equilibrium, align: 'right', baseline: 'bottom', font: SMALL_FONT });
    },
    [m, sr.Y, sr.P, lr.Y, lr.P]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 320 }} role="img" aria-label={`Aggregate demand and supply: output ${fmt(sr.Y, 1)}, price level ${fmt(sr.P, 1)}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${signed(gap, 1)}%`} label="output gap (short run)" tone="teal" alarming={gap < -2} />
          <DemoStat value={`${signed(inflation, 1)}%`} label="price level change (inflation)" tone="rose" alarming={inflation > 3} />
          <DemoStat value={`${signed(lr.P - 100, 1)}%`} label="price change in the long run" tone="amber" />
          <DemoStat value={gap === 0 ? 'at potential' : gap > 0 ? 'boom' : 'slump'} label="short-run state" />
        </div>
        <DemoCallout>
          {Math.abs(gap) < 0.05 && Math.abs(inflation) < 0.05
            ? 'The economy sits where all three curves meet: output at potential, prices as expected. Shift something, or try a preset.'
            : gap > 0 && inflation > 0
              ? `Demand outruns supply: output ${fmt(gap, 1)}% above potential and prices up ${fmt(inflation, 1)}%. It cannot last. Once people expect the higher prices, SRAS shifts up and output returns to potential with prices ${fmt(lr.P - 100, 1)}% higher. Try raising the expected price level to ${fmt(lr.P, 0)}.`
              : gap < 0 && inflation < 0
                ? `A demand slump: output ${fmt(-gap, 1)}% below potential and prices falling. Left alone, falling expectations shift SRAS down until output recovers, but that can take years; the faster route is to shift demand back.`
                : gap < 0 && inflation > 0
                  ? `Stagflation: a cost shock lowers output by ${fmt(-gap, 1)}% and raises prices by ${fmt(inflation, 1)}% at once. A central bank that pushes demand up to restore output makes inflation worse; one that pushes demand down to stop inflation deepens the slump. The 1973 and 1979 oil shocks posed exactly this choice.`
                  : `A favourable supply shift: more output and lower prices at once, the best of both. Something like the late 1990s, when cheaper computing raised productivity.`}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setM({ ...ADAS_BASE, ...p.m })}>
              {p.label}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setM(ADAS_BASE)}>Reset</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Demand (output wanted at today’s prices)" value={m.demand} displayValue={fmt(m.demand, 1)} min={90} max={110} step={0.5} onValueChange={set('demand')} tone="cyan" />
          <LabeledSlider label="Cost shock (oil, wages)" value={m.supplyShock} displayValue={signed(m.supplyShock, 1)} min={-6} max={8} step={0.5} onValueChange={set('supplyShock')} tone="orange" />
          <LabeledSlider label="Expected price level" value={m.expectedPrice} displayValue={fmt(m.expectedPrice, 1)} min={92} max={110} step={0.5} onValueChange={set('expectedPrice')} tone="orange" />
          <LabeledSlider label="Potential output" value={m.potential} displayValue={fmt(m.potential, 1)} min={94} max={106} step={0.5} onValueChange={set('potential')} />
        </div>
        <DemoNote>
          AD: Y = D − (P − 100). SRAS: P = Pᵉ + 0.5(Y − Y*) + shock. LRAS: Y = Y*. Index units: output relative to potential, price
          level relative to last year, so the price change is the year’s inflation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
