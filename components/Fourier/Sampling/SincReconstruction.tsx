'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { sinc, sincInterpolate } from '@/lib/fourier/sampling';

/**
 * Whittaker–Shannon reconstruction: each sample contributes a sinc centred on it, and their sum
 * passes through every sample. For a signal with no frequencies at or above fₛ/2 the sum is the
 * signal itself between the samples too. The demo samples over a long stretch and shows the
 * middle, so the reader controls truncation with the "terms" slider rather than by accident.
 */

type SignalKind = 'smooth' | 'corner';
const T_VIEW: [number, number] = [0, 3];
const T_SAMPLED: [number, number] = [-30, 33];

/** Band-limited: three sines, the fastest at 2.5 Hz. */
const smooth = (t: number) => 0.6 * Math.sin(2 * Math.PI * 0.7 * t + 0.4) + 0.35 * Math.sin(2 * Math.PI * 1.6 * t) + 0.25 * Math.cos(2 * Math.PI * 2.5 * t + 1);
/** A triangle wave: corners mean harmonics at every frequency, so no rate is enough. */
const corner = (t: number) => {
  const u = (((t / 1.5) % 1) + 1) % 1;
  return 1.6 * Math.abs(u - 0.5) - 0.4;
};

export function SincReconstruction() {
  const [kind, setKind] = useState<SignalKind>('smooth');
  const [fs, setFs] = useState(6.5);
  const [terms, setTerms] = useState(40);
  const [showSincs, setShowSincs] = useState(true);
  const f = kind === 'smooth' ? smooth : corner;
  const fmax = 2.5;

  const n0 = Math.ceil(T_SAMPLED[0] * fs);
  const n1 = Math.floor(T_SAMPLED[1] * fs);
  const samples = useMemo(() => Float64Array.from({ length: n1 - n0 + 1 }, (_, i) => f((n0 + i) / fs)), [f, fs, n0, n1]);

  const frame = makeFrame(560, 230, T_VIEW, [-1.3, 1.3], { left: 34, bottom: 26 });
  const errFrame = makeFrame(560, 90, T_VIEW, [-0.5, 0.5], { left: 34, bottom: 22 });
  const grid = useMemo(() => Float64Array.from({ length: 601 }, (_, i) => T_VIEW[0] + ((T_VIEW[1] - T_VIEW[0]) * i) / 600), []);
  // sincInterpolate counts samples from t = 0, so shift the time origin to the first sample.
  const recVals = useMemo(() => grid.map((t) => sincInterpolate(samples, fs, t - n0 / fs, terms)), [grid, samples, fs, n0, terms]);
  const errVals = grid.map((t, i) => recVals[i] - f(t));
  let maxErr = 0;
  for (const e of errVals) maxErr = Math.max(maxErr, Math.abs(e));

  const visible: number[] = [];
  for (let n = Math.ceil(T_VIEW[0] * fs); n <= Math.floor(T_VIEW[1] * fs); n++) visible.push(n);

  const above = fs > 2 * fmax;
  let message: string;
  if (kind === 'corner')
    message = `A triangle wave has corners, so its Fourier series never ends: there are frequencies above any Nyquist limit, and the reconstruction misses by up to ${fmt(maxErr, 3)}, worst at the corners. Raising the rate shrinks the error but never removes it.`;
  else if (!above)
    message = `The signal has a component at ${fmax} Hz, and ${fmt(fs, 1)} samples a second is not more than twice that. That component aliases, and the sinc sum, though it still passes through every yellow sample, is a different signal: error up to ${fmt(maxErr, 2)}.`;
  else if (terms < 6)
    message = `The rate is above the Nyquist rate, but only ${terms} sample${terms === 1 ? '' : 's'} on each side contribute. The sincs decay only like 1/t, so a short sum leaves an error of ${fmt(maxErr, 3)}. Add terms.`;
  else
    message = `${fmt(fs, 1)} samples a second is more than twice the top frequency of ${fmax} Hz, so the sum of sincs rebuilds the signal between the samples too: largest error ${maxErr.toExponential(1)}${maxErr > 1e-3 ? ', shrinking as more terms are used' : ''}.`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <svg viewBox={`0 0 ${frame.width} ${frame.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The signal, its samples, one sinc per sample, and their sum">
          <Axes frame={frame} xLabel="time (s)" />
          {showSincs &&
            visible.map((n) => {
              const v = samples[n - n0];
              return <path key={n} d={functionPath((t) => v * sinc(fs * t - n), frame, 300)} fill="none" stroke={INK.approx} strokeOpacity={0.28} strokeWidth={1} />;
            })}
          <path d={functionPath(f, frame, 600)} fill="none" stroke={INK.signal} strokeWidth={3} strokeOpacity={0.6} />
          <path d={linePath(grid, recVals, frame)} fill="none" stroke={INK.approx} strokeWidth={1.8} />
          {visible.map((n) => (
            <circle key={n} cx={frame.x(n / fs)} cy={frame.y(samples[n - n0])} r={3.8} fill={INK.highlight} />
          ))}
        </svg>
        <svg viewBox={`0 0 ${errFrame.width} ${errFrame.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Reconstruction minus signal">
          <Axes frame={errFrame} yTicks={[-0.5, 0, 0.5]} yLabel="error" />
          <path d={linePath(grid, errVals, errFrame)} fill="none" stroke={INK.error} strokeWidth={1.5} />
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(fs, 1)} Hz`} label="sampling rate" />
          <DemoStat value={kind === 'smooth' ? `${fmt(2 * fmax, 0)} Hz` : 'none'} label="Nyquist rate of the signal" />
          <DemoStat value={maxErr < 1e-3 ? maxErr.toExponential(1) : fmt(maxErr, 3)} label="largest error on screen" alarming={maxErr > 0.05} />
        </div>
        <DemoCallout tone={maxErr > 0.05 ? 'rose' : 'emerald'}>{message}</DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Signal"
            options={[
              { value: 'smooth', label: 'Band-limited (top 2.5 Hz)' },
              { value: 'corner', label: 'Triangle wave' },
            ]}
            value={kind}
            onValueChange={setKind}
          />
          <ToggleButton pressed={showSincs} onPressedChange={setShowSincs}>
            Show each sinc
          </ToggleButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="sampling rate" value={fs} min={2} max={14} step={0.1} displayValue={`${fmt(fs, 1)} Hz`} onValueChange={setFs} tone="amber" />
          <LabeledSlider label="terms on each side" value={terms} min={1} max={150} onValueChange={setTerms} />
        </div>
        <DemoNote>
          Violet is the signal, yellow its samples, faint amber the sinc of each sample (scaled by it), and bright amber their sum. The signal is sampled from
          t = −30 to 33 s and only the middle is shown, so edge effects come only from the terms slider. Error is reconstruction minus signal.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
