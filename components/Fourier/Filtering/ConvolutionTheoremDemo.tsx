'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { INK, useCanvas } from '@/components/Calculus/shared/plot';
import { useLoop } from '@/components/Fourier/shared/kit';
import { fft } from '@/lib/fourier/fft';
import { circularConvolve, convolveBySpectra, makeKernel, type KernelKind } from '@/lib/fourier/filter';
import { gaussianRandom, seededRandom } from '@/lib/fourier/signals';

/**
 * The convolution theorem, side by side. Left: the kernel is flipped and
 * slid along the signal; at each shift the overlap is multiplied and
 * summed into one output sample. Right: the two spectra are multiplied bin
 * by bin. The inverse FFT of that product (the line) passes through every
 * sliding-sum sample (the dots).
 */

const N = 128;

type SignalKind = 'pulses' | 'noisy' | 'spikes';

const SIGNALS: { value: SignalKind; label: string }[] = [
  { value: 'pulses', label: 'Pulses' },
  { value: 'noisy', label: 'Noisy sine' },
  { value: 'spikes', label: 'Spikes' },
];

const KERNELS: { value: KernelKind; label: string }[] = [
  { value: 'box', label: 'Box blur' },
  { value: 'gaussian', label: 'Gaussian' },
  { value: 'edge', label: 'Edge detector' },
  { value: 'echo', label: 'Echo' },
];

function makeSignal(kind: SignalKind): Float64Array {
  const x = new Float64Array(N);
  if (kind === 'pulses') {
    for (let i = 0; i < N; i++) x[i] = (i >= 14 && i < 34 ? 1 : 0) + (i >= 56 && i < 62 ? 0.8 : 0) + (i >= 82 && i < 110 ? 0.5 : 0);
  } else if (kind === 'noisy') {
    const g = gaussianRandom(seededRandom(5));
    for (let i = 0; i < N; i++) x[i] = 0.6 * Math.sin((2 * Math.PI * 3 * i) / N) + 0.25 * g();
  } else {
    for (const [i, a] of [[16, 1], [40, 0.6], [44, -0.5], [80, 0.9], [100, 0.4]] as const) x[i] = a;
  }
  return x;
}

const wrap = (i: number) => ((i % N) + N) % N;

export function ConvolutionTheoremDemo() {
  const [signalKind, setSignalKind] = useState<SignalKind>('pulses');
  const [kernelKind, setKernelKind] = useState<KernelKind>('box');
  const [width, setWidth] = useState(9);
  const [shift, setShift] = useState(0);
  const [playing, setPlaying] = useState(true);
  const frameRef = useRef<HTMLDivElement>(null);

  const x = useMemo(() => makeSignal(signalKind), [signalKind]);
  const h = useMemo(() => makeKernel(kernelKind, N, width), [kernelKind, width]);
  const direct = useMemo(() => circularConvolve(x, h), [x, h]);
  const spectral = useMemo(() => convolveBySpectra(x, h), [x, h]);
  const X = useMemo(() => fft(x), [x]);
  const H = useMemo(() => fft(h), [h]);

  const shiftRef = useRef(0);
  shiftRef.current = shift;
  const acc = useRef(0);
  useLoop(frameRef, playing, (dt) => {
    acc.current += dt * 24;
    if (acc.current >= 1) {
      const steps = Math.floor(acc.current);
      acc.current -= steps;
      setShift((shiftRef.current + steps) % N);
    }
  });

  let maxDiff = 0;
  for (let i = 0; i < N; i++) maxDiff = Math.max(maxDiff, Math.abs(direct[i] - spectral[i]));

  const [yLo, yHi] = useMemo(() => {
    let lo = Math.min(0, ...x, ...direct);
    let hi = Math.max(0, ...x, ...direct);
    const pad = (hi - lo) * 0.12 || 0.5;
    lo -= pad;
    hi += pad;
    return [lo, hi];
  }, [x, direct]);

  const hMax = useMemo(() => Math.max(...h.map(Math.abs)) || 1, [h]);

  // ---- time domain: sliding ----
  const { canvasRef: timeCanvas } = useCanvas(
    (ctx, w, hgt) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, hgt);
      const rowH = (hgt - 16 * 3 - 8) / 3;
      const rowTop = (r: number) => 16 + r * (rowH + 16);
      const sx = (i: number) => ((i + 0.5) / N) * w;
      const row = (r: number, lo: number, hi: number) => (v: number) => rowTop(r) + ((hi - v) / (hi - lo)) * rowH;
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textBaseline = 'top';

      // row 1: signal and the flipped kernel at this shift
      const y1 = row(0, yLo, yHi);
      const kernelAt = (m: number) => h[wrap(shift - m)];
      // overlap shading
      for (let m = 0; m < N; m++) {
        const k = kernelAt(m);
        if (k === 0) continue;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
        ctx.fillRect(sx(m) - w / N / 2, rowTop(0), w / N, rowH);
      }
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, y1(0));
      ctx.lineTo(w, y1(0));
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let m = 0; m < N; m++) (m ? ctx.lineTo : ctx.moveTo).call(ctx, sx(m), y1(x[m]));
      ctx.stroke();
      const kScale = (yHi - 0) * 0.8 / hMax;
      ctx.strokeStyle = '#fbbf24';
      ctx.fillStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      for (let m = 0; m < N; m++) {
        const k = kernelAt(m);
        if (k === 0) continue;
        ctx.beginPath();
        ctx.moveTo(sx(m), y1(0));
        ctx.lineTo(sx(m), y1(k * kScale));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sx(m), y1(k * kScale), 2, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = INK.text;
      ctx.fillText('signal x[m]', 6, rowTop(0) - 14);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`kernel flipped and shifted: h[${shift} − m]`, 86, rowTop(0) - 14);

      // row 2: the products whose sum is y[shift]
      const prods = Array.from({ length: N }, (_, m) => x[m] * kernelAt(m));
      const pMax = Math.max(1e-6, ...prods.map(Math.abs));
      const y2 = row(1, -pMax * 1.15, pMax * 1.15);
      ctx.strokeStyle = INK.gridStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y2(0));
      ctx.lineTo(w, y2(0));
      ctx.stroke();
      for (let m = 0; m < N; m++) {
        if (prods[m] === 0) continue;
        ctx.fillStyle = prods[m] > 0 ? 'rgba(52, 211, 153, 0.85)' : 'rgba(244, 63, 94, 0.85)';
        const a = y2(0);
        const b = y2(prods[m]);
        ctx.fillRect(sx(m) - w / N / 2 + 0.5, Math.min(a, b), Math.max(1, w / N - 1), Math.abs(b - a));
      }
      ctx.fillStyle = INK.text;
      ctx.fillText(`products x[m]·h[${shift} − m]  →  sum = ${direct[shift].toFixed(3)}`, 6, rowTop(1) - 14);

      // row 3: output so far (dots) and the spectral answer (line)
      const y3 = row(2, yLo, yHi);
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, y3(0));
      ctx.lineTo(w, y3(0));
      ctx.stroke();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < N; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, sx(i), y3(spectral[i]));
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i <= shift; i++) {
        ctx.beginPath();
        ctx.arc(sx(i), y3(direct[i]), i === shift ? 4 : 2.2, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = INK.text;
      ctx.fillText('output: ● sliding sums', 6, rowTop(2) - 14);
      ctx.fillStyle = '#c084fc';
      ctx.fillText('— IFFT(X·H)', 150, rowTop(2) - 14);
    },
    [x, h, shift, direct, spectral, yLo, yHi, hMax],
  );

  // ---- frequency domain: multiplying ----
  const { canvasRef: freqCanvas } = useCanvas(
    (ctx, w, hgt) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, hgt);
      const half = N / 2;
      const rowH = (hgt - 16 * 3 - 14) / 3;
      const mags = (re: Float64Array, im: Float64Array) => Array.from({ length: half + 1 }, (_, k) => Math.hypot(re[k], im[k]));
      const mx = mags(X.re, X.im);
      const mh = mags(H.re, H.im);
      const my = mx.map((v, k) => v * mh[k]);
      const rows: [string, number[], string][] = [
        ['|X[k]|  spectrum of the signal', mx, '#38bdf8'],
        ['|H[k]|  spectrum of the kernel', mh, '#fbbf24'],
        ['|X[k]·H[k]|  multiply bin by bin', my, '#c084fc'],
      ];
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textBaseline = 'top';
      rows.forEach(([label, v, color], r) => {
        const top = 16 + r * (rowH + 16);
        const max = Math.max(1e-9, ...v);
        const bw = w / (half + 1);
        ctx.fillStyle = color;
        for (let k = 0; k <= half; k++) {
          const bh = (v[k] / max) * (rowH - 4);
          ctx.fillRect(k * bw + 0.5, top + rowH - bh, Math.max(1, bw - 1), bh);
        }
        ctx.fillStyle = INK.text;
        ctx.fillText(label, 6, top - 14);
        if (r < 2) {
          ctx.fillStyle = INK.muted;
          ctx.textAlign = 'right';
          ctx.fillText(r === 0 ? '×' : '=', w - 8, top + rowH + 2);
          ctx.textAlign = 'left';
        }
      });
      ctx.fillStyle = INK.muted;
      ctx.textBaseline = 'bottom';
      ctx.fillText('frequency k = 0 … N/2', 6, hgt - 1);
    },
    [X, H],
  );

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid gap-px bg-border md:grid-cols-2">
        <div className="bg-[#0a0a1a]">
          <div className="px-3 pt-2 text-xs font-medium text-slate-300">Time domain: slide, multiply, add</div>
          <canvas ref={timeCanvas} className="h-[330px] w-full" role="img" aria-label="Kernel sliding along the signal" />
        </div>
        <div className="bg-[#0a0a1a]">
          <div className="px-3 pt-2 text-xs font-medium text-slate-300">Frequency domain: just multiply</div>
          <canvas ref={freqCanvas} className="h-[330px] w-full" role="img" aria-label="Spectra multiplied bin by bin" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Signal" options={SIGNALS} value={signalKind} onValueChange={setSignalKind} />
          <OptionGroup aria-label="Kernel" options={KERNELS} value={kernelKind} onValueChange={setKernelKind} />
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Slide'}
          </ActionButton>
          <LabeledSlider
            className="min-w-[180px] flex-1"
            label="Shift n"
            value={shift}
            min={0}
            max={N - 1}
            onValueChange={(v) => {
              setPlaying(false);
              setShift(v);
            }}
          />
          <LabeledSlider className="min-w-[160px] flex-1" label="Kernel width" value={width} min={2} max={24} onValueChange={setWidth} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={direct[shift].toFixed(4)} label={`y[${shift}] by sliding`} />
          <DemoStat value={spectral[shift].toFixed(4)} label={`y[${shift}] by IFFT(X·H)`} />
          <DemoStat value={maxDiff.toExponential(1)} label="largest difference, all n" tone="emerald" />
        </div>
        <DemoCallout>
          {kernelKind === 'edge'
            ? 'The edge detector’s spectrum is zero at k = 0 and peaks at mid frequencies: flat stretches vanish and every jump becomes a spike.'
            : kernelKind === 'echo'
              ? 'An echo’s spectrum ripples: some frequencies add in phase with their delayed copy and others cancel, which is why echoes colour a sound.'
              : 'A blur’s spectrum is tall at low k and small at high k, so multiplying by it keeps the slow shape of the signal and removes the sharp corners. A wider kernel has a narrower spectrum.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
