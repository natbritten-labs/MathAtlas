'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { playSamples } from '@/components/Fourier/shared/audio';
import { chirpMass, chirpWaveform, finalSpinEstimate, frequencyAt, iscoFrequency, ringdown, timeToMerger } from '@/lib/black-holes/inspiral';
import { CanvasBox, INK, Key, Legend, drawAxes, drawCurve, fmt, label, makePlot, useCanvas, useDemoSound } from '../shared/kit';

/**
 * The chirp of two black holes spiralling together, at leading order: the frequency climbs as
 * f ∝ (t_c − t)^(−3/8) until the innermost stable orbit, and the final hole rings down. The same
 * waveform is played as sound, at its true pitch or raised two octaves.
 */

const F_LOW = 20;
const MAX_SECONDS = 6;
const PITCH = [
  { value: 1, label: 'True pitch' },
  { value: 4, label: 'Two octaves up' },
] as const;

/** Inspiral to the ISCO frequency, then a ringdown at the final hole's frequency, sampled at `rate`. */
function buildSignal(m1: number, m2: number, rate: number) {
  const mc = chirpMass(m1, m2);
  const fIsco = iscoFrequency(m1 + m2);
  // Start late enough that the sound lasts at most MAX_SECONDS.
  const fStart = Math.max(F_LOW, frequencyAt(MAX_SECONDS, mc));
  const w = chirpWaveform(mc, rate, fStart, fIsco);
  const peak = w.h.length ? Math.abs(w.h[w.h.length - 1]) : 1;
  const final = 0.95 * (m1 + m2);
  const ring = ringdown(final, finalSpinEstimate(m1, m2));
  const tail = Math.round(rate * Math.min(0.5, 8 * ring.tau));
  const samples: number[] = w.h.map((v) => v / (peak || 1));
  // Join the ringdown at the last phase, decaying from the inspiral's final amplitude.
  const last = samples.length ? samples[samples.length - 1] : 1;
  const phase0 = Math.acos(Math.max(-1, Math.min(1, last)));
  for (let k = 1; k <= tail; k++) samples.push(Math.exp(-k / rate / ring.tau) * Math.cos(phase0 + 2 * Math.PI * ring.f * (k / rate)));
  const t0 = w.t.length ? w.t[0] : 0;
  return { samples, t0, mc, fIsco, ring, fStart };
}

export function ChirpDemo() {
  const [m1, setM1] = useState(36);
  const [m2, setM2] = useState(29);
  const [pitch, setPitch] = useState<1 | 4>(4);
  const box = useRef<HTMLDivElement>(null);
  const sound = useDemoSound(box);
  const RATE = 11025;
  const sig = useMemo(() => buildSignal(m1, m2, RATE), [m1, m2]);
  const inBand = timeToMerger(F_LOW, sig.mc);
  const cycles = useMemo(() => {
    let c = 0;
    for (let i = 1; i < sig.samples.length; i++) if (sig.samples[i - 1] < 0 && sig.samples[i] >= 0) c++;
    return c;
  }, [sig]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const n = sig.samples.length;
      const show = Math.min(n, Math.round(RATE * 0.6));
      const startIdx = n - show;
      const tEnd = (n - 1) / RATE;
      const plot = makePlot(width, height, [startIdx / RATE - tEnd, 0], [-1.15, 1.15], { left: 40, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [-0.6, -0.4, -0.2, 0].filter((v) => v >= startIdx / RATE - tEnd), [-1, 0, 1], { xLabel: 'time (s), the end of the signal at 0', yLabel: 'strain', fmtX: (v) => fmt(v, 1) });
      const pts: [number, number][] = [];
      for (let i = startIdx; i < n; i++) pts.push([i / RATE - tEnd, sig.samples[i]]);
      drawCurve(ctx, plot, pts, INK.gr, 1.4);
      label(ctx, 'ringdown →', plot.x(0) - 6, plot.top + 10, INK.dim, 'right');
    },
    [sig],
  );

  const play = () =>
    sound.play((ctx, out) =>
      playSamples(
        ctx,
        out,
        sig.samples.map((v) => 0.8 * v),
        RATE * pitch,
        { onEnded: sound.ended },
      ),
    );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[240px] w-full" role="img" aria-label={`Gravitational-wave chirp of ${fmt(m1, 0)} and ${fmt(m2, 0)} solar masses, final 0.6 seconds`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Mass of the first hole" value={m1} displayValue={`${fmt(m1, 0)} M☉`} min={3} max={100} step={1} onValueChange={setM1} />
        <LabeledSlider label="Mass of the second hole" value={m2} displayValue={`${fmt(m2, 0)} M☉`} min={3} max={100} step={1} onValueChange={setM2} />
        <OptionGroup aria-label="Pitch" options={PITCH} value={pitch} onValueChange={setPitch} />
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Play the chirp" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(sig.mc, 1)} M☉`} label="chirp mass" tone="teal" />
          <DemoStat value={inBand < 120 ? `${fmt(inBand, 2)} s` : `${fmt(inBand / 60, 1)} min`} label={`from ${F_LOW} Hz to merger`} />
          <DemoStat value={`${fmt(sig.fIsco, 0)} Hz`} label="at the innermost stable orbit" />
          <DemoStat value={`${fmt(sig.ring.f, 0)} Hz`} label="ringdown" />
        </div>
        <DemoCallout>
          {m1 + m2 > 120 ? (
            <>
              Heavy holes merge at low frequency: the chirp ends near {fmt(sig.fIsco, 0)} Hz and the whole signal from {F_LOW} Hz lasts {fmt(inBand, 2)} s. Too heavy, and it ends below where the detectors are
              sensitive.
            </>
          ) : sig.mc < 8 ? (
            <>
              Light holes sweep up slowly: {inBand < 120 ? `${fmt(inBand, 1)} s` : `${fmt(inBand / 60, 1)} minutes`} from {F_LOW} Hz, and {cycles} cycles in the last {fmt(Math.min(MAX_SECONDS, inBand), 0)} s
              played here, ending near {fmt(sig.fIsco, 0)} Hz.
            </>
          ) : (
            <>
              The frequency and the amplitude rise together, a chirp, then the merged hole rings at {fmt(sig.ring.f, 0)} Hz and falls silent within milliseconds. Only the chirp mass, {fmt(sig.mc, 1)} M☉,
              sets how fast the inspiral sweeps up.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>strain, normalised to the peak of the inspiral</Key>
        </Legend>
        <DemoNote>
          Leading order: f(τ) = (1/π)(5/(256τ))<sup>3/8</sup>(G𝓜/c³)<sup>−5/8</sup>, with 𝓜 = (m₁m₂)<sup>3/5</sup>/(m₁ + m₂)<sup>1/5</sup>, cut at the ISCO frequency of the total mass. The ringdown uses the Berti–Cardoso–Will fit for
          a final hole of 95% of the total mass with the estimated spin. Real waveforms come from numerical relativity and differ near merger. Sound is limited in volume and stops when you scroll
          away.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
