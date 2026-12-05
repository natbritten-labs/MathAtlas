'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { BAUMOL_16, DE_LONG, historicSample } from '@/lib/economic-growth/convergence';
import { ols } from '@/lib/economic-growth/regression';
import { mpdSourcesFor } from '@/lib/economic-growth/data/maddison-sources';
import { ECON, TINY_FONT, dot, drawScreenText, frame, legend, line, money, pct } from '../shared/chart';
import { legendSpace } from '../Compounding/legendSpace';

/**
 * William Baumol's 1986 convergence chart and Brad De Long's 1988 reply,
 * redrawn with the Maddison Project's current estimates: GDP per person in
 * 1870 against growth from 1870 to 1980. Baumol's countries were the rich
 * ones of 1979; De Long chose countries that looked equally promising in 1870.
 */

const HEIGHT = 360;
type Sample = 'baumol' | 'delong';
const BAUMOL_COLOR = '#38bdf8';
const ADDED_COLOR = '#f472b6';

export function BaumolDeLong() {
  const [which, setWhich] = useState<Sample>('baumol');
  const codes = which === 'baumol' ? BAUMOL_16 : DE_LONG;
  const data = useMemo(() => historicSample(codes), [codes]);
  const fit = useMemo(() => ols(data.map((d) => d.growth), [data.map((d) => d.logY0)]), [data]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 1200,
        xMax: 8000,
        yMin: 0.008,
        yMax: 0.032,
        xLog: true,
        xTicks: [1500, 2000, 3000, 4000, 6000, 8000],
        xFormat: money,
        yFormat: (v) => pct(v, 1),
        xLabel: 'GDP per person in 1870 (log scale)',
        yLabel: 'average growth a year, 1870–1980',
        pad: [legendSpace(ctx, ['Baumol’s rich club', 'added by De Long', 'fitted line'], 50 + 4, width - 10), 14, 34, 50],
      });
      if (fit) {
        const a = fit.coef[0];
        const b = fit.coef[1];
        line(ctx, f, [[1200, a + b * Math.log(1200)], [8000, a + b * Math.log(8000)]], ECON.price, { width: 2 });
      }
      ctx.font = TINY_FONT;
      const placed: { x: number; y: number; w: number }[] = [];
      for (const d of data) {
        const added = !BAUMOL_16.includes(d.code);
        const c = added ? ADDED_COLOR : BAUMOL_COLOR;
        const px = f.X(Math.exp(d.logY0));
        const py = f.Y(d.growth);
        dot(ctx, px, py, 4.5, c);
        // place the label right of the dot, or nudged up or down if that space is taken
        const w = ctx.measureText(d.name).width;
        const right = px + 6 + w < f.right;
        const lx = right ? px + 6 : px - 6 - w;
        let ly = py;
        for (const off of [0, -11, 11, -22, 22]) {
          const y = py + off;
          if (!placed.some((q) => Math.abs(q.y - y) < 10 && lx < q.x + q.w && q.x < lx + w)) {
            ly = y;
            break;
          }
        }
        placed.push({ x: lx, y: ly, w });
        drawScreenText(ctx, d.name, lx, ly, { color: added ? ADDED_COLOR : ECON.muted, baseline: 'middle', font: TINY_FONT });
      }
      legend(ctx, [
        { label: 'Baumol’s rich club', color: BAUMOL_COLOR },
        ...(which === 'delong' ? [{ label: 'added by De Long', color: ADDED_COLOR }] : []),
        { label: 'fitted line', color: ECON.price },
      ], f.left + 4, 6, width - 10);
    },
    [data, fit, which]
  );

  const slope = fit ? fit.coef[1] : NaN;
  const r2 = fit ? fit.r2 : NaN;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Income in 1870 against growth 1870–1980 for ${data.length} countries; slope ${slope.toFixed(4)}, R² ${r2.toFixed(2)}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(data.length)} label="countries" />
          <DemoStat value={`${(slope * 100).toFixed(2)}`} label="slope (points of growth per log point)" tone="amber" />
          <DemoStat value={r2.toFixed(2)} label="R² of the line" tone="emerald" />
          <DemoStat value={which === 'baumol' ? 'ex post' : 'ex ante'} label="how countries were chosen" />
        </div>
        <DemoCallout>
          {which === 'baumol' ? (
            <>
              Baumol’s sixteen line up beautifully: the poorer a country was in 1870, the faster it grew, and the line explains {Math.round(r2 * 100)}% of the
              differences. Japan, poorest in 1870, grew fastest. But these are the countries that turned out rich by 1979. Switch to De Long’s sample.
            </>
          ) : (
            <>
              De Long added countries that were as rich as Baumol’s in 1870, chosen without knowing what came next: Argentina, Chile, Ireland, New Zealand,
              Portugal and Spain (East Germany has no separate series), and dropped Japan, which nobody in 1870 would have picked. The line flattens and now
              explains only {Math.round(r2 * 100)}% of the differences. Much of Baumol’s convergence was selection: countries that failed to converge were
              left out because they failed.
            </>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Sample"
          options={[
            { value: 'baumol' as Sample, label: 'Baumol (1986): today’s rich' },
            { value: 'delong' as Sample, label: 'De Long (1988): 1870’s promising' },
          ]}
          value={which}
          onValueChange={setWhich}
        />
        <DemoNote>
          GDP per person in 1870 and 1980 from the Maddison Project Database 2023 (CC BY 4.0), not the 1982 Maddison figures Baumol and De Long used, so the
          numbers differ from theirs while the pattern is the same. Growth is in log points per year. {mpdSourcesFor(codes)}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
