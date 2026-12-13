'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { POLYA_FIRST_COUNTEREXAMPLE, type SampleWindow, createSummatorySieve } from '@/lib/proofs/liouville';
import { INK } from '../shared/palette';

/**
 * The Pólya and Mertens conjectures, computed live: a segmented sieve runs through n = 1, 2, 3, …
 * in chunks of a few milliseconds, drawing L(n) and M(n) as it goes. Run far enough and L(n)
 * turns positive at 906,150,257, exactly where Tanaka found it in 1980.
 *
 * Only the run to 10⁶ (a few milliseconds of work) starts by itself; the longer runs start when
 * the reader picks them. Memory stays bounded whatever the target: one 2¹⁶-number segment
 * (a Float64Array and two Uint8Arrays, about 640 kB), the ~3,400 primes below √(906,600,000),
 * and two windows of 360 buckets.
 */

type Claim = 'polya' | 'mertens';
const TARGETS = [1e6, 1e7, 1e8, 906_600_000] as const;
const TARGET_LABELS = ['10⁶', '10⁷', '10⁸', '906,600,000'];
const ZOOM = { from: 906_000_000, to: 906_600_000 };
const BUCKETS = 360;
const W = 480;
const H = 190;
const PAD_L = 8;
const PAD_R = 8;
const PAD_T = 12;
const PAD_B = 20;

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

type Sieve = ReturnType<typeof createSummatorySieve>;

function Chart({ w, claim, upTo, title, highlightPositive }: { w: SampleWindow; claim: Claim; upTo: number; title: string; highlightPositive: boolean }) {
  const buckets = w.minL.length;
  const lo = claim === 'polya' ? w.minL : w.minM;
  const hi = claim === 'polya' ? w.maxL : w.maxM;
  const filled = Math.min(w.filled, buckets);
  const span = w.to - w.from + 1;
  const bucketMid = (k: number) => w.from + ((k + 0.5) * span) / buckets;
  let yMin = 0;
  let yMax = 0;
  for (let k = 0; k < filled; k++) {
    yMin = Math.min(yMin, lo[k]);
    yMax = Math.max(yMax, hi[k]);
  }
  if (claim === 'mertens') {
    const root = Math.sqrt(Math.max(upTo, w.from));
    yMin = Math.min(yMin, -root);
    yMax = Math.max(yMax, root);
  }
  if (yMax - yMin < 4) {
    yMax += 2;
    yMin -= 2;
  }
  const pad = (yMax - yMin) * 0.06;
  yMax += pad;
  yMin -= pad;
  const sx = (k: number) => PAD_L + (k / buckets) * (W - PAD_L - PAD_R);
  const sy = (v: number) => PAD_T + ((yMax - v) / (yMax - yMin)) * (H - PAD_T - PAD_B);
  const bars: React.ReactNode[] = [];
  for (let k = 0; k < filled; k++) {
    if (lo[k] > hi[k]) continue;
    const positive = claim === 'polya' && hi[k] > 0 && bucketMid(k) >= 2;
    const above = claim === 'mertens' && Math.max(Math.abs(lo[k]), Math.abs(hi[k])) >= Math.sqrt(bucketMid(k));
    bars.push(
      <rect
        key={k}
        x={sx(k)}
        y={sy(hi[k])}
        width={Math.max(1, sx(k + 1) - sx(k))}
        height={Math.max(1, sy(lo[k]) - sy(hi[k]))}
        fill={positive || above ? INK.fails : INK.object}
        opacity={positive || above ? 1 : 0.75}
      />,
    );
  }
  let rootPath = '';
  if (claim === 'mertens') {
    // Draw ±√n only as far as the sieve has reached, so it stays inside the vertical range.
    const last = Math.max(0, Math.min(1, (upTo - w.from + 1) / span));
    const pts = Array.from({ length: 121 }, (_, i) => {
      const f = (i / 120) * last;
      return [PAD_L + f * (W - PAD_L - PAD_R), Math.sqrt(w.from + f * span)] as const;
    });
    rootPath =
      pts.map(([x, r], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${sy(r).toFixed(1)}`).join(' ') +
      ' ' +
      pts.map(([x, r], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${sy(-r).toFixed(1)}`).join(' ');
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={title}>
      <text x={PAD_L} y={10} fontSize={10} fill={INK.dim}>
        {title}
      </text>
      <line x1={PAD_L} x2={W - PAD_R} y1={sy(0)} y2={sy(0)} stroke={highlightPositive ? INK.fails : INK.muted} strokeDasharray="4 3" strokeWidth={1} />
      {rootPath && <path d={rootPath} fill="none" stroke={INK.fails} strokeDasharray="5 3" strokeWidth={1.2} />}
      {bars}
      <text x={PAD_L} y={H - 5} fontSize={9} fill={INK.muted}>
        {fmt(w.from)}
      </text>
      <text x={W - PAD_R} y={H - 5} fontSize={9} fill={INK.muted} textAnchor="end">
        {fmt(w.to)}
      </text>
      <text x={W - PAD_R} y={sy(0) - 3} fontSize={9} fill={INK.muted} textAnchor="end">
        0
      </text>
    </svg>
  );
}

export function PolyaRace() {
  const [claim, setClaim] = useState<Claim>('polya');
  const [targetIndex, setTargetIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const sieveRef = useRef<Sieve | null>(null);
  const runningRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Milliseconds spent running before the current stretch, and when the current stretch began. */
  const spentBefore = useRef(0);
  const startedAt = useRef(0);
  const [elapsed, setElapsed] = useState(0);

  const stop = useCallback(() => {
    if (runningRef.current) spentBefore.current += performance.now() - startedAt.current;
    runningRef.current = false;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setRunning(false);
  }, []);

  const loop = useCallback(() => {
    const sieve = sieveRef.current;
    if (!sieve || !runningRef.current) return;
    const t0 = performance.now();
    let more = true;
    while (more && performance.now() - t0 < 30) more = sieve.step();
    setElapsed(spentBefore.current + performance.now() - startedAt.current);
    setTick((t) => t + 1);
    if (more) timer.current = setTimeout(loop, 0);
    else stop();
  }, [stop]);

  const start = useCallback(
    (index: number, fresh: boolean) => {
      if (fresh || !sieveRef.current) {
        const target = TARGETS[index];
        // The charts start at n = 2: both conjectures are about n ≥ 2, and L(1) = M(1) = 1.
        const windows: { from: number; to: number; buckets: number }[] = [{ from: 2, to: target, buckets: BUCKETS }];
        if (target >= ZOOM.to) windows.push({ ...ZOOM, buckets: BUCKETS });
        sieveRef.current = createSummatorySieve(target, 1 << 16, windows);
        spentBefore.current = 0;
        setElapsed(0);
      }
      startedAt.current = performance.now();
      runningRef.current = true;
      setRunning(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(loop, 0);
    },
    [loop],
  );

  useEffect(() => {
    start(0, true);
    return () => {
      runningRef.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [start]);

  const sieve = sieveRef.current;
  const state = sieve?.state;
  const reached = state?.n ?? 0;
  const target = sieve?.target ?? TARGETS[targetIndex];
  const done = reached >= target;
  const progress = target ? reached / target : 0;
  const crossed = state?.firstPositive ?? null;
  const zoom = sieve?.samples[1];
  const zoomStarted = zoom && reached >= ZOOM.from;

  const pickTarget = (i: number) => {
    setTargetIndex(i);
    stop();
    start(i, true);
  };

  return (
    <DemoFrame>
      <div className="space-y-1 p-2" style={{ background: INK.background }}>
        {sieve && (
          <Chart
            w={sieve.samples[0]}
            claim={claim}
            upTo={reached}
            title={claim === 'polya' ? 'L(n) = λ(1) + … + λ(n); Pólya: never above 0 for n ≥ 2' : 'M(n) = μ(1) + … + μ(n); Mertens: always between ±√n (dashed)'}
            highlightPositive={claim === 'polya' && !!crossed}
          />
        )}
        {zoom && zoomStarted && (
          <Chart w={zoom} claim={claim} upTo={reached} title={`Zoom: n from 906,000,000 to 906,600,000`} highlightPositive={claim === 'polya' && !!crossed} />
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Conjecture"
          options={[
            { value: 'polya', label: 'Pólya: L(n) ≤ 0' },
            { value: 'mertens', label: 'Mertens: |M(n)| < √n' },
          ]}
          value={claim}
          onValueChange={setClaim}
        />
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Run the sieve up to</p>
          <OptionGroup aria-label="Run up to" options={TARGETS.map((_, i) => ({ value: i, label: TARGET_LABELS[i] }))} value={targetIndex} onValueChange={pickTarget} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => (running ? stop() : start(targetIndex, done))}>
            {running ? 'Pause' : done ? 'Run again' : 'Resume'}
          </ActionButton>
          <div className="h-2 min-w-[120px] flex-1 overflow-hidden rounded bg-muted" aria-label={`Progress ${Math.round(progress * 100)}%`}>
            <div className="h-full bg-primary" style={{ width: `${Math.min(100, progress * 100)}%` }} />
          </div>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">{(elapsed / 1000).toFixed(1)} s</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(reached)} label="n reached" />
          {claim === 'polya' ? (
            <>
              <DemoStat value={reached ? fmt(state!.L) : '–'} label="L(n)" />
              <DemoStat value={reached >= 2 ? fmt(state!.maxL) : '–'} label={reached >= 2 ? `Largest L so far (at n = ${fmt(state!.maxLAt)})` : 'Largest L so far'} alarming={!!crossed} />
              <DemoStat value={crossed ? fmt(crossed) : 'none yet'} label="First n ≥ 2 with L(n) > 0" alarming={!!crossed} />
            </>
          ) : (
            <>
              <DemoStat value={reached ? fmt(state!.M) : '–'} label="M(n)" />
              <DemoStat value={reached ? fmt(Math.sqrt(reached)) : '–'} label="√n" />
              <DemoStat value={reached >= 2 ? state!.maxMertensRatio.toFixed(3) : '–'} label={`Largest |M(n)|/√n (at n = ${fmt(state?.maxMertensAt ?? 1)})`} />
            </>
          )}
        </div>
        <DemoCallout tone={claim === 'polya' && crossed ? 'rose' : undefined}>
          {claim === 'polya' && !crossed && (
            <>
              λ(n) is +1 when n has an even number of prime factors (counted with repetition) and −1 when odd. Pólya asked in 1919 whether the odd ones always keep
              the lead, so that L(n) ≤ 0 from n = 2 on. Up to {fmt(reached)}, the largest value is {reached >= 2 ? fmt(state!.maxL) : '0'}: the curve touches 0 and
              never rises above it.{' '}
              {targetIndex < 3
                ? 'Choose 906,600,000 and let it run: it takes around a quarter of a minute on a fast computer and a few minutes on a phone, and you can pause at any time.'
                : 'Keep it running.'}
            </>
          )}
          {claim === 'polya' && crossed && (
            <>
              At n = {fmt(crossed)}, L(n) = 1: more numbers up to here have an even number of prime factors than an odd number. The conjecture is false, and this is
              the smallest counterexample{crossed === POLYA_FIRST_COUNTEREXAMPLE ? ', the same number Minoru Tanaka found in 1980' : ''}. C. B. Haselgrove had proved in 1958 that a counterexample exists without finding one. L
              rises to {fmt(state!.maxL)} at n = {fmt(state!.maxLAt)} and then falls back below 0 for a very long time.
            </>
          )}
          {claim === 'mertens' && (
            <>
              μ(n) is λ(n) for numbers with no repeated prime factor and 0 otherwise. Stieltjes and Mertens conjectured that |M(n)| &lt; √n for every n &gt; 1. Up to{' '}
              {fmt(reached)} the largest ratio |M(n)|/√n is {reached >= 2 ? `${state!.maxMertensRatio.toFixed(3)}, at n = ${fmt(state!.maxMertensAt)}` : '–'}, below 1. In 1985 Andrew Odlyzko and Herman te Riele proved
              the conjecture false, without producing a counterexample. Nobody knows one: computation has found none below 10¹⁶, and the first is thought to be
              astronomically far out. Here no amount of running the demo would help.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          A segmented sieve with the primes up to √n factors every n exactly; the charts show, for each of {BUCKETS} slices of the range, the lowest and highest values
          in that slice. Running to 906,600,000 means factoring 906,600,000 numbers in your browser. Rose marks any slice where the conjecture fails.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
