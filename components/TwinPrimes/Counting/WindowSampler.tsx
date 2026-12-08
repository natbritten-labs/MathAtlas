'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { MAX_WINDOW_LENGTH, twinsInWindow, type WindowCount } from '@/lib/twin-primes/window';
import { INK, disc, drawAxes, drawCurve, makePlot, useCanvas } from '../shared/canvas';

/**
 * Jump to any X up to 10^13 and sieve a window [X, X + H] there. The twins found are set against
 * ∫ 2C₂/(log t)² dt over the window. Every sample is kept on the plot.
 */

const T_MIN = 3;
const T_MAX = 12.9;

export function WindowSampler() {
  const [t, setT] = useState(12);
  const [h, setH] = useState(6);
  const X = Math.round(10 ** t);
  const H = Math.min(MAX_WINDOW_LENGTH, Math.round(10 ** h));
  const [samples, setSamples] = useState<WindowCount[]>(() => []);
  const latest = samples[samples.length - 1];

  const sample = (x: number, len: number) => setSamples((s) => [...s.slice(-59), twinsInWindow(x, x + len)]);
  const sweep = () => {
    const out: WindowCount[] = [];
    for (let k = 3; k <= 12; k++) out.push(twinsInWindow(10 ** k, 10 ** k + H));
    setSamples((s) => [...s, ...out].slice(-60));
  };

  // Sweep once on arrival (about 50 ms), so the chart is not empty.
  useEffect(() => {
    sweep();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [3, 13], [0, 2], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [3, 5, 7, 9, 11, 13], [0, 0.5, 1, 1.5, 2], { xLabel: 'window starts at X', fmtX: (v) => `10^${v}`, fmtY: (v) => v.toFixed(1) });
      drawCurve(ctx, plot, [[3, 1], [13, 1]], INK.prediction, 2, [6, 4]);
      samples.forEach((s, i) => {
        const r = s.predictedTwins > 0 ? s.twins / s.predictedTwins : 0;
        disc(ctx, plot.x(Math.log10(s.lo)), plot.y(Math.min(2, r)), i === samples.length - 1 ? 5.5 : 3.5, i === samples.length - 1 ? INK.twin : INK.twinSoft);
      });
    },
    [samples]
  );

  const ratio = latest && latest.predictedTwins > 0 ? latest.twins / latest.predictedTwins : null;
  const spread = useMemo(() => {
    const big = samples.filter((s) => s.predictedTwins >= 500);
    if (!big.length) return null;
    return Math.max(...big.map((s) => Math.abs(s.twins / s.predictedTwins - 1)));
  }, [samples]);

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[260px] w-full sm:h-[300px]" role="img" aria-label="Twins found in windows divided by the number predicted" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={latest ? grouped(latest.twins) : '—'} label="twin pairs in the window" />
          <DemoStat value={latest ? grouped(Math.round(latest.predictedTwins)) : '—'} label="predicted" tone="amber" />
          <DemoStat value={latest ? grouped(latest.primes) : '—'} label="primes in the window" tone="cyan" />
          <DemoStat value={ratio !== null ? ratio.toFixed(3) : '—'} label="found ÷ predicted" />
        </div>
        <Legend>
          <Key colour={INK.twin}>a window: twins found ÷ predicted</Key>
          <Key colour={INK.prediction} dashed>
            the prediction, exactly 1
          </Key>
        </Legend>
        <LabeledSlider label="start of the window, X (log scale)" min={T_MIN} max={T_MAX} step={0.01} value={t} displayValue={grouped(X)} onValueChange={setT} />
        <LabeledSlider label="length of the window, H (log scale)" min={4} max={Math.log10(MAX_WINDOW_LENGTH)} step={0.01} value={h} displayValue={grouped(H)} onValueChange={setH} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => sample(X, H)}>
            Sieve [X, X + H]
          </ActionButton>
          <ActionButton onClick={() => sample(Math.round(X * (1 + Math.random())), H)}>Random window near X</ActionButton>
          <ActionButton onClick={sweep}>Sweep 10³ to 10¹²</ActionButton>
          <ActionButton onClick={() => setSamples([])} disabled={!samples.length}>
            Clear
          </ActionButton>
        </div>
        <DemoCallout>
          {!latest
            ? 'Sieve a window to start. Each window is counted exactly, with no help from the windows before it.'
            : `Between ${grouped(latest.lo)} and ${grouped(latest.hi)}: ${grouped(latest.twins)} twin pairs, against ${grouped(Math.round(latest.predictedTwins))} predicted (${ratio!.toFixed(3)}). ${
                latest.predictedTwins < 100
                  ? 'So few pairs that chance dominates; lengthen the window.'
                  : `Near ${grouped(latest.lo)} about one number in ${grouped(Math.round((latest.hi - latest.lo) / Math.max(1, latest.twins)))} starts a twin pair, and the prediction says how many to within the scatter you would expect from chance (about ±${Math.round(100 / Math.sqrt(Math.max(1, latest.predictedTwins)))}%).`
              }${spread !== null && samples.length >= 5 ? ` Over your ${samples.length} windows the worst miss with at least 500 expected pairs is ${(spread * 100).toFixed(1)}%.` : ''}`}
        </DemoCallout>
        <DemoNote>
          Each window is sieved directly with the primes up to √(X + H + 2), so a window near 10¹² takes about as long as one near a million. Windows stop at 10¹³.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
