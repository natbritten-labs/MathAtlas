'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK, colourOf } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { PRESETS, circlesFor, drawingRadius, epicycles, errorByCount, presetCurve, resampleClosed, traceCurve } from '@/lib/fourier/epicycles';
import { CURVE_OPTIONS, CurvePad, SAMPLES, curvePath, useCurve } from './CurvePad';

/**
 * Error against the number of circles, on logarithmic axes, for the chosen curve and faintly for
 * every preset. Smooth curves fall off a cliff; curves with corners fall along a straight line,
 * a power law, like the coefficients of a wave with corners.
 */

const W = 420;
const H = 280;
const LOG_MIN = -6;

export function ErrorCurve() {
  const curve = useCurve('figure-eight');
  const [count, setCount] = useState(12);

  const size = drawingRadius(curve.samples);
  const errors = useMemo(() => errorByCount(curve.cycles), [curve.cycles]);
  const presets = useMemo(
    () =>
      PRESETS.filter((p) => p.id !== 'circle').map((p) => {
        const s = resampleClosed(presetCurve(p.id), SAMPLES);
        return { id: p.id, label: p.label, errors: errorByCount(epicycles(s)), size: drawingRadius(s) };
      }),
    [],
  );
  const total = curve.cycles.length;
  const used = Math.min(count, total);
  const trace = useMemo(() => (total ? traceCurve(curve.cycles, used, 500) : []), [curve.cycles, used, total]);

  const plot = makeFrame(W, H, [0, Math.log10(SAMPLES)], [LOG_MIN, 0.2], { left: 44, right: 16, top: 26, bottom: 34 });
  const logCurve = (errs: Float64Array, s: number) => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let m = 1; m < errs.length; m++) {
      const v = s > 0 ? errs[m] / s : 0;
      if (v <= 10 ** LOG_MIN) break;
      xs.push(Math.log10(m));
      ys.push(Math.log10(v));
    }
    return { xs, ys };
  };
  const mine = logCurve(errors, size);
  const rel = size > 0 ? (errors[used] ?? 0) / size : 0;
  const need1 = size > 0 ? circlesFor(errors, size, 0.01) : 0;
  const need01 = size > 0 ? circlesFor(errors, size, 0.001) : 0;
  // Local slope of the error between m and 2m, a measured power law.
  const slopeAt = (m: number) => (errors[2 * m] > 0 && errors[m] > 0 ? Math.log(errors[2 * m] / errors[m]) / Math.log(2) : NaN);
  const slope = used >= 4 && 2 * used < errors.length ? slopeAt(used) : NaN;

  // Circles of any real size. A symmetric curve such as the square uses only a fraction of the
  // frequencies, and its error drops to rounding level once they are all in.
  const nonzero = curve.cycles.filter((c) => c.radius > 1e-9 * size).length;
  // Smooth or cornered, judged over the whole curve: doubling from 40 to 80 circles cuts a smooth
  // curve's error by far more than a power law with corners would. Only meaningful while circles
  // of real size remain beyond 80.
  const smooth = nonzero > 80 && errors.length > 80 && errors[40] / errors[80] > 8;

  let message: string;
  if (!total || size < 1e-9) message = 'A curve with no size has nothing to approximate. Pick a curve or drag to draw one.';
  else if (rel < 1e-6)
    message =
      used >= nonzero && nonzero < total
        ? `At ${used} circles the error is gone, up to rounding. This curve has only ${nonzero} circles of any size: its symmetry rules every other frequency out, so once they are all in there is nothing left to add.`
        : `At ${used} circles the error has fallen below a millionth of the curve’s size.`;
  else if (rel < 1e-4) message = `At ${used} circles the error is already below a ten-thousandth of the curve’s size; what is left are details far too small to see.`;
  else
    message = `At ${used} circles the error is ${fmt(rel * 100, 3)}% of the size; 1% takes ${need1} circles and 0.1% takes ${need01}. ${
      Number.isFinite(slope) ? `Doubling the circles from here cuts the error by a factor of ${fmt(2 ** -slope, 1)}. ` : ''
    }${
      smooth
        ? 'Further along the curve bends down ever more steeply: faster than any power law, the mark of a smooth curve.'
        : nonzero <= 80
          ? `Until all ${nonzero} circles of real size are in, the curve stays close to a straight line, a power law set by the corners; then the error drops to nothing, because symmetry rules out every other frequency.`
          : 'Further along the curve stays close to a straight line, a power law: corners or sharp turns are slowing it down.'
    }`;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="RMS error against the number of circles on logarithmic axes">
          <Axes
            frame={plot}
            xTicks={[0, 1, 2, Math.log10(256)]}
            formatX={(v) => String(Math.round(10 ** v))}
            yTicks={[-6, -4, -2, 0]}
            formatY={(v) => (v === 0 ? '1' : `10${String(v).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`)}
          />
          <text x={plot.right} y={plot.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            circles
          </text>
          {presets.map((p, i) =>
            p.id === curve.choice ? null : (
              <g key={p.id}>
                <path d={linePath(logCurve(p.errors, p.size).xs, logCurve(p.errors, p.size).ys, plot)} fill="none" stroke={colourOf(i + 1)} strokeOpacity={0.35} />
              </g>
            ),
          )}
          <line x1={plot.left} x2={plot.right} y1={plot.y(-2)} y2={plot.y(-2)} stroke={INK.exact} strokeDasharray="4 4" strokeOpacity={0.6} />
          <path d={linePath(mine.xs, mine.ys, plot)} fill="none" stroke={curve.choice === 'drawn' ? INK.highlight : INK.error} strokeWidth={2.4} />
          {rel > 10 ** LOG_MIN && <circle cx={plot.x(Math.log10(Math.max(1, used)))} cy={plot.y(Math.log10(rel))} r={5} fill={INK.highlight} />}
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            <tspan fill={INK.error}>RMS error ÷ size</tspan> · <tspan fill={INK.exact}>1% line</tspan> · faint: other presets
          </text>
        </svg>
        <CurvePad onDrawn={curve.setDrawn} label="The curve and its reconstruction; drag to draw your own">
          <path d={curvePath(curve.raw, true)} fill="none" stroke={INK.signal} strokeOpacity={0.5} strokeWidth={1.5} />
          <path d={curvePath(trace)} fill="none" stroke={INK.approx} strokeWidth={2} />
        </CurvePad>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(rel * 100, 3)}%`} label={`error with ${used} circles`} />
          <DemoStat value={size > 0 ? need1 : '—'} label="circles for 1%" />
          <DemoStat value={size > 0 ? need01 : '—'} label="circles for 0.1%" />
        </div>
        <DemoCallout tone={rel < 0.01 && size > 0 ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Curve" options={CURVE_OPTIONS} value={curve.choice} onValueChange={curve.choose} />
        <LabeledSlider label="circles" value={count} min={1} max={SAMPLES} onValueChange={setCount} />
        <DemoNote>
          The error is the root-mean-square distance between the {SAMPLES} sample points and the reconstruction, divided by the curve’s largest distance from
          its centre. By Parseval’s identity it is the square root of the sum of the squared radii left out, so the whole curve costs one transform.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
