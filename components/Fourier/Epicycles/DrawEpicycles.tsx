'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { useLoop } from '@/components/Fourier/shared/kit';
import { chainAt, drawingRadius, errorByCount, traceCurve } from '@/lib/fourier/epicycles';
import { CURVE_OPTIONS, CurvePad, SAMPLES, curvePath, toPx, toPy, useCurve } from './CurvePad';

/**
 * Draw a closed curve and watch a chain of rotating circles redraw it. Each circle is one term of
 * the curve's discrete Fourier transform; the slider sets how many are used, largest first.
 */

const MAX_DRAWN_CIRCLES = 80;

export function DrawEpicycles() {
  const curve = useCurve('heart');
  const [count, setCount] = useState(20);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [t, setT] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useLoop(ref, running, (dt) => setT((x) => (x + (dt * speed) / 8) % 1));

  const total = curve.cycles.length;
  const used = Math.min(count, total);
  const trace = useMemo(() => (total ? traceCurve(curve.cycles, used, 600) : []), [curve.cycles, used, total]);
  const joints = total ? chainAt(curve.cycles, used, t) : [];
  const pen = joints[joints.length - 1];
  const errors = useMemo(() => errorByCount(curve.cycles), [curve.cycles]);
  const size = drawingRadius(curve.samples);
  const relErr = size > 0 ? (errors[used] ?? 0) / size : 0;
  const doneUpTo = Math.round(t * 600);

  let message: string;
  if (curve.raw.length === 0) message = 'Nothing to draw yet. Drag in the square to draw a closed curve; letting go joins the end back to the start.';
  else if (size < 1e-9)
    message = 'A single point is one circle of radius 0 that never moves: every Fourier coefficient except the centre is zero. Drag to draw a longer curve.';
  else if (used <= 2)
    message =
      used === 1
        ? 'With only the centre term the pen sits still at the curve’s centre of mass, the average of its points. Add circles.'
        : 'With the centre and the largest circle, one turning arrow can only trace a circle: the circle that best fits the curve. Add more.';
  else if (relErr > 0.05)
    message = `${used} circles, largest first. The amber path has the right overall shape but misses details: its RMS distance from your curve is ${fmt(relErr * 100, 1)}% of the curve’s size. Corners and sharp turns need many small, fast circles.`;
  else
    message = `${used} circles redraw the curve to within ${fmt(relErr * 100, 2)}% of its size.${
      curve.crossings > 0 ? ` The curve crosses itself ${curve.crossings} time${curve.crossings === 1 ? '' : 's'} (counting each pair of crossing strands); the transform does not mind, since it only sees a sequence of points.` : ''
    } With all ${total} circles the path passes exactly through all ${SAMPLES} sample points.`;

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <CurvePad onDrawn={curve.setDrawn} label="Drawing area: drag to draw a closed curve; rotating circles redraw it">
          <path d={curvePath(curve.raw, true)} fill="none" stroke={INK.signal} strokeWidth={1.5} strokeOpacity={0.55} />
          <path d={curvePath(trace)} fill="none" stroke={INK.approx} strokeWidth={1.2} strokeOpacity={0.35} />
          <path d={curvePath(trace.slice(0, doneUpTo + 1))} fill="none" stroke={INK.approx} strokeWidth={2.2} />
          {joints.slice(1, MAX_DRAWN_CIRCLES + 1).map((j, i) => {
            const centre = joints[i];
            const r = curve.cycles[i].radius;
            if (i === 0) return null; // the centre term is a fixed offset, not a circle
            return <circle key={i} cx={toPx(centre[0])} cy={toPy(centre[1])} r={(r / 2.4) * 400} fill="none" stroke={INK.spectrum} strokeOpacity={0.35} />;
          })}
          {joints.length > 1 && <path d={curvePath(joints.slice(1))} fill="none" stroke={INK.spectrum} strokeWidth={1} />}
          {pen && <circle cx={toPx(pen[0])} cy={toPy(pen[1])} r={4} fill={INK.approx} />}
        </CurvePad>
        <div className="space-y-3 text-sm">
          <DemoStat value={`${used} of ${total}`} label="circles used, largest first" />
          <DemoStat value={`${fmt(relErr * 100, 2)}%`} label="RMS error, share of the curve’s size" />
          <DemoStat value={curve.raw.length ? curve.crossings : '—'} label="self-crossings (pairs of strands)" />
          <p className="text-xs text-muted-foreground">
            Violet: the curve. Sky blue: the circles, each riding on the last. Amber: the path the last one traces.
          </p>
        </div>
      </div>
      <DemoControls>
        <DemoCallout tone={relErr < 0.01 && size > 0 ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Curve" options={CURVE_OPTIONS} value={curve.choice} onValueChange={curve.choose} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="number of circles" value={count} min={1} max={SAMPLES} onValueChange={setCount} />
          <LabeledSlider label="speed" value={speed} min={0.25} max={3} step={0.25} onValueChange={setSpeed} displayValue={`${fmt(speed, 2)}×`} />
        </div>
        <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</ActionButton>
        <DemoNote>
          The curve is resampled at {SAMPLES} points equally spaced along its length, and its discrete Fourier transform gives one circle per frequency from
          −128 to 127 turns per lap. Circles are added largest first; only the first {MAX_DRAWN_CIRCLES} are outlined, since the rest are too small to see.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
