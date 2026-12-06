'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { reversalFit } from '@/lib/economic-growth/geography';
import { ECON, TINY_FONT, drawScreenText, frame, line, money, num, type Frame } from '../shared/chart';
import { countryName } from './names';

/**
 * Acemoglu, Johnson and Robinson's reversal of fortune (2002): among former
 * colonies, the places that were most prosperous in 1500, measured by
 * urbanisation or population density, are the poorer ones today.
 */

const HEIGHT = 340;
type Measure = 'urban' | 'density';

export function ReversalOfFortune() {
  const [measure, setMeasure] = useState<Measure>('urban');
  const [hover, setHover] = useState<string | null>(null);
  const fit = useMemo(() => reversalFit(measure), [measure]);
  const fr = useRef<Frame | null>(null);
  const xs = fit?.points.map((p) => p.x) ?? [0];
  const xMin = measure === 'urban' ? 0 : Math.floor(Math.min(...xs));
  const xMax = measure === 'urban' ? Math.ceil(Math.max(...xs) / 5) * 5 : Math.ceil(Math.max(...xs));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin, xMax, yMin: 6, yMax: 10.6,
        xLabel: measure === 'urban' ? 'urbanisation in 1500, % of people in towns' : 'population density in 1500, people per km² (log scale)',
        yLabel: 'GDP per person, 1995 (log scale)',
        xFormat: measure === 'urban' ? (v) => `${v}%` : (v) => String(+Math.exp(v).toPrecision(1)),
        // the density axis is a natural log: put its ticks at round densities
        xTicks: measure === 'urban' ? undefined : [0.1, 0.3, 1, 3, 10, 30, 100, 300].map(Math.log).filter((v) => v >= xMin && v <= xMax),
        yFormat: (v) => money(Math.exp(v)), yTicks: [500, 1000, 2000, 5000, 10000, 20000].map(Math.log), pad: [30, 14, 34, 52],
      });
      fr.current = f;
      if (fit) line(ctx, f, [[xMin, fit.intercept + fit.slope * xMin], [xMax, fit.intercept + fit.slope * xMax]], ECON.price, { width: 2 });
      for (const p of fit?.points ?? []) {
        const sel = p.code === hover;
        ctx.beginPath();
        ctx.arc(f.X(p.x), f.Y(p.y), sel ? 5 : 3.4, 0, 2 * Math.PI);
        ctx.fillStyle = sel ? ECON.text : 'rgba(251, 146, 60, 0.85)';
        ctx.fill();
        if (sel) drawScreenText(ctx, countryName(p.code), f.X(p.x) + 7, f.Y(p.y) - 4, { color: ECON.text, baseline: 'bottom', font: TINY_FONT, align: f.X(p.x) > width - 100 ? 'right' : 'left' });
      }
    },
    [measure, hover, fit]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Former colonies: prosperity in 1500 against income in 1995, slope ${num(fit?.slope ?? 0, 3)}.`}
        onPointerMove={(e) => {
          const f = fr.current;
          if (!f || !fit) return;
          const [px, py] = pointerPos(e);
          let best: string | null = null;
          let bd = 64;
          for (const p of fit.points) {
            const d = (f.X(p.x) - px) ** 2 + (f.Y(p.y) - py) ** 2;
            if (d < bd) {
              bd = d;
              best = p.code;
            }
          }
          setHover(best);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(fit?.n ?? 0)} label="former colonies" />
          <DemoStat value={`${num(fit?.slope ?? 0, 3)} ± ${num(1.96 * (fit?.se ?? 0), 3)}`} label={measure === 'urban' ? 'slope per point of urbanisation' : 'slope per log point of density'} tone="emerald" />
          <DemoStat value={num(fit?.r2 ?? 0)} label="R²" />
          <DemoStat value={measure === 'urban' ? `${Math.round((1 - Math.exp((fit?.slope ?? 0) * 10)) * 100)}%` : `${Math.round((1 - Math.pow(2, fit?.slope ?? 0)) * 100)}%`} label={measure === 'urban' ? 'less income per 10 points' : 'less income per doubling'} />
        </div>
        <DemoCallout>
          {measure === 'urban' ? (
            <>
              The slope is negative: each extra 10 percentage points of urbanisation in 1500 goes with about {Math.round((1 - Math.exp((fit?.slope ?? 0) * 10)) * 100)}% lower income
              today. The Aztec and Inca heartlands of Mexico and Peru, and the cities of Mughal India, were the advanced places of 1500; the thinly
              settled lands of North America and Australia were not. Fortunes reversed.
            </>
          ) : (
            <>
              Population density tells the same story across {fit?.n} former colonies: doubling the density of 1500 goes with about{' '}
              {Math.round((1 - Math.pow(2, fit?.slope ?? 0)) * 100)}% lower income in 1995. If geography fixed prosperity once and for all, the rich places
              of 1500 should still be rich.
            </>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Measure of prosperity in 1500"
          options={[
            { value: 'urban' as Measure, label: 'Urbanisation in 1500' },
            { value: 'density' as Measure, label: 'Population density in 1500' },
          ]}
          value={measure}
          onValueChange={setMeasure}
        />
        <DemoNote>
          Acemoglu, Johnson and Robinson, “Reversal of Fortune”, Quarterly Journal of Economics (2002), replication data for former colonies. The
          fits reproduce their Tables III and IV, column 1 (−0.078 for urbanisation, 41 countries; −0.38 for log density, 91 countries). Hover a dot to
          name it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
