'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { applyKernel, kernel, magnitudeOf, maxDifference, type KernelKind } from '@/lib/fourier/convolution';
import { nextPowerOfTwo } from '@/lib/fourier/fft';
import { synthesize } from '@/lib/fourier/signals';
import { seededRandom } from '@/lib/fourier/random';

/**
 * The convolution theorem at work. A signal is convolved with a kernel twice: by the sliding sum
 * and by multiplying FFTs. The two agree to rounding error, and the spectra show why each kernel
 * does what it does: a blur's spectrum is a low-pass curve, an echo's a comb, an edge detector's
 * a high-pass. The plucked string can be heard before and after.
 */

type SignalKind = 'steps' | 'pluck';
type Hear = 'original' | 'convolved';
const KERNELS: { value: KernelKind; label: string }[] = [
  { value: 'box', label: 'Box blur' },
  { value: 'gaussian', label: 'Gaussian blur' },
  { value: 'echo', label: 'Echo' },
  { value: 'edge', label: 'Edge detector' },
];
const RATE = 8000;

function stepsSignal(): Float64Array {
  const r = seededRandom(12);
  return Float64Array.from({ length: 512 }, (_, i) => {
    let v = i < 120 ? 0.2 : i < 260 ? 0.8 : i < 380 ? 0.4 : 0.1;
    if (i === 60 || i === 330) v += 0.7;
    return v + 0.04 * (r() - 0.5);
  });
}

export function BlurAndEcho() {
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);
  const [signalKind, setSignalKind] = useState<SignalKind>('steps');
  const [kind, setKind] = useState<KernelKind>('gaussian');
  const [size, setSize] = useState(12);
  const [hear, setHear] = useState<Hear>('convolved');

  const x = useMemo(() => (signalKind === 'steps' ? stepsSignal() : synthesize('pluck', Math.round(RATE * 1.4), RATE)), [signalKind]);
  // For sound, the echo delay is in steps of 4 ms so it can be heard; blur widths stay in samples.
  const k = useMemo(() => kernel(kind, kind === 'echo' && signalKind === 'pluck' ? size * 32 : size), [kind, size, signalKind]);
  const viaFFT = useMemo(() => applyKernel(x, k, true), [x, k]);
  const direct = useMemo(() => applyKernel(x, k, false), [x, k]);
  const gap = maxDifference(viaFFT, direct);

  // Spectra of signal, kernel and result on a common FFT length.
  const n = nextPowerOfTwo(Math.min(16384, x.length + k.taps.length));
  const spectra = useMemo(() => {
    const X = magnitudeOf(x, n);
    const H = magnitudeOf(k.taps, n);
    const Y = magnitudeOf(viaFFT, n);
    return { X, H, Y };
  }, [x, k, viaFFT, n]);

  // Plot data, thinned to at most 1,200 points.
  const stride = Math.max(1, Math.floor(x.length / 1200));
  const idx: number[] = [];
  for (let i = 0; i < x.length; i += stride) idx.push(i);
  const xs = idx.map((i) => (signalKind === 'pluck' ? (i / RATE) * 1000 : i));
  const xMax = signalKind === 'pluck' ? (x.length / RATE) * 1000 : x.length;
  let lo = -0.1;
  let hi = 1.1;
  for (const i of idx) {
    lo = Math.min(lo, x[i], viaFFT[i]);
    hi = Math.max(hi, x[i], viaFFT[i]);
  }
  if (signalKind === 'pluck') {
    lo = Math.min(lo, -1);
    hi = Math.max(hi, 1);
  }
  const tf = makeFrame(560, 180, [0, xMax], [lo, hi], { left: 34, bottom: 24 });

  const half = n / 2;
  const fStride = Math.max(1, Math.floor(half / 600));
  const fIdx: number[] = [];
  for (let i = 0; i <= half; i += fStride) fIdx.push(i);
  const fxs = fIdx.map((i) => (signalKind === 'pluck' ? (i * RATE) / n : i / n));
  let xPeak = 1e-12;
  for (const i of fIdx) xPeak = Math.max(xPeak, spectra.X[i], spectra.Y[i]);
  let hPeak = 1e-12;
  for (const i of fIdx) hPeak = Math.max(hPeak, spectra.H[i]);
  // Headroom above 1 keeps the legend clear of a kernel that peaks at the top right (the edge detector).
  const ff = makeFrame(560, 170, [0, fxs[fxs.length - 1] || 1], [0, 1.35], { left: 34, right: 16, bottom: 24 });

  const play = () =>
    sound.play((ctx, out) => playSamples(ctx, out, hear === 'original' ? x : viaFFT.map((v) => Math.max(-1, Math.min(1, v * 0.9))), RATE, { onEnded: sound.ended }));

  const directOps = x.length * k.taps.filter((v) => v !== 0).length;
  let message: string;
  if (kind === 'box' || kind === 'gaussian')
    message = `A ${kind === 'box' ? 'box' : 'Gaussian'} blur averages each point with its neighbours. Its spectrum (amber) is ${kind === 'box' ? 'a sinc that dips to zero and bounces back' : 'a smooth bell with no ripples'}, so high frequencies, the sharp edges and spikes, are cut ${kind === 'box' ? 'unevenly' : 'cleanly'}.${signalKind === 'pluck' ? ' Listen: the pluck goes dull.' : ''} Wider blur, narrower spectrum.`;
  else if (kind === 'echo')
    message = `The echo kernel is the original plus two fainter delayed copies. Its spectrum is a comb: frequencies that line up with the delay add, others partly cancel.${signalKind === 'pluck' ? ` Listen for the repeats ${fmt(size * 4, 0)} ms apart.` : ''}`;
  else message = `The edge detector subtracts neighbours ${size} samples apart, so flat stretches give zero and every jump gives a spike. Its spectrum is zero at frequency 0 and rises from there, so it passes rapid changes and blocks slow ones.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-4">
        <svg viewBox={`0 0 ${tf.width} ${tf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The signal and the convolved signal">
          <Axes frame={tf} xLabel={signalKind === 'pluck' ? 'time (ms)' : 'sample'} />
          <path d={linePath(xs, idx.map((i) => x[i]), tf)} fill="none" stroke={INK.signal} strokeWidth={1.3} strokeOpacity={0.8} />
          <path d={linePath(xs, idx.map((i) => viaFFT[i]), tf)} fill="none" stroke={INK.approx} strokeWidth={1.6} />
          <text x={tf.left + 6} y={tf.top + 10} fontSize={11} fill={INK.signal}>
            x
          </text>
          <text x={tf.left + 22} y={tf.top + 10} fontSize={11} fill={INK.approx}>
            x ∗ h
          </text>
        </svg>
        <svg viewBox={`0 0 ${ff.width} ${ff.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Spectra: the signal, the kernel, and their product">
          <Axes frame={ff} xLabel={signalKind === 'pluck' ? 'frequency (Hz)' : 'cycles per sample'} formatX={(v) => (signalKind === 'pluck' ? fmt(v, 0) : fmt(v, 2))} yTicks={[]} />
          <path d={linePath(fxs, fIdx.map((i) => spectra.X[i] / xPeak), ff)} fill="none" stroke={INK.spectrum} strokeOpacity={0.35} strokeWidth={1.2} />
          <path d={linePath(fxs, fIdx.map((i) => spectra.H[i] / hPeak), ff)} fill="none" stroke={INK.approx} strokeWidth={1.4} />
          <path d={linePath(fxs, fIdx.map((i) => spectra.Y[i] / xPeak), ff)} fill="none" stroke={INK.spectrum} strokeWidth={1.6} />
          <text x={ff.right - 4} y={ff.top + 10} fontSize={10} fill={INK.spectrum} textAnchor="end">
            |X| faint, |Y| = |X|·|H| bright
          </text>
          <text x={ff.right - 4} y={ff.top + 24} fontSize={10} fill={INK.approx} textAnchor="end">
            |H|, the kernel
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={gap.toExponential(1)} label="largest gap, sliding sum vs FFT" tone="emerald" />
          <DemoStat value={directOps.toLocaleString('en-GB')} label="multiply-adds, sliding sum" />
          <DemoStat value={(3 * n * Math.log2(n)).toLocaleString('en-GB')} label="operations, three FFTs (roughly)" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Kernel" options={KERNELS} value={kind} onValueChange={setKind} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label={kind === 'echo' ? 'echo delay' : 'kernel width'}
            value={size}
            min={1}
            max={60}
            displayValue={kind === 'echo' && signalKind === 'pluck' ? `${size * 4} ms` : `${size} samples`}
            onValueChange={setSize}
          />
          <OptionGroup
            aria-label="Signal"
            options={[
              { value: 'steps', label: 'Steps and spikes' },
              { value: 'pluck', label: 'Plucked string' },
            ]}
            value={signalKind}
            onValueChange={(v) => {
              sound.stop();
              setSignalKind(v);
            }}
          />
        </div>
        {signalKind === 'pluck' && (
          <div className="flex flex-wrap items-center gap-3">
            <OptionGroup
              aria-label="What to hear"
              options={[
                { value: 'original', label: 'Original' },
                { value: 'convolved', label: 'Convolved' },
              ]}
              value={hear}
              onValueChange={(v) => {
                sound.stop();
                setHear(v);
              }}
            />
            <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} />
          </div>
        )}
        <DemoNote>
          The output is computed both ways: the direct sliding sum and the inverse FFT of the product of the FFTs (both zero-padded to a power of two at least
          as long as the full convolution, so nothing wraps round). Spectra are scaled to their peaks. The plucked string is synthesised at {RATE} Hz.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
