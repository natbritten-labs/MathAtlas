'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { szilardBest, szilardCycle, szilardMean } from '@/lib/thermo/demon';
import { errorDot, line, useVisible } from '../Gas/shared';
import { useDrag, useRedraw } from '../SecondLaw/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/** Szilard’s engine run on a reading that may be wrong: where to stop the piston, and what a doubtful bit is worth. */

const STOPS = Array.from({ length: 19 }, (_, i) => 0.05 + 0.05 * i);
const SPEED = 0.001;
const CYCLES = 600;

const makeSums = () => ({ n: 0, sum: new Float64Array(STOPS.length), squares: new Float64Array(STOPS.length), rng: makeRng(31) });

export function EyesightPanel() {
  const [error, setError] = useState(0.1);
  const [stop, setStop] = useState(0.6);
  const [done, setDone] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const ref = useRef<ReturnType<typeof makeSums> | null>(null);
  ref.current ??= makeSums();
  const sums = ref.current;

  const choose = (value: number) => {
    setError(value);
    ref.current = makeSums();
    setDone(false);
  };
  useChunkedLoop(
    (budget) => {
      const end = performance.now() + budget;
      const s = ref.current!;
      while (s.n < CYCLES && performance.now() < end) {
        STOPS.forEach((place, i) => {
          const w = szilardCycle(error, place, SPEED, s.rng).work;
          s.sum[i] += w;
          s.squares[i] += w * w;
        });
        s.n++;
      }
      redraw();
      return s.n < CYCLES;
    },
    visible && !done,
    { budgetMs: 7, onDone: () => setDone(true) },
  );

  const best = szilardBest(error);
  const here = szilardMean(error, stop);
  const top = 0.8;
  const bottom = -1.2;

  const plotOf = (w: number, h: number) => makePlot(w, h, [0, 1], [bottom, top], { left: 48, right: 14, top: 14, bottom: 38 });
  const stopRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotOf(w, h);
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [-1, -0.5, 0, 0.5], { xLabel: 'where the piston stops (share of the box)', yLabel: 'average work, kT', fmtY: (v) => fixed(v, 1) });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      drawCurve(ctx, plot, Array.from({ length: 199 }, (_, i): [number, number] => [(i + 1) / 200, szilardMean(error, (i + 1) / 200)]), INK.exact, 2, [6, 4]);
      if (sums.n > 2) {
        STOPS.forEach((place, i) => {
          const mean = sums.sum[i] / sums.n;
          if (mean < bottom) return;
          errorDot(ctx, plot, place, mean, Math.sqrt(Math.max(0, sums.squares[i] / sums.n - mean * mean) / (sums.n - 1)), INK.measured, 3);
        });
      }
      disc(ctx, plot.x(best.stop), plot.y(best.work), 5, INK.exact);
      label(ctx, 'best', plot.x(best.stop), plot.y(best.work) - 13, INK.exact, 'center');
      line(ctx, plot.x(stop), plot.top, plot.x(stop), plot.top + plot.height, INK.work, 1.5, [3, 3]);
      disc(ctx, plot.x(stop), clamp(plot.y(here), plot.top, plot.top + plot.height), 7, INK.work);
    },
    [tick, error, stop],
  );
  const drag = useDrag((px) => {
    const el = stopRef.current;
    if (el) setStop(clamp(plotOf(el.clientWidth, el.clientHeight).xInv(px), 0.02, 0.98));
  });

  const worthOf = (w: number, h: number) => makePlot(w, h, [0, 0.5], [0, 0.8], { left: 48, right: 14, top: 14, bottom: 38 });
  const worthRef = useCanvas(
    (ctx, w, h) => {
      const plot = worthOf(w, h);
      drawAxes(ctx, plot, [0, 0.1, 0.2, 0.3, 0.4, 0.5], [0, 0.2, 0.4, 0.6, 0.8], { xLabel: 'chance that the bit is wrong', yLabel: 'best work, kT', fmtY: (v) => fixed(v, 1) });
      line(ctx, plot.left, plot.y(Math.LN2), plot.left + plot.width, plot.y(Math.LN2), INK.muted, 1, [3, 4]);
      label(ctx, 'ln 2', plot.left + plot.width - 6, plot.y(Math.LN2) - 9, INK.dim, 'right');
      drawCurve(ctx, plot, Array.from({ length: 101 }, (_, i): [number, number] => [i / 200, szilardBest(i / 200).work]), INK.exact, 2, [6, 4]);
      disc(ctx, plot.x(error), plot.y(best.work), 7, INK.accent);
    },
    [error],
  );
  const dragError = useDrag((px) => {
    const el = worthRef.current;
    if (!el) return;
    const value = Math.round(clamp(worthOf(el.clientWidth, el.clientHeight).xInv(px), 0, 0.5) * 100) / 100;
    if (value !== error) choose(value);
  });

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={stopRef} className="h-[280px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`Average work against where the piston stops. At ${fixed(stop, 2)} it is ${fixed(here, 2)} kT; the best is ${fixed(best.work, 2)} at ${fixed(best.stop, 2)}.`} {...drag} />
        <canvas ref={worthRef} className="h-[280px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`Best work against the chance that the bit is wrong: ${fixed(best.work, 2)} kT at ${fixed(error, 2)}`} {...dragError} />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Chance that the bit is wrong" value={error} displayValue={`${fixed(100 * error, 0)}%`} min={0} max={0.5} step={0.01} onValueChange={choose} />
          <LabeledSlider label="Where the piston stops" value={stop} displayValue={fixed(stop, 2)} min={0.02} max={0.98} step={0.01} tone="amber" onValueChange={setStop} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setStop(clamp(best.stop, 0.02, 0.98))}>
            Stop at the best place
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(here, 3)} kT`} label="average work where you stop, slow limit" tone="amber" alarming={here < 0} />
          <DemoStat value={`${fixed(best.work, 3)} kT`} label={`the best, stopping at ${fixed(best.stop, 2)}`} tone="teal" />
          <DemoStat value={`${fixed(best.work / Math.LN2, 3)} bit`} label="information the bit really carries, 1 − H(error)/ln 2" />
          <DemoStat value={String(sums.n)} label={`cycles simulated at each of ${STOPS.length} stopping places${done ? '' : ', counting'}`} />
        </div>
        <DemoCallout>
          {error >= 0.495
            ? 'A bit that is wrong half the time says nothing, and is worth nothing. The best plan is to leave the piston in the middle.'
            : error === 0
              ? 'A bit you can trust completely: go all the way, and collect kT ln 2.'
              : 'Trust the bit, but not further than it deserves. Stop the piston where the two sides are as likely as you believe them to be. Then nothing is wasted when it is taken out, and you have been paid exactly for what you knew.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            exact, slow piston
          </Key>
          <Key colour={INK.measured}>simulated</Key>
          <Key colour={INK.work}>your stopping place</Key>
        </Legend>
        <DemoNote>
          The partition starts in the middle and is moved away from the side where the particle is believed to be. If the belief is wrong it squeezes the
          particle instead, which costs work without limit as the space goes to nothing. Simulated with the piston at {SPEED} of the thermal speed, which
          loses a little, most where the squeeze is tightest. Drag on either chart.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
