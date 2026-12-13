'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, makeFrame } from '@/components/Fourier/shared/plot';
import { byFrequency, drawingRadius, errorByCount, traceCurve } from '@/lib/fourier/epicycles';
import { CURVE_OPTIONS, CurvePad, curvePath, useCurve } from './CurvePad';

/**
 * The circles as a spectrum: radius against signed frequency. Keeping the largest circles is the
 * best choice for any given number (Parseval), against the natural alternative of keeping the
 * slowest ones. Both reconstructions are drawn together.
 */

type Order = 'size' | 'frequency';
const W = 600;
const SHOWN = 40; // frequencies −SHOWN … SHOWN on the chart

export function CircleSpectrum() {
  const curve = useCurve('star');
  const [count, setCount] = useState(8);
  const [order, setOrder] = useState<Order>('size');

  const bySize = curve.cycles;
  const byFreq = useMemo(() => byFrequency(curve.cycles), [curve.cycles]);
  const total = bySize.length;
  const used = Math.min(count, total);
  const chosen = order === 'size' ? bySize : byFreq;
  const usedFreqs = useMemo(() => new Set(chosen.slice(0, used).map((c) => c.freq)), [chosen, used]);
  const errSize = useMemo(() => errorByCount(bySize), [bySize]);
  const errFreq = useMemo(() => errorByCount(byFreq), [byFreq]);
  const traceSize = useMemo(() => (total ? traceCurve(bySize, used, 500) : []), [bySize, used, total]);
  const traceFreq = useMemo(() => (total ? traceCurve(byFreq, used, 500) : []), [byFreq, used, total]);
  const size = drawingRadius(curve.samples) || 1;

  const maxR = Math.max(1e-9, ...bySize.filter((c) => c.freq !== 0).map((c) => c.radius));
  const spec = makeFrame(W, 226, [-SHOWN - 0.5, SHOWN + 0.5], [0, maxR * 1.08], { left: 40, right: 16, top: 26, bottom: 34 });
  const barW = Math.max(1.5, (spec.right - spec.left) / (2 * SHOWN + 1) - 2);

  const eS = errSize[used] ?? 0;
  const eF = errFreq[used] ?? 0;
  const zeroBars = bySize.filter((c) => c.freq !== 0 && c.radius < 1e-4 * size).length;

  let message: string;
  if (!total) message = 'Draw a closed curve, or pick one, to see its circles.';
  else if (eS === 0 && eF === 0) message = `With ${used} circles both orders already reproduce every sample point exactly.`;
  else if (Math.abs(eS - eF) < 1e-9 * size)
    message = `Here the largest ${used} circles are also the slowest ${used}, so both orders give the same picture: error ${fmt((eS / size) * 100, 2)}% of the size.`;
  else
    message = `With ${used} circles, keeping the largest gives an error of ${fmt((eS / size) * 100, 2)}% of the curve’s size; keeping the slowest gives ${fmt(
      (eF / size) * 100,
      2,
    )}%. Largest-first always wins: the squared error is exactly the sum of the squared radii left out, so dropping the smallest is best.${
      zeroBars > total / 3 ? ` Notice the gaps: ${zeroBars} circles are almost nothing, because the curve’s symmetry rules those frequencies out.` : ''
    }`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <svg viewBox={`0 0 ${W} ${spec.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Radius of each circle against its frequency, with the circles in use highlighted">
          <Axes frame={spec} xTicks={[-40, -20, -10, 0, 10, 20, 40]} yTicks={[]} />
          <text x={spec.right} y={spec.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            turns per lap
          </text>
          {bySize
            .filter((c) => Math.abs(c.freq) <= SHOWN && c.freq !== 0)
            .map((c) => (
              <rect
                key={c.freq}
                x={spec.x(c.freq) - barW / 2}
                y={spec.y(c.radius)}
                width={barW}
                height={Math.max(0, spec.y(0) - spec.y(c.radius))}
                fill={usedFreqs.has(c.freq) ? INK.spectrum : INK.muted}
                fillOpacity={usedFreqs.has(c.freq) ? 1 : 0.45}
              />
            ))}
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.spectrum}>
            radius of each circle · bright = in use
          </text>
        </svg>
        <div className="grid gap-3 sm:grid-cols-2">
          <CurvePad onDrawn={curve.setDrawn} label="Reconstruction keeping the largest circles; drag to draw your own curve">
            <path d={curvePath(curve.raw, true)} fill="none" stroke={INK.signal} strokeOpacity={0.5} strokeWidth={1.5} />
            <path d={curvePath(traceSize)} fill="none" stroke={INK.approx} strokeWidth={2} />
            <text x={10} y={20} fontSize={14} fill={INK.approx}>
              largest {used}
            </text>
          </CurvePad>
          <CurvePad onDrawn={curve.setDrawn} label="Reconstruction keeping the slowest circles; drag to draw your own curve">
            <path d={curvePath(curve.raw, true)} fill="none" stroke={INK.signal} strokeOpacity={0.5} strokeWidth={1.5} />
            <path d={curvePath(traceFreq)} fill="none" stroke={INK.error} strokeWidth={2} />
            <text x={10} y={20} fontSize={14} fill={INK.error}>
              slowest {used}
            </text>
          </CurvePad>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt((eS / size) * 100, 2)}%`} label="error, largest first" />
          <DemoStat value={`${fmt((eF / size) * 100, 2)}%`} label="error, slowest first" />
          <DemoStat value={zeroBars} label="circles under 0.01% of the size" />
        </div>
        <DemoCallout tone={eS < eF ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Curve" options={CURVE_OPTIONS} value={curve.choice} onValueChange={curve.choose} />
        <OptionGroup
          aria-label="Highlight on the chart"
          options={[
            { value: 'size', label: 'Highlight the largest' },
            { value: 'frequency', label: 'Highlight the slowest' },
          ]}
          value={order}
          onValueChange={setOrder}
        />
        <LabeledSlider label="circles kept" value={count} min={1} max={64} onValueChange={setCount} />
        <DemoNote>
          Errors come from Parseval’s identity for the DFT, the square root of the sum of squared radii left out, and the tests check this against the
          measured distance. The centre term counts as one of the circles kept. A curve with k-fold rotational symmetry needs (almost) only frequencies 1 more than a multiple of k: 4 for the square, 5 for the star.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
