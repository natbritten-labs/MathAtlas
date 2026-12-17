'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { applyFir, designFir, frequencyResponse, lowpassSummary, toDb, type FirWindow } from '@/lib/fourier/filter';

/**
 * Designing a real low-pass filter. The ideal one has a sinc impulse response that never ends;
 * a practical one keeps a finite number of taps and tapers them with a window. The demo shows
 * the taps, the frequency response in decibels against the brick wall, and what the filter
 * does to a square wave, with the three numbers that matter measured from the taps.
 */

const RATE = 8000;
const CUT = 500;
const WINDOWS: { value: FirWindow; label: string }[] = [
  { value: 'rectangular', label: 'Rectangular (plain truncation)' },
  { value: 'hann', label: 'Hann' },
  { value: 'hamming', label: 'Hamming' },
  { value: 'blackman', label: 'Blackman' },
];
const SQUARE_PERIOD = 400; // samples: a 20 Hz square wave

export function FilterDesign() {
  const [taps, setTaps] = useState(81);
  const [win, setWin] = useState<FirWindow>('rectangular');

  const h = useMemo(() => designFir({ kind: 'lowpass', low: CUT, high: 0 }, taps, RATE, win), [taps, win]);
  const summary = useMemo(() => lowpassSummary(h, RATE), [h]);
  const freqs = useMemo(() => Float64Array.from({ length: 500 }, (_, i) => (i * 2000) / 499), []);
  const resp = useMemo(() => frequencyResponse(h, freqs, RATE).map(toDb), [h, freqs]);
  const square = useMemo(() => Float64Array.from({ length: 1200 }, (_, i) => (Math.floor(i / (SQUARE_PERIOD / 2)) % 2 === 0 ? 1 : -1)), []);
  const filtered = useMemo(() => applyFir(square, h), [square, h]);

  const m = (h.length - 1) / 2;
  const hMax = Math.max(...h.map(Math.abs), 1e-9);
  const hf = makeFrame(270, 170, [-m - 1, m + 1], [-0.35 * hMax, 1.15 * hMax], { left: 30, bottom: 22, right: 8 });
  // Headroom above 0 dB keeps the 'gain (dB)' title off the pass-band line.
  const rf = makeFrame(270, 170, [0, 2000], [-100, 20], { left: 34, bottom: 22, right: 8 });
  const sView: [number, number] = [150, 850];
  const sf = makeFrame(560, 170, sView, [-1.35, 1.35], { left: 34, bottom: 22 });
  const sIdx = Array.from({ length: sView[1] - sView[0] }, (_, i) => sView[0] + i);

  const ringing = summary.overshoot > 0.03;
  const leaky = summary.stopbandDb > -40;
  let message: string;
  if (win === 'rectangular')
    message = `Cutting the sinc off abruptly leaves the full Gibbs overshoot, ${fmt(summary.overshoot * 100, 1)}% of the jump, and the frequency response leaks: its loudest sidelobe is only ${fmt(-summary.stopbandDb, 0)} dB down. The truncation is itself a jump, in the taps.`;
  else if (ringing)
    message = `The ${WINDOWS.find((w) => w.value === win)!.label} window has cleaned up the stop band (${fmt(-summary.stopbandDb, 0)} dB down), but with ${h.length} taps the cutoff is so sharp (${fmt(summary.transitionHz, 0)} Hz wide) that the square wave still rings, ${fmt(summary.overshoot * 100, 1)}%. A sharp edge in frequency always means ringing in time. Use fewer taps.`;
  else
    message = `With ${h.length} taps the cutoff is gentle, ${fmt(summary.transitionHz, 0)} Hz from 90% to 10%, and the square wave barely overshoots (${fmt(summary.overshoot * 100, 2)}%). The price is that frequencies just above ${CUT} Hz leak through. Smooth in frequency, compact and clean in time.`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <svg viewBox={`0 0 ${hf.width} ${hf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The filter's taps, its impulse response">
            <Axes frame={hf} yTicks={[0]} xLabel="tap" />
            <path d={linePath(Array.from(h, (_, i) => i - m), h, hf)} fill="none" stroke={INK.approx} strokeWidth={1.4} />
            {h.length <= 101 && Array.from(h, (v, i) => <circle key={i} cx={hf.x(i - m)} cy={hf.y(v)} r={1.8} fill={INK.approx} />)}
            <text x={hf.left + 6} y={hf.top + 10} fontSize={10} fill={INK.approx}>
              impulse response h
            </text>
          </svg>
          <svg viewBox={`0 0 ${rf.width} ${rf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The frequency response in decibels, against the ideal brick wall">
            <Axes frame={rf} xTicks={[0, 500, 1000, 1500]} yTicks={[-100, -60, -20, 0]} formatX={(v) => fmt(v, 0)} />
            <text x={rf.right} y={rf.bottom + 13} fontSize={10} fill={INK.dim} textAnchor="end">
              Hz
            </text>
            <path d={`M${rf.x(0)},${rf.y(0)}L${rf.x(CUT)},${rf.y(0)}L${rf.x(CUT)},${rf.y(-100)}`} fill="none" stroke={INK.exact} strokeDasharray="5 4" />
            <path d={linePath(freqs, resp, rf)} fill="none" stroke={INK.spectrum} strokeWidth={1.6} />
            {!leaky && <line x1={rf.left} x2={rf.right} y1={rf.y(summary.stopbandDb)} y2={rf.y(summary.stopbandDb)} stroke={INK.error} strokeDasharray="2 4" strokeOpacity={0.6} />}
            <text x={rf.right - 4} y={rf.top + 10} fontSize={10} fill={INK.spectrum} textAnchor="end">
              gain (dB)
            </text>
          </svg>
        </div>
        <svg viewBox={`0 0 ${sf.width} ${sf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="A square wave and the filtered square wave">
          <Axes frame={sf} xLabel="sample" yTicks={[-1, 0, 1]} />
          <path d={linePath(sIdx, sIdx.map((i) => square[i]), sf)} fill="none" stroke={INK.signal} strokeWidth={1.2} strokeOpacity={0.6} />
          <path d={linePath(sIdx, sIdx.map((i) => filtered[i]), sf)} fill="none" stroke={INK.approx} strokeWidth={1.8} />
          <line x1={sf.left} x2={sf.right} y1={sf.y(1)} y2={sf.y(1)} stroke={INK.error} strokeDasharray="2 4" strokeOpacity={0.5} />
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(summary.overshoot * 100, 1)}%`} label="overshoot on a jump" alarming={ringing} />
          <DemoStat value={`${fmt(summary.transitionHz, 0)} Hz`} label="transition, 90% to 10% gain" />
          <DemoStat value={`${fmt(summary.stopbandDb, 0)} dB`} label="loudest leak in the stop band" alarming={leaky} />
        </div>
        <DemoCallout tone={ringing || leaky ? 'rose' : 'emerald'}>{message}</DemoCallout>
        <OptionGroup aria-label="Window" options={WINDOWS} value={win} onValueChange={setWin} />
        <LabeledSlider label="number of taps" value={taps} min={11} max={401} step={10} displayValue={h.length} onValueChange={setTaps} />
        <DemoNote>
          A low-pass with cutoff {CUT} Hz at a sampling rate of {RATE.toLocaleString('en-GB')} Hz, designed by the window method: the ideal sinc response,
          truncated to the number of taps and multiplied by the window. The overshoot is measured on the step response; the transition and stop band on the
          frequency response. Green dashes: the ideal brick wall.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
