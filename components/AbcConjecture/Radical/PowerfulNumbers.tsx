'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { MAX_POWERFUL_N, pellForm, powerfulData, predictedPowerful, type PowerfulData } from '@/lib/abc/powerful';
import { INK, drawAxes, drawCurve, makePlot, useCanvas } from '../shared/canvas';

/**
 * Powerful numbers up to N: where rad(n) is smallest. Count them against √N, and list the
 * consecutive pairs, each a solution of a Pell equation.
 */

const T_MIN = 2;
const T_MAX = Math.log10(MAX_POWERFUL_N);

// Large N: sieve once to the maximum and filter, so dragging the slider does not re-sieve a million numbers per step.
let fullData: PowerfulData | null = null;
function dataFor(N: number): PowerfulData {
  if (N <= 100_000) return powerfulData(N);
  fullData ??= powerfulData(MAX_POWERFUL_N);
  return { N, list: fullData.list.filter((n) => n <= N), pairs: fullData.pairs.filter(([, b]) => b <= N) };
}

export function PowerfulNumbers() {
  const [t, setT] = useState(4);
  const N = Math.round(10 ** t);
  const data = useMemo(() => dataFor(N), [N]);
  const count = data.list.length;

  const ref = useCanvas(
    (ctx, width, height) => {
      const sMax = Math.sqrt(N);
      const yMax = Math.max(count, predictedPowerful(N, 1)) * 1.05;
      const plot = makePlot(width, height, [0, sMax], [0, yMax], { left: 52, right: 12, top: 12, bottom: 36 });
      const xt = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * sMax));
      const yt = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * yMax));
      drawAxes(ctx, plot, xt, yt, { xLabel: '√x', fmtX: (v) => grouped(v), fmtY: (v) => grouped(v) });
      const curve = (terms: 1 | 2) => {
        const pts: [number, number][] = [];
        for (let i = 1; i <= 200; i++) {
          const s = (i / 200) * sMax;
          pts.push([s, predictedPowerful(s * s, terms)]);
        }
        return pts;
      };
      drawCurve(ctx, plot, curve(1), INK.conjecture, 1.5, [6, 4]);
      drawCurve(ctx, plot, curve(2), INK.proved, 1.5);
      // the true count, as a staircase
      const stairs: [number, number][] = [[0, 0]];
      data.list.forEach((n, i) => {
        stairs.push([Math.sqrt(n), i]);
        stairs.push([Math.sqrt(n), i + 1]);
      });
      stairs.push([sMax, count]);
      drawCurve(ctx, plot, stairs, INK.hit, 2);
    },
    [data, N, count]
  );

  const pairs = data.pairs;
  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="The number of powerful numbers up to x against the square root of x" />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={grouped(count)} label={`powerful numbers up to ${grouped(N)}`} tone="emerald" />
            <DemoStat value={(count / Math.sqrt(N)).toFixed(3)} label="count / √N (tends to 2.173)" />
            <DemoStat value={grouped(Math.round(predictedPowerful(N)))} label="Bateman–Grosswald prediction" />
            <DemoStat value={pairs.length} label="consecutive powerful pairs" />
          </div>
          <div className="text-xs text-muted-foreground">Consecutive pairs up to {grouped(N)}:</div>
          <ul className="max-h-40 space-y-0.5 overflow-y-auto font-mono text-xs">
            {pairs.map((pr) => {
              const f = pellForm(pr);
              return (
                <li key={pr[0]}>
                  {grouped(pr[0])}, {grouped(pr[1])}
                  {f && (
                    <span className="text-muted-foreground">
                      {' '}
                      ({f.x}² − {f.d}·{f.y}² = {f.sign})
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="N (log scale)" min={T_MIN} max={T_MAX} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <Legend>
          <Key colour={INK.hit}>the count, computed</Key>
          <Key colour={INK.conjecture} dashed>
            2.173·√x
          </Key>
          <Key colour={INK.proved}><span>2.173·√x − 1.488·x<sup>1/3</sup></span></Key>
        </Legend>
        <PowerfulCallout N={N} count={count} pairs={pairs.length} />
        <DemoNote>
          n is powerful when p² divides n for every prime p dividing n, so rad(n)² ≤ n. Every powerful number is a square times a cube, which is why
          there are about √N of them: compare N/1.645 squarefree numbers. The constants are ζ(3/2)/ζ(3) and ζ(2/3)/ζ(2).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function PowerfulCallout({ N, count, pairs }: { N: number; count: number; pairs: number }) {
  if (N < 289) {
    return (
      <DemoCallout>
        Up to {grouped(N)} there are {count} powerful numbers and one consecutive pair, 8 and 9: 2³ and 3². Slide N up to find 288 = 2·12² and 289 = 17².
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      {grouped(count)} powerful numbers, {(count / Math.sqrt(N)).toFixed(2)}·√N, and {pairs} consecutive pairs. The pairs keep coming: every solution of
      x² − 2y² = 1 gives one, because y is always even (9 and 8, 289 and 288, 9801 and 9800, …), so there are infinitely many. Erdős conjectured
      that three powerful numbers are never consecutive; abc implies there are at most finitely many such runs.
    </DemoCallout>
  );
}
