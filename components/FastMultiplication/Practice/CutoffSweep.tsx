'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, useFirstSight } from '../shared/Kit';
import { INK } from '../shared/palette';
import { duration, patience, tooClose, type Timing } from '../shared/timing';
import { useTimer } from '../shared/useTimer';

const SIZES = [128, 256, 512] as const;
/** 2, 4, … up to half the size. A cutoff of n itself would just be the ordinary method. */
const cutoffsFor = (n: number) => Array.from({ length: Math.log2(n) - 1 }, (_, i) => 2 ** (i + 1));

/** Strassen's method on this device, switching to the ordinary one below a cutoff: which cutoff is fastest? */
export function CutoffSweep() {
  const { time, cancel, where } = useTimer();
  const [n, setN] = useState<number>(128);
  const [results, setResults] = useState<Record<number, Timing>>({});
  const [plain, setPlain] = useState<Timing | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const turn = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const cutoffs = cutoffsFor(n);

  const run = async (size = n) => {
    // Results that arrive after a newer measurement has begun are dropped.
    const mine = ++turn.current;
    cancel();
    setBusy(true);
    setNote('');
    setResults({});
    setPlain(null);
    const budget = size >= 512 ? 250 : 80;
    const whole = await time({ kind: 'matrices', method: 'ordinary', n: size, stop: size, seed: 1, budget });
    if (turn.current !== mine) return;
    setPlain(whole);
    let before = 0;
    for (const c of cutoffsFor(size).reverse()) {
      // The smallest cutoffs can take several times as long as the one before.
      if (before * 2 > patience(where)) {
        setNote(`Smaller cutoffs were skipped: one product with cutoff ${c} would take more than ${duration(before)} here.`);
        break;
      }
      const t = await time({ kind: 'matrices', method: 'strassen', n: size, stop: c, seed: 1, budget });
      if (turn.current !== mine) return;
      if (!t) continue;
      before = t.ms;
      setResults((r) => ({ ...r, [c]: t }));
    }
    setBusy(false);
  };
  const stopSweep = () => {
    turn.current++;
    cancel();
    setBusy(false);
    setNote('Stopped before every cutoff was measured.');
  };
  useFirstSight(box, () => void run(128));
  useEffect(() => () => void turn.current++, []);

  const done = Object.entries(results).map(([c, t]) => [Number(c), t.ms] as const);
  const best = done.length ? done.reduce((a, b) => (b[1] < a[1] ? b : a)) : null;
  const all = [...done.map(([, ms]) => ms), plain?.ms ?? 0].filter((v) => v > 0);
  const agreed = [...Object.values(results), ...(plain ? [plain] : [])].every((t) => t.agrees);
  const hi = all.length ? Math.max(...all) * 1.1 : 1;

  return (
    <DemoFrame>
      <div ref={box} />
      <Board>
        <Caption>
          Time for one {n} × {n} product with Strassen’s method, measured on this device, for each cutoff: blocks of that size or smaller are multiplied the ordinary way. The dashed line is the ordinary method throughout.
        </Caption>
        <PixelSvg height={240} label={best ? `Fastest cutoff ${best[0]}, ${best[1].toFixed(1)} milliseconds` : 'Timings not yet measured'}>
          {(w, h) => {
            const b = { left: 52, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(1, Math.log2(n) - 1, b.left, b.right);
            const y = linear(0, hi, b.bottom, b.top);
            const pts = cutoffs.filter((c) => results[c]).map((c) => [x(Math.log2(c)), y(results[c].ms)] as const);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={cutoffs.map((c) => Math.log2(c))} yTicks={[0, hi / 2, hi].map((v) => Number(v.toPrecision(2)))} formatX={(k) => String(2 ** k)} formatY={(v) => String(v)} xLabel="cutoff" yLabel="milliseconds" />
                {plain && <line x1={b.left} x2={b.right} y1={y(plain.ms)} y2={y(plain.ms)} stroke={INK.add} strokeDasharray="5 3" />}
                <path d={pathThrough(pts)} fill="none" stroke={INK.product} strokeWidth={2} />
                {cutoffs.filter((c) => results[c]).map((c) => (
                  <circle key={c} cx={x(Math.log2(c))} cy={y(results[c].ms)} r={best?.[0] === c ? 6 : 3.5} fill={best?.[0] === c ? INK.picked : INK.product} />
                ))}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.product, 'Strassen with this cutoff'], [INK.add, 'ordinary method'], [INK.picked, 'fastest cutoff']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Matrix size" value={n} onValueChange={(v) => { setN(v); void run(v); }} options={SIZES.map((s) => ({ value: s, label: `${s} × ${s}` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => void run()} disabled={busy}>{busy ? 'Measuring…' : 'Measure again'}</ActionButton>
          {busy && <ActionButton onClick={stopSweep}>Stop</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={best ? String(best[0]) : '–'} label="fastest cutoff" tone="violet" />
          <DemoStat value={best ? duration(best[1]) : '–'} label="with that cutoff" />
          <DemoStat value={plain ? duration(plain.ms) : '–'} label={where === 'worker' ? 'ordinary, in a worker' : 'ordinary, on this page'} />
        </div>
        <DemoCallout tone={agreed ? undefined : 'rose'}>
          {!best || !plain
            ? busy ? 'Measuring on this device…' : 'Press Measure again to time the cutoffs.'
            : tooClose(best[1], plain.ms)
              ? `Too close to call: the best cutoff, ${best[0]}, took ${duration(best[1])} and the ordinary method ${duration(plain.ms)}. The gap is no bigger than the noise from run to run.`
            : best[1] < plain.ms
              ? `Fastest with cutoff ${best[0]}: ${(plain.ms / best[1]).toFixed(2)} times as fast as the ordinary method. Recursing all the way down to 2 × 2 is ${results[2] ? `${(results[2].ms / best[1]).toFixed(1)} times slower than that` : 'much slower'}.`
              : `At this size the ordinary method wins on this device, with ${duration(plain.ms)} against ${duration(best[1])} for the best cutoff. ${n < 512 ? 'Try a bigger size.' : 'Strassen needs larger matrices here.'}`}
          {note && ` ${note}`}
          {!agreed && ' One of the answers failed its check, so do not trust these times.'}
        </DemoCallout>
        <DemoNote>
          Each point is the fastest of several samples after a warm-up run, and each answer is checked. Small blocks cost more in bookkeeping, copying and additions than the saved multiplications are worth. Real libraries that use Strassen stop at blocks of a few hundred to a few thousand; most do not use it at all.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
