'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { createRace, operationCounts, type RaceResult } from '@/lib/fourier/dft';

/**
 * A race on the reader's own machine: the direct O(N²) DFT against the FFT, for N doubling from
 * 32. The work runs in slices of about 12 ms between which the browser can draw and respond, so
 * the page never freezes; Stop (or leaving the page) cancels it.
 */

const MAX_SIZES = [
  { value: 1024, label: 'up to 1,024' },
  { value: 4096, label: 'up to 4,096' },
  { value: 16384, label: 'up to 16,384' },
];

function sizesUpTo(max: number): number[] {
  const out: number[] = [];
  for (let n = 32; n <= max; n *= 2) out.push(n);
  return out;
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

const msText = (ms: number) => (ms >= 100 ? `${fmt(ms, 0)} ms` : ms >= 1 ? `${fmt(ms, 1)} ms` : ms >= 0.001 ? `${fmt(ms * 1000, 1)} µs` : '< 1 µs');

export function TimingRace() {
  const [max, setMax] = useState(4096);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ n: number | null; fraction: number }>({ n: null, fraction: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setRunning(false);
  };

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const start = () => {
    stop();
    const race = createRace(sizesUpTo(max), now);
    setResults([]);
    setRunning(true);
    const tick = () => {
      race.step(12);
      setResults([...race.results]);
      setProgress(race.progress());
      if (race.done) {
        timer.current = null;
        setRunning(false);
      } else timer.current = setTimeout(tick, 0);
    };
    timer.current = setTimeout(tick, 0);
  };

  // Log–log chart: x = log₂N, y = log₁₀(ms).
  const sizes = sizesUpTo(max);
  const xLo = Math.log2(sizes[0]);
  const xHi = Math.log2(sizes[sizes.length - 1]);
  const times = results.flatMap((r) => [r.naiveMs, r.fftMs]).filter((t) => t > 0);
  const yLo = Math.floor(Math.log10(Math.min(1e-3, ...times)));
  const yHi = Math.ceil(Math.log10(Math.max(10, ...times)));
  const frame = makeFrame(560, 260, [xLo, xHi], [yLo, yHi], { left: 52, bottom: 30, right: 14 });
  const logT = (t: number) => Math.log10(Math.max(1e-6, t));
  const xs = results.map((r) => Math.log2(r.n));
  const first = results[0];
  // Guide lines through the first measured points: ∝ N² and ∝ N log N.
  const guide = (f: (n: number) => number, t0: number) => sizes.map((n) => logT((t0 * f(n)) / f(sizes[0])));

  const lastR = results[results.length - 1];
  const speedup = lastR ? lastR.naiveMs / Math.max(1e-6, lastR.fftMs) : NaN;
  const prev = results.length >= 2 ? results[results.length - 2] : null;

  let message: string;
  if (!lastR && !running) message = 'Press Start to time both transforms on this device. The direct DFT of N points does N² multiply-adds; the FFT does about (N/2)·log₂N butterflies.';
  else if (running) message = `Timing N = ${progress.n?.toLocaleString('en-GB') ?? '…'}: the direct sum is ${Math.round(progress.fraction * 100)}% done. The page keeps responding because the work is cut into short slices.`;
  else
    message = `At N = ${lastR!.n.toLocaleString('en-GB')} the FFT was about ${fmt(speedup, 0)} times faster.${
      prev ? ` Doubling N from ${prev.n.toLocaleString('en-GB')} multiplied the direct time by ${fmt(lastR!.naiveMs / Math.max(1e-6, prev.naiveMs), 1)} (N² predicts 4) and the FFT time by ${fmt(lastR!.fftMs / Math.max(1e-6, prev.fftMs), 1)} (N log N predicts a little over 2).` : ''
    } Both gave the same answer to ${lastR!.agreement.toExponential(0)}.`;

  const ops = operationCounts(lastR?.n ?? max);

  return (
    <DemoFrame>
      <div className="p-4">
        <svg viewBox={`0 0 ${frame.width} ${frame.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Time per transform against N, on logarithmic scales: the direct DFT in rose, the FFT in blue">
          {Array.from({ length: yHi - yLo + 1 }, (_, i) => yLo + i).map((v) => (
            <g key={`y${v}`}>
              <line x1={frame.left} x2={frame.right} y1={frame.y(v)} y2={frame.y(v)} stroke={INK.grid} />
              <text x={frame.left - 4} y={frame.y(v) + 3} fontSize={10} fill={INK.dim} textAnchor="end">
                {msText(10 ** v)}
              </text>
            </g>
          ))}
          {sizes.map((n) => (
            <text key={n} x={frame.x(Math.log2(n))} y={frame.bottom + 14} fontSize={10} fill={INK.dim} textAnchor="middle">
              {n >= 1024 ? `${n / 1024}k` : n}
            </text>
          ))}
          <text x={frame.right} y={frame.bottom + 27} fontSize={10} fill={INK.dim} textAnchor="end">
            N (doubling)
          </text>
          {first && (
            <>
              <path d={linePath(sizes.map(Math.log2), guide((n) => n * n, first.naiveMs), frame)} fill="none" stroke={INK.error} strokeOpacity={0.35} strokeDasharray="4 4" />
              <path d={linePath(sizes.map(Math.log2), guide((n) => n * Math.log2(n), first.fftMs), frame)} fill="none" stroke={INK.spectrum} strokeOpacity={0.35} strokeDasharray="4 4" />
            </>
          )}
          <path d={linePath(xs, results.map((r) => logT(r.naiveMs)), frame)} fill="none" stroke={INK.error} strokeWidth={2} />
          <path d={linePath(xs, results.map((r) => logT(r.fftMs)), frame)} fill="none" stroke={INK.spectrum} strokeWidth={2} />
          {results.map((r) => (
            <g key={r.n}>
              <circle cx={frame.x(Math.log2(r.n))} cy={frame.y(logT(r.naiveMs))} r={3.5} fill={INK.error} />
              <circle cx={frame.x(Math.log2(r.n))} cy={frame.y(logT(r.fftMs))} r={3.5} fill={INK.spectrum} />
            </g>
          ))}
          <text x={frame.left + 8} y={frame.top + 12} fontSize={11} fill={INK.error}>
            direct DFT, N²
          </text>
          <text x={frame.left + 8} y={frame.top + 26} fontSize={11} fill={INK.spectrum}>
            FFT, N log N
          </text>
          {running && progress.n !== null && (
            <rect x={frame.left} y={frame.bottom - 3} width={Math.max(0, (frame.right - frame.left) * ((sizes.indexOf(progress.n) + progress.fraction) / sizes.length))} height={3} fill={INK.highlight} />
          )}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={lastR ? lastR.n.toLocaleString('en-GB') : '—'} label="largest N timed" />
          <DemoStat value={lastR ? msText(lastR.naiveMs) : '—'} label="direct DFT" tone="rose" />
          <DemoStat value={lastR ? msText(lastR.fftMs) : '—'} label="FFT" tone="cyan" />
          <DemoStat value={lastR ? `${fmt(speedup, 0)}×` : '—'} label={`speed-up (operation count predicts ${fmt(ops.ratio, 0)}×)`} tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={running ? stop : start}>
            {running ? 'Stop' : results.length ? 'Run again' : 'Start'}
          </ActionButton>
          <OptionGroup
            aria-label="Largest size"
            options={MAX_SIZES}
            value={max}
            onValueChange={(v) => {
              stop();
              setMax(v);
              setResults([]);
            }}
          />
        </div>
        <DemoNote>
          Times are measured with performance.now() in this tab, so they vary with the device and whatever else it is doing. The direct transform uses a
          precomputed table of sines and cosines, so it is timed doing arithmetic, not trigonometry. Both run once untimed first, so compiling and building
          tables are not counted. Browsers round the clock to between 5 µs and 1 ms, so each FFT, and each direct transform small enough to finish in one
          slice, is repeated until it has run for at least 4 ms and the average is shown. Both are plain JavaScript on one thread; optimised libraries are
          faster, but the ratio is the point. The dashed lines are N² and N log N, drawn through the first points.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
