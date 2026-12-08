'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { grouped } from '@/lib/abc/bigint';
import { fitRows, type FitRow } from '@/lib/twin-primes/counting';
import { snapshotAt } from '@/lib/twin-primes/twin-scan';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { useTwinScan } from '../shared/useTwinScan';

/**
 * The published π₂(10ⁿ) to 10^19 beside the Hardy–Littlewood prediction. The rows up to 10^7 are
 * recomputed live and ticked. The plot shows the size of the error against √x.
 */

const LIVE_EXPONENTS = [1, 2, 3, 4, 5, 6, 7];

type Plotted = 'error' | 'ratio';

export function PublishedCounts() {
  const rows = useMemo(() => fitRows(), []);
  const run = useTwinScan(LIVE_EXPONENTS.map((k) => 10 ** k));
  const [picked, setPicked] = useState(18);
  const [plotted, setPlotted] = useState<Plotted>('error');
  const scan = run.scan;
  const verified = useMemo(() => {
    const out: Record<number, boolean> = {};
    if (!scan) return out;
    for (const r of rows) {
      const s = snapshotAt(scan, 10 ** r.exponent);
      if (s) out[r.exponent] = s.twins === r.count;
    }
    return out;
  }, [scan, run.version, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const row = rows.find((r) => r.exponent === picked) ?? rows[rows.length - 1];

  const ref = useCanvas(
    (ctx, width, height) => {
      if (plotted === 'error') {
        const plot = makePlot(width, height, [0.5, 19.5], [-1, 10.5], { left: 52, right: 14, top: 14, bottom: 38 });
        drawAxes(ctx, plot, [1, 4, 7, 10, 13, 16, 19], [0, 2, 4, 6, 8, 10], {
          xLabel: 'x',
          fmtX: (v) => `10^${v}`,
          fmtY: (v) => `10^${v}`,
        });
        drawCurve(ctx, plot, [[0.5, 0.25], [19.5, 9.75]], INK.muted, 1.5, [5, 4]);
        label(ctx, '√x', plot.x(17.5), plot.y(8.75) - 12, INK.dim);
        for (const r of rows) {
          const v = Math.log10(Math.max(0.1, Math.abs(r.difference)));
          disc(ctx, plot.x(r.exponent), plot.y(v), r.exponent === picked ? 6 : 4, r.difference >= 0 ? INK.twin : INK.data);
        }
      } else {
        const plot = makePlot(width, height, [0.5, 19.5], [0.4, 1.1], { left: 52, right: 14, top: 14, bottom: 38 });
        drawAxes(ctx, plot, [1, 4, 7, 10, 13, 16, 19], [0.4, 0.6, 0.8, 1, 1.1], { xLabel: 'x', fmtX: (v) => `10^${v}`, fmtY: (v) => v.toFixed(1) });
        drawCurve(ctx, plot, [[0.5, 1], [19.5, 1]], INK.prediction, 1.5, [6, 4]);
        drawCurve(ctx, plot, rows.map((r) => [r.exponent, r.ratio]), INK.twin, 1.5);
        for (const r of rows) disc(ctx, plot.x(r.exponent), plot.y(r.ratio), r.exponent === picked ? 6 : 4, INK.twin);
      }
    },
    [rows, picked, plotted]
  );

  return (
    <DemoFrame>
      {/* The canvas sits outside ClientOnly: useCanvas attaches on mount, so it must exist then. */}
      <canvas ref={ref} className="h-[260px] w-full sm:h-[300px]" role="img" aria-label="Error of the Hardy–Littlewood prediction at each power of ten" />
      <ClientOnly minHeight={380}>
        <DemoControls>
          <Legend>
            {plotted === 'error' ? (
              <>
                <Key colour={INK.twin}>count above prediction</Key>
                <Key colour={INK.data}>count below prediction</Key>
                <Key colour={INK.muted} dashed>
                  √x
                </Key>
              </>
            ) : (
              <>
                <Key colour={INK.twin}>count ÷ prediction</Key>
                <Key colour={INK.prediction} dashed>
                  1
                </Key>
              </>
            )}
          </Legend>
          <OptionGroup
            aria-label="Plot"
            options={[
              { value: 'error', label: 'size of the error' },
              { value: 'ratio', label: 'count ÷ prediction' },
            ]}
            value={plotted}
            onValueChange={setPlotted}
          />
          <div className="max-h-[300px] overflow-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="sticky top-0 bg-card text-muted-foreground">
                <tr>
                  <th className="py-1 pr-2">x</th>
                  <th className="py-1 pr-2">π₂(x), published</th>
                  <th className="py-1 pr-2">2C₂ Li₂(x)</th>
                  <th className="py-1">ratio</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.exponent}
                    className={`cursor-pointer border-t border-border hover:bg-muted/50 ${r.exponent === picked ? 'bg-primary/10' : ''}`}
                    onClick={() => setPicked(r.exponent)}
                  >
                    <td className="py-1 pr-2">10<sup>{r.exponent}</sup></td>
                    <td className="py-1 pr-2" style={{ color: INK.data }}>
                      {grouped(r.count)}
                      {verified[r.exponent] && <span style={{ color: INK.proved }}> ✓</span>}
                    </td>
                    <td className="py-1 pr-2" style={{ color: INK.prediction }}>
                      {grouped(Math.round(r.prediction))}
                    </td>
                    <td className="py-1">{r.ratio.toFixed(r.exponent >= 12 ? 9 : 5)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <RowCallout row={row} verified={verified[row.exponent]} />
          <DemoNote>
            Counts from OEIS A007508 (retrieved 8 December 2026), computed by Brent, Richstein, Nicely, Gourdon and Sebah, and Oliveira e Silva. A tick
            means the count was just recomputed in your browser. Select a row to read it. OEIS data © The OEIS Foundation, CC BY-SA 4.0.
          </DemoNote>
        </DemoControls>
      </ClientOnly>
    </DemoFrame>
  );
}

function RowCallout({ row, verified }: { row: FitRow; verified?: boolean }) {
  const over = row.difference >= 0;
  return (
    <DemoCallout>
      {`Below 10^${row.exponent} there are ${grouped(row.count)} twin pairs${verified ? ', and your browser just counted the same number' : ''}. The prediction is ${grouped(Math.round(row.prediction))}, ${over ? 'below' : 'above'} the count by ${grouped(Math.round(Math.abs(row.difference)))}, ${row.exponent >= 8 ? `${(Math.abs(row.ratio - 1) * 100).toPrecision(2)}% of the count and only ${row.differenceOverRoot.toPrecision(2)} √x.` : `${(Math.abs(row.ratio - 1) * 100).toFixed(1)}% of the count.`}`}
      {row.exponent < 6 && ' At this size the prediction is still rough: it is a statement about the long run.'}
      {row.exponent >= 14 && ' Errors this small, far below √x, are what the conjecture suggests, but nothing is proved about them: no one has proved that π₂(x) even tends to infinity.'}
    </DemoCallout>
  );
}
