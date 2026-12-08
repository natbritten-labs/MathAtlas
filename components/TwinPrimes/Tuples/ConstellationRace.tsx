'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import {
  PATTERNS,
  constellationPrediction,
  constellationProgress,
  createConstellationScan,
  runConstellationScanFor,
  singularSeries,
  type ConstellationScan,
} from '@/lib/twin-primes/constellations';
import { logCheckpoints } from '@/lib/twin-primes/twin-scan';
import { INK, drawAxes, drawCurve, label, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Six prime constellations counted live, each divided by its Hardy–Littlewood prediction
 * 𝔖(H) ∫₂ˣ dt/(log t)^k. If the k-tuple conjecture is right, every line drifts towards 1.
 */

const COLOURS = ['#c084fc', '#38bdf8', '#fbbf24', '#34d399', '#2dd4bf', '#fb7185'];
const LIMITS = [
  { value: 7, label: '10⁷' },
  { value: 8, label: '10⁸' },
] as const;
const Y_RANGE: [number, number] = [0.4, 1.2];

export function ConstellationRace() {
  const [limitExp, setLimitExp] = useState<7 | 8>(7);
  const [focus, setFocus] = useState(0);
  const scanRef = useRef<ConstellationScan | null>(null);
  const [tick, setTick] = useState({ version: 0, running: false, progress: 0 });
  const series = useMemo(() => PATTERNS.map((p) => singularSeries(p.offsets, 100_000)), []);

  const start = useCallback((exp: number) => {
    scanRef.current = createConstellationScan(logCheckpoints(10 ** exp, 10).filter((x) => x >= 100));
    setTick((t) => ({ version: t.version + 1, running: true, progress: 0 }));
  }, []);

  useEffect(() => start(7), [start]);

  useChunkedLoop(
    (budget) => {
      const s = scanRef.current;
      if (!s) return false;
      const more = runConstellationScanFor(s, budget);
      setTick((t) => ({ version: t.version + 1, running: more, progress: constellationProgress(s) }));
      return more;
    },
    tick.running,
    { budgetMs: 12 }
  );

  const snaps = useMemo(() => {
    const s = scanRef.current;
    return s ? s.snapshots.slice() : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick.version]);

  const ratios = useMemo(
    () =>
      snaps.map((snap) => ({
        x: snap.x,
        counts: snap.counts,
        predictions: PATTERNS.map((p, i) => constellationPrediction(p.offsets, snap.x, series[i])),
      })),
    [snaps, series]
  );
  const last = ratios.length ? ratios[ratios.length - 1] : null;
  const top = limitExp;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2, top], Y_RANGE, { left: 48, right: 14, top: 14, bottom: 38 });
      const xt: number[] = [];
      for (let k = 2; k <= top; k++) xt.push(k);
      drawAxes(ctx, plot, xt, [0.4, 0.6, 0.8, 1, 1.2], {
        xLabel: 'x (smallest member up to x)',
        yLabel: 'count ÷ prediction',
        fmtX: (v) => `10${superscript(v)}`,
        fmtY: (v) => v.toFixed(1),
      });
      drawCurve(ctx, plot, [[2, 1], [top, 1]], INK.prediction, 1.5, [6, 4]);
      PATTERNS.forEach((_, i) => {
        const pts: [number, number][] = ratios.map((r) => [Math.log10(r.x), r.predictions[i] > 0 ? r.counts[i] / r.predictions[i] : Number.NaN]);
        drawCurve(ctx, plot, pts, COLOURS[i], i === focus ? 3 : 1.4);
      });
      if (!ratios.length) label(ctx, 'sieving…', plot.left + 12, plot.top + 14, INK.dim);
    },
    [ratios, focus, top]
  );

  const pat = PATTERNS[focus];
  const count = last ? last.counts[focus] : 0;
  const pred = last ? last.predictions[focus] : 0;
  const ratio = pred > 0 ? count / pred : 0;
  const spread = last
    ? PATTERNS.map((_, i) => (last.predictions[i] > 0 ? last.counts[i] / last.predictions[i] : 1)).reduce(
        (acc, r) => [Math.min(acc[0], r), Math.max(acc[1], r)],
        [Infinity, -Infinity]
      )
    : null;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[300px] w-full sm:h-[340px]" role="img" aria-label="Counts of six prime constellations divided by their Hardy–Littlewood predictions" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={last ? grouped(last.x) : '—'} label="counted up to" />
          <DemoStat value={grouped(count)} label={pat.name} />
          <DemoStat value={grouped(Math.round(pred))} label="Hardy–Littlewood prediction" tone="amber" />
          <DemoStat value={pred > 0 ? ratio.toFixed(4) : '—'} label="ratio" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="how far to count"
            options={LIMITS}
            value={limitExp}
            onValueChange={(v) => {
              setLimitExp(v);
              start(v);
            }}
          />
          <ActionButton onClick={() => start(limitExp)}>count again</ActionButton>
        </div>
        {tick.running && (
          <div className="h-2 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${tick.progress * 100}%` }} />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {PATTERNS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setFocus(i)}
              className="rounded border px-2 py-1 text-xs"
              style={{ borderColor: COLOURS[i], background: i === focus ? `${COLOURS[i]}33` : 'transparent', color: COLOURS[i] }}
            >
              {p.name}
            </button>
          ))}
        </div>
        <Legend>
          <Key colour={INK.prediction} dashed>
            prediction (ratio 1)
          </Key>
          <Key colour={COLOURS[focus]}>highlighted pattern</Key>
        </Legend>
        <DemoCallout tone="purple">
          {last
            ? `Up to ${grouped(last.x)} there are ${grouped(count)} ${pat.name}; Hardy and Littlewood predict ${grouped(Math.round(pred))} from the singular series 𝔖 = ${series[focus].toFixed(4)} alone, a ratio of ${ratio.toFixed(4)}. Across all six patterns the ratios run from ${spread![0].toFixed(3)} to ${spread![1].toFixed(3)}${tick.running ? ' so far' : ''}. Notice that cousins match twins almost exactly (the same 𝔖) while sexy pairs are twice as common, because 6 is divisible by 3. The longer patterns start furthest below 1, because for small x the integral of 1/(log t)^k overshoots, but every line climbs towards 1; by 10⁸ all six are within 1%. Nothing here is proved: not even one of these patterns is known to occur infinitely often.`
            : 'Sieving the first numbers…'}
        </DemoCallout>
        <DemoNote>
          Counted by smallest member p ≤ x. The two triplet shapes have the same constant, as do twins and cousins. Counts up to 10⁸ match OEIS A007508 (twins), A152052 (cousins), A055737 (triplets) and A050258 (quadruplets) at every power of ten. OEIS data © The OEIS Foundation, CC BY-SA 4.0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
