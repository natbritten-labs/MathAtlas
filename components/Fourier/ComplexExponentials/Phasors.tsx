'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, makeFrame } from '@/components/Fourier/shared/plot';
import { useLoop } from '@/components/Fourier/shared/kit';
import { cis, cscale, sinePhasors } from '@/lib/fourier/complex';

/**
 * e^(iωt) as an arrow turning round the circle, whose shadows on the two axes are cos ωt and
 * sin ωt; and a real sine as two arrows turning opposite ways, whose sum stays on the real axis.
 */

type Mode = 'one' | 'two';
const SIZE = 300;
const R = 110;
const W = 420;
const SPAN = 4 * Math.PI; // seconds of history in the trace
const NOTE =
  'The arrows are computed from e^(iθ) = cos θ + i sin θ at each frame; the two-arrow split is A sin u = (A/2)e^(i(u − π/2)) + (A/2)e^(−i(u − π/2)). The imaginary part of the sum is computed, not assumed: it is zero up to rounding error of about 10⁻¹⁶.';

export function Phasors() {
  const [mode, setMode] = useState<Mode>('one');
  const [amp, setAmp] = useState(1);
  const [omega, setOmega] = useState(1.5);
  const [phaseDeg, setPhaseDeg] = useState(0);
  const [running, setRunning] = useState(true);
  const [t, setT] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useLoop(ref, running, (dt) => setT((x) => (x + dt) % 10000));

  const phase = (phaseDeg * Math.PI) / 180;
  const c = SIZE / 2;
  const toX = (re: number) => c + re * R;
  const toY = (im: number) => c - im * R;

  const one = cscale(cis(omega * t + phase), amp);
  const { forward, backward } = sinePhasors(amp, omega, phase, t);
  const sum = { re: forward.re + backward.re, im: forward.im + backward.im };

  // Trace of the last SPAN seconds, newest at the left like a pen recorder.
  const frame = makeFrame(W, SIZE, [0, SPAN], [-1.15, 1.15], { left: 30, top: 26, bottom: 34 });
  const at = (s: number) => t - s;

  const turns = (omega * t) / (2 * Math.PI);
  let message: string;
  if (mode === 'one')
    message =
      omega === 0
        ? 'With ω = 0 the arrow stands still: e^(i·0·t) = 1 for every t.'
        : `The arrow e^(i(ωt + φ)) turns ${omega > 0 ? 'anticlockwise' : 'clockwise'} at ${fmt(Math.abs(omega), 2)} radians a second. Its shadow on the horizontal axis is cos(ωt + φ) (violet) and on the vertical axis sin(ωt + φ) (amber): two waves from one turning arrow. Multiplying by e^(iωt) is turning.`;
  else
    message = `Two arrows of length A/2 = ${fmt(amp / 2, 2)} turn in opposite directions. Their vertical parts always cancel, so their sum (the white dot) slides along the real axis and traces A sin(ωt + φ). A real wave is two complex exponentials, one at +ω and one at −ω: this is why spectra have negative frequencies.`;

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-4 md:grid-cols-[minmax(0,3fr)_minmax(0,4fr)]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The complex plane with the turning arrows">
          <line x1={0} x2={SIZE} y1={c} y2={c} stroke={INK.axis} />
          <line x1={c} x2={c} y1={0} y2={SIZE} stroke={INK.axis} />
          <circle cx={c} cy={c} r={R * Math.abs(amp) * (mode === 'two' ? 0.5 : 1)} fill="none" stroke={INK.muted} strokeDasharray="3 4" />
          {mode === 'one' ? (
            <>
              <line x1={toX(one.re)} y1={toY(one.im)} x2={toX(one.re)} y2={c} stroke={INK.signal} strokeDasharray="2 3" />
              <line x1={toX(one.re)} y1={toY(one.im)} x2={c} y2={toY(one.im)} stroke={INK.approx} strokeDasharray="2 3" />
              <line x1={c} y1={c} x2={toX(one.re)} y2={toY(one.im)} stroke={INK.spectrum} strokeWidth={3} strokeLinecap="round" />
              <circle cx={toX(one.re)} cy={c} r={4} fill={INK.signal} />
              <circle cx={c} cy={toY(one.im)} r={4} fill={INK.approx} />
              <circle cx={toX(one.re)} cy={toY(one.im)} r={5} fill={INK.spectrum} />
            </>
          ) : (
            <>
              <line x1={c} y1={c} x2={toX(forward.re)} y2={toY(forward.im)} stroke={INK.spectrum} strokeWidth={3} strokeLinecap="round" />
              <line
                x1={toX(forward.re)}
                y1={toY(forward.im)}
                x2={toX(sum.re)}
                y2={toY(sum.im)}
                stroke={INK.error}
                strokeWidth={3}
                strokeLinecap="round"
              />
              <circle cx={toX(sum.re)} cy={toY(sum.im)} r={5.5} fill={INK.text} />
              <text x={8} y={SIZE - 26} fontSize={11} fill={INK.spectrum}>
                +ω arrow
              </text>
              <text x={8} y={SIZE - 10} fontSize={11} fill={INK.error}>
                −ω arrow
              </text>
            </>
          )}
          <text x={SIZE - 8} y={c - 6} fontSize={11} fill={INK.dim} textAnchor="end">
            real
          </text>
          <text x={c + 6} y={14} fontSize={11} fill={INK.dim}>
            imaginary
          </text>
        </svg>
        <svg viewBox={`0 0 ${W} ${SIZE}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The waves traced over time, newest on the left">
          <Axes frame={frame} yTicks={[-1, 0, 1]} />
          <text x={frame.right} y={frame.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            seconds ago
          </text>
          {mode === 'one' ? (
            <>
              <path d={functionPath((s) => amp * Math.cos(omega * at(s) + phase), frame, 400)} fill="none" stroke={INK.signal} strokeWidth={2} />
              <path d={functionPath((s) => amp * Math.sin(omega * at(s) + phase), frame, 400)} fill="none" stroke={INK.approx} strokeWidth={2} />
            </>
          ) : (
            <path d={functionPath((s) => amp * Math.sin(omega * at(s) + phase), frame, 400)} fill="none" stroke={INK.text} strokeWidth={2.2} />
          )}
          <text x={W - 10} y={18} fontSize={11} textAnchor="end" fill={INK.dim}>
            {mode === 'one' ? (
              <>
                <tspan fill={INK.signal}>cos(ωt + φ)</tspan> and <tspan fill={INK.approx}>sin(ωt + φ)</tspan>
              </>
            ) : (
              <tspan fill={INK.text}>A sin(ωt + φ), the sum</tspan>
            )}
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fmt(turns, 2)} label="turns so far" />
          <DemoStat value={mode === 'one' ? `${fmt(one.re, 2)} ${one.im < 0 ? '−' : '+'} ${fmt(Math.abs(one.im), 2)}i` : fmt(sum.re, 3)} label={mode === 'one' ? 'the arrow’s tip' : 'the sum (always real)'} />
          <DemoStat value={mode === 'one' ? fmt(Math.hypot(one.re, one.im), 3) : Math.abs(sum.im) < 1e-12 ? '0' : fmt(sum.im, 3)} label={mode === 'one' ? 'its length' : 'imaginary part of the sum'} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="What to show"
          options={[
            { value: 'one', label: 'One arrow, e^(iωt)' },
            { value: 'two', label: 'A sine as two arrows' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="amplitude A" value={amp} min={0} max={1} step={0.05} onValueChange={setAmp} displayValue={fmt(amp, 2)} />
          <LabeledSlider label="angular frequency ω" value={omega} min={-4} max={4} step={0.1} onValueChange={setOmega} displayValue={`${fmt(omega, 1)} rad/s`} />
          <LabeledSlider label="phase φ" value={phaseDeg} min={-180} max={180} step={5} onValueChange={setPhaseDeg} displayValue={`${phaseDeg}°`} />
        </div>
        <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</ActionButton>
        <DemoNote>{NOTE}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
