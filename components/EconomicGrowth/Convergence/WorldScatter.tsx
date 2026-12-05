'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { convergenceFit, convergenceSample } from '@/lib/economic-growth/convergence';
import type { PwtYear } from '@/lib/economic-growth/pwt';
import { MPD_BENCHMARKS, MPD_REGIONS } from '@/lib/economic-growth/data/maddison';
import { ECON, MPD_REGION_COLORS, TINY_FONT, dot, drawScreenText, frame, legend, line, money, pct } from '../shared/chart';
import { legendSpace } from '../Compounding/legendSpace';

/**
 * Every country in the Penn World Table: income per person at the start of
 * a period against average growth over it. Choose the period. For most of
 * the postwar era the cloud is flat (no unconditional convergence); since
 * 2000 it has tilted down.
 */

const HEIGHT = 400;
const PERIODS: { id: string; from: PwtYear; to: PwtYear; label: string }[] = [
  { id: '1960-2019', from: 1960, to: 2019, label: '1960–2019' },
  { id: '1960-1980', from: 1960, to: 1980, label: '1960–80' },
  { id: '1980-2000', from: 1980, to: 2000, label: '1980–2000' },
  { id: '2000-2019', from: 2000, to: 2019, label: '2000–19' },
  { id: '2000-2023', from: 2000, to: 2023, label: '2000–23' },
];

export function WorldScatter() {
  const [pid, setPid] = useState('1960-2019');
  const [hover, setHover] = useState<string | null>(null);
  const padRef = useRef(52);
  const period = PERIODS.find((p) => p.id === pid)!;
  const T = period.to - period.from;
  const sample = useMemo(() => convergenceSample(period.from, period.to), [period]);
  const fit = useMemo(() => convergenceFit(sample, [], T), [sample, T]);
  const X0 = 400;
  const X1 = 150000;
  const Y0 = -0.06;
  const Y1 = 0.1;
  // a few oil states start above the axis (over $150,000 in 1980), so pin them to its edge like growth
  const xOf = (o: { logY0: number }) => Math.max(X0, Math.min(X1, Math.exp(o.logY0)));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: X0,
        xMax: X1,
        yMin: Y0,
        yMax: Y1,
        xLog: true,
        xFormat: money,
        yFormat: (v) => pct(v, 0),
        xLabel: `GDP per person in ${period.from} (log scale)`,
        yLabel: `average growth a year, ${period.label}`,
        pad: [(padRef.current = legendSpace(ctx, MPD_REGIONS, 50, width - 10)), 14, 34, 46],
      });
      line(ctx, f, [[X0, 0], [X1, 0]], ECON.muted, { width: 1 });
      for (const o of sample) {
        const reg = MPD_BENCHMARKS[o.code]?.region;
        const c = reg == null ? '#cbd5e1' : MPD_REGION_COLORS[reg];
        const y = Math.max(Y0, Math.min(Y1, o.growth));
        const sel = o.code === hover;
        dot(ctx, f.X(xOf(o)), f.Y(y), sel ? 5.5 : 3.4, c, sel ? ECON.text : undefined);
        if (sel) drawScreenText(ctx, `${o.name}: ${pct(o.growth, 1)}`, f.X(xOf(o)) + 7, f.Y(y) - 4, { color: ECON.text, font: TINY_FONT, baseline: 'bottom', align: f.X(xOf(o)) > width - 130 ? 'right' : 'left' });
      }
      if (fit) {
        const [a, b] = fit.fit.coef;
        line(ctx, f, [[X0, a + b * Math.log(X0)], [X1, a + b * Math.log(X1)]], ECON.price, { width: 2.4 });
      }
      legend(ctx, MPD_REGIONS.map((r, i) => ({ label: r, color: MPD_REGION_COLORS[i] })), f.left + 4, 6, width - 10);
    },
    [sample, fit, hover, period]
  );

  const beta = fit?.beta ?? NaN;
  const r2 = fit?.fit.r2 ?? NaN;
  const se = fit?.betaSe ?? NaN;
  const significant = Math.abs(beta / se) > 2;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Growth ${period.label} against initial income for ${sample.length} countries; slope ${(beta * 100).toFixed(2)}.`}
        onPointerMove={(e) => {
          const [px, py] = pointerPos(e);
          const w = e.currentTarget.clientWidth;
          const X = (v: number) => 46 + ((Math.log(v) - Math.log(X0)) / (Math.log(X1) - Math.log(X0))) * (w - 60);
          const Y = (v: number) => HEIGHT - 34 - ((v - Y0) / (Y1 - Y0)) * (HEIGHT - 34 - padRef.current);
          let best: string | null = null;
          let bd = 100;
          for (const o of sample) {
            const d = (X(xOf(o)) - px) ** 2 + (Y(Math.max(Y0, Math.min(Y1, o.growth))) - py) ** 2;
            if (d < bd) {
              bd = d;
              best = o.code;
            }
          }
          setHover(best);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(sample.length)} label="countries" />
          <DemoStat value={`${(beta * 100).toFixed(2)} ± ${(se * 100).toFixed(2)}`} label="slope β (×100) ± s.e." tone="amber" />
          <DemoStat value={r2.toFixed(2)} label="R²" />
          <DemoStat value={beta < 0 && significant ? 'converging' : beta > 0 && significant ? 'diverging' : 'no clear trend'} label="verdict" tone="emerald" />
        </div>
        <DemoCallout>
          {period.from === 2000 ? (
            <>
              Since 2000 the cloud tilts down: poorer countries have on average grown faster, with a slope of {(beta * 100).toFixed(2)} points of growth per log
              point of income. Dev Patel, Justin Sandefur and Arvind Subramanian called this “the new era of unconditional convergence” (2021), driven by
              faster growth in poor countries and slower growth in rich ones. Even so, the line explains only {Math.round(r2 * 100)}% of the differences, and
              at this pace closing a tenfold gap would take well over a century.
            </>
          ) : (
            <>
              Over {period.label} the gold line is {Math.abs(beta) < 0.003 ? 'almost flat' : beta < 0 ? 'only gently downhill' : 'tilted upward'}: being poor in{' '}
              {period.from} did not, by itself, mean growing faster afterwards (slope {(beta * 100).toFixed(2)}, explaining {Math.round(r2 * 100)}% of the
              variation). The poorest countries are scattered from collapse to miracle. This is the absence of unconditional convergence that puzzled
              economists in the 1980s and 1990s. Try 2000–19.
            </>
          )}
        </DemoCallout>
        <OptionGroup aria-label="Period" options={PERIODS.map((p) => ({ value: p.id, label: p.label }))} value={pid} onValueChange={setPid} />
        <DemoNote>
          Penn World Table 11.0 (CC BY 4.0): starting income is real GDP per person at chained PPPs (rgdpe/pop); growth uses GDP at constant national prices
          (rgdpna/pop), in log points per year. Colours are Maddison Project regions. Countries with at least 1.5 million people in 2019 and data at both
          ends. Hover a dot to name it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
