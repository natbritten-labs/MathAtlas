'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { cabs, signalAt, windSignal, windingCentre, windingCentreExact, type Component } from '@/lib/fourier/complex';

/**
 * Multiply a signal by e^(−2πiνt) and it winds round the origin, ν turns a second. Its centre of
 * mass is the Fourier coefficient at ν: near the origin for most ν, pulled off-centre when ν
 * matches a frequency in the signal. Sweeping ν draws the spectrum.
 */

type SignalId = 'one' | 'two' | 'offset';
const SIGNALS: { value: SignalId; label: string; parts: Component[] }[] = [
  { value: 'one', label: '2 Hz', parts: [{ amp: 1, freq: 2, phase: 0 }] },
  {
    value: 'two',
    label: '2 Hz + 3 Hz',
    parts: [
      { amp: 0.7, freq: 2, phase: 0 },
      { amp: 0.5, freq: 3, phase: 1 },
    ],
  },
  {
    value: 'offset',
    label: 'Offset + 1.5 Hz',
    parts: [
      { amp: 0.5, freq: 0, phase: 0 },
      { amp: 0.6, freq: 1.5, phase: 0.4 },
    ],
  },
];

const PLANE = 300;
const NU_MAX = 5;
const W = 440;
const SIG_H = 130;
const SPEC_H = 190;

export function WindingMachine() {
  const [signal, setSignal] = useState<SignalId>('two');
  const [nu, setNu] = useState(1.2);
  const [duration, setDuration] = useState(3);
  const parts = SIGNALS.find((s) => s.value === signal)!.parts;

  const samples = Math.round(400 * duration);
  const wound = useMemo(() => windSignal(parts, nu, duration, samples), [parts, nu, duration, samples]);
  const centre = useMemo(() => windingCentre(parts, nu, duration, samples), [parts, nu, duration, samples]);
  const exact = windingCentreExact(parts, nu, duration);
  const spectrum = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i <= 500; i++) {
      const v = (NU_MAX * i) / 500;
      xs.push(v);
      ys.push(cabs(windingCentreExact(parts, v, duration)));
    }
    return { xs, ys };
  }, [parts, duration]);

  const reach = parts.reduce((s, p) => s + Math.abs(p.amp), 0) * 1.1 || 1;
  // Leave a band at the top for the label, so the loops never run under it.
  const scale = (PLANE / 2 - 24) / reach;
  const px = (re: number) => PLANE / 2 + re * scale;
  const py = (im: number) => PLANE / 2 - im * scale;
  const windPath = wound.map((p, i) => `${i ? 'L' : 'M'}${px(p.re).toFixed(1)},${py(p.im).toFixed(1)}`).join('');

  const specMax = Math.max(0.6, ...spectrum.ys) * 1.1;
  const spec = makeFrame(W, SPEC_H, [0, NU_MAX], [0, specMax], { left: 36, top: 26, bottom: 34 });
  const sig = makeFrame(W, SIG_H, [0, duration], [-reach, reach], { left: 36, top: 26, bottom: 34 });

  const size = cabs(centre);
  // A component counts as matched only within a small fraction of the peak width 1/T, so the callout's
  // "half the amplitude" stays true for long signals, whose peaks are narrow.
  const tolerance = Math.min(0.051, 0.15 / duration);
  const match = parts.find((p) => Math.abs(p.freq - nu) < tolerance);
  let message: string;
  if (match && match.freq === 0)
    message = `At ν = 0 nothing is wound: the centre of mass is just the average of the signal, ${fmt(centre.re, 3)}. That is the constant term, the coefficient at frequency 0.`;
  else if (match)
    message = `ν matches the ${fmt(match.freq, 1)} Hz component: every lap of the winding puts its peaks on the same side, so the wound curve is lopsided and its centre sits ${fmt(size, 3)} from the origin, close to half the component’s amplitude (${fmt(match.amp / 2, 3)}); the other components leak in a little over a finite stretch. Its angle is the component’s phase.`;
  else if (size < 0.03)
    message = `At ν = ${fmt(nu, 2)} the winding spreads the signal evenly round the origin, and its centre of mass is close to 0 (${fmt(size, 3)}). There is no ${fmt(nu, 2)} Hz in this signal.`;
  else
    message = `Near a frequency in the signal the balance is imperfect, and the centre drifts out to ${fmt(size, 3)}. Over a longer stretch of signal the peaks in the sky-blue spectrum get narrower: each is about 1/T = ${fmt(1 / duration, 2)} Hz wide.`;

  return (
    <DemoFrame embedId="complex-exponentials">
      <div className="grid gap-3 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <svg viewBox={`0 0 ${PLANE} ${PLANE}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The signal wound round the origin, with its centre of mass">
          <line x1={0} x2={PLANE} y1={PLANE / 2} y2={PLANE / 2} stroke={INK.axis} />
          <line x1={PLANE / 2} x2={PLANE / 2} y1={0} y2={PLANE} stroke={INK.axis} />
          <path d={windPath} fill="none" stroke={INK.signal} strokeWidth={1.2} strokeOpacity={0.8} />
          <line x1={PLANE / 2} y1={PLANE / 2} x2={px(centre.re)} y2={py(centre.im)} stroke={INK.spectrum} strokeWidth={2.5} />
          <circle cx={px(centre.re)} cy={py(centre.im)} r={6} fill={INK.spectrum} />
          <circle cx={px(exact.re)} cy={py(exact.im)} r={9} fill="none" stroke={INK.exact} strokeDasharray="2 2" />
          <text x={8} y={18} fontSize={11} fill={INK.dim}>
            <SvgMathText>{`g(t)·e^(−2πiνt), ν = ${fmt(nu, 2)}`}</SvgMathText>
          </text>
        </svg>
        <div className="space-y-2">
          <svg viewBox={`0 0 ${W} ${SIG_H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The signal over time">
            <Axes frame={sig} yTicks={[]} />
            <text x={sig.right} y={sig.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
              seconds
            </text>
            <path d={functionPath((t) => signalAt(parts, t), sig, 600)} fill="none" stroke={INK.signal} strokeWidth={1.8} />
            <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.signal}>
              the signal g(t)
            </text>
          </svg>
          <svg viewBox={`0 0 ${W} ${SPEC_H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Distance of the centre of mass from the origin against winding frequency">
            <Axes frame={spec} />
            <text x={spec.right} y={spec.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
              winding frequency ν (Hz)
            </text>
            <path d={linePath(spectrum.xs, spectrum.ys, spec)} fill="none" stroke={INK.spectrum} strokeWidth={2} />
            <line x1={spec.x(nu)} x2={spec.x(nu)} y1={spec.top} y2={spec.bottom} stroke={INK.highlight} strokeOpacity={0.6} />
            <circle cx={spec.x(nu)} cy={spec.y(size)} r={5} fill={INK.highlight} />
            <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.spectrum}>
              distance of the centre from 0
            </text>
          </svg>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(size, 3)} label="|centre of mass|" />
          <DemoStat value={`${fmt((Math.atan2(centre.im, centre.re) * 180) / Math.PI, 0)}°`} label="its angle" />
          <DemoStat value={fmt(Math.hypot(centre.re - exact.re, centre.im - exact.im), 6)} label="sum vs exact integral" />
        </div>
        <DemoCallout tone={match ? 'cyan' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Signal" options={SIGNALS} value={signal} onValueChange={setSignal} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="winding frequency ν" value={nu} min={0} max={NU_MAX} step={0.01} onValueChange={setNu} displayValue={`${fmt(nu, 2)} Hz`} />
          <LabeledSlider label="length of signal T" value={duration} min={1} max={8} step={0.5} onValueChange={setDuration} displayValue={`${fmt(duration, 1)} s`} />
        </div>
        <DemoNote>
          {`The centre of mass is the average of ${samples} wound points, (1/T)∫ g(t)e^(−2πiνt) dt by the rectangle rule; the dashed green ring is the same integral done exactly. The sky-blue curve is its distance from 0 for every ν, which is, up to the factor 1/T, the magnitude of the Fourier transform of the stretch of signal shown.`}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
