'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { type WallAnalysis, Fn, WallScan, analyseWall, log10Band } from '@/lib/skolem/torus';
import { INK, disc, drawAxes, drawCurve, makePlot, niceTicks, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';
import { grouped, num } from '../shared/format';
import { WallPicker, wallExample } from './WallPicker';

/**
 * Per n, the size of the dominant part against the size of the small term, and then a long scan for
 * the closest approaches of the orbit to the curve F = 0: polynomially close, against a target that
 * shrinks exponentially.
 */

const SCAN_TARGETS = [5, 6, 7];

/** An exponent for display: whole numbers once it is large, three figures otherwise. */
const expText = (x: number): string => (Math.abs(x) >= 100 ? grouped(x).replace('-', '−') : num(x, 3));

export function GapScan() {
  const [id, setId] = useState('eight-zeros');
  const [count, setCount] = useState(80);
  const [logTarget, setLogTarget] = useState(6);
  const example = wallExample(id);
  const rec = useMemo(() => makeRecurrence(example.coeffs, example.init), [example]);
  const w = useMemo(() => analyseWall(rec), [rec]);
  const scan = useRef<WallScan | null>(null);
  // Starts on load, in small chunks, so the chart is never empty.
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  if (w && (!scan.current || scan.current.w !== w)) scan.current = new WallScan(w);
  const target = 10 ** logTarget;

  useChunkedLoop(
    (budget) => {
      const s = scan.current;
      if (!s) return false;
      const t0 = performance.now();
      while (s.n < target && performance.now() - t0 < budget) s.advance(Math.min(20000, target - s.n));
      setTick((t) => (t + 1) % 1_000_000);
      const more = s.n < target;
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!w) return;
      const dom: [number, number][] = [];
      const small: [number, number][] = [];
      let lo = Infinity;
      let hi = -Infinity;
      for (let n = 0; n <= count; n++) {
        const f = Math.abs(Fn(w, n));
        const d = (f > 0 ? Math.log10(f) : -300) + n * Math.log10(w.modulus);
        const sm = log10Band(w, n) + n * Math.log10(w.modulus);
        dom.push([n, d]);
        small.push([n, sm]);
        for (const v of [d, sm]) {
          if (v > -250) {
            lo = Math.min(lo, v);
            hi = Math.max(hi, v);
          }
        }
      }
      const plot = makePlot(width, height, [0, count], [lo - 1, hi + 1], { left: 46, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, count, 6), niceTicks(lo, hi, 5), { xLabel: 'n', fmtY: (v) => `10^${v}` });
      drawCurve(ctx, plot, small, INK.muted, 2, [6, 4]);
      drawCurve(ctx, plot, dom, INK.dominant, 1.5);
      dom.forEach(([n, d]) => disc(ctx, plot.x(n), plot.y(Math.max(d, lo - 1)), 2.2, INK.dominant));
      for (const z of example.zeros) if (z <= count) disc(ctx, plot.x(z), plot.y(small[z][1]), 5, INK.zero);
    },
    [w, count, example]
  );

  const s = scan.current;
  const records = s ? s.records.filter((r) => r.n > 0) : [];

  const refScan = useCanvas(
    (ctx, width, height) => {
      if (!w || !s) return;
      const xMax = Math.max(2, Math.log10(Math.max(10, s.n)));
      const plot = makePlot(width, height, [0, xMax], [-14, 1], { left: 46, right: 12, top: 14, bottom: 38 });
      const xt = Array.from({ length: Math.floor(xMax) + 1 }, (_, i) => i);
      drawAxes(ctx, plot, xt, [-12, -8, -4, 0], { xLabel: 'n (log scale)', fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`), fmtY: (v) => (v === 0 ? '1' : `10^${v}`) });
      // The band a zero needs, which falls off the chart almost at once.
      const band: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const x = (xMax * i) / 200;
        band.push([x, Math.max(-14.5, log10Band(w, 10 ** x))]);
      }
      drawCurve(ctx, plot, band, INK.zero, 2, [6, 4]);
      const pts: [number, number][] = records.map((r) => [Math.log10(r.n), Math.max(-14, r.log10F)]);
      drawCurve(ctx, plot, pts, INK.term, 1.5);
      for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 3, INK.term);
    },
    [w, s?.n, records.length]
  );

  const best = records.length ? records[records.length - 1] : null;

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <canvas
          ref={ref}
          className="h-[240px] w-full rounded"
          role="img"
          aria-label="For each n on a log scale: the size of the dominant part and of the small term; zeros are where they meet"
        />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
          <canvas
            ref={refScan}
            className="h-[220px] w-full rounded"
            role="img"
            aria-label="Record closest approaches of the orbit to the curve F = 0 against n on log scales, and the band a zero needs, which plunges off the chart"
          />
          <div className="grid grid-cols-2 content-start gap-3">
            <DemoStat value={s ? grouped(s.n) : '–'} label="n scanned" tone="emerald" />
            <DemoStat value={best ? `10^${num(best.log10F, 3)}` : '–'} label={best ? `closest to the curve, at n = ${grouped(best.n)}` : 'closest to the curve'} tone="amber" />
            <DemoStat value={best ? `10^${expText(log10Band(w as WallAnalysis, best.n))}` : '–'} label="the band a zero needed there" tone="rose" />
            <DemoStat value={example.zeros.length ? example.zeros[example.zeros.length - 1] : '–'} label="last zero (certified complete)" tone="rose" />
          </div>
        </div>
      </div>
      <DemoControls>
        <WallPicker
          value={id}
          onChange={(v) => {
            setId(v);
            setRunning(false);
          }}
        />
        <LabeledSlider label="n up to (top chart)" min={30} max={300} step={10} value={count} onValueChange={setCount} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Scan to</span>
          {SCAN_TARGETS.map((t) => (
            <ActionButton key={t} primary={logTarget === t} onClick={() => setLogTarget(t)}>
              10{superscript(t)}
            </ActionButton>
          ))}
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={!w || (!!s && s.n >= target && !running)}>
            {running ? 'Pause' : s && s.n > 0 && s.n < target ? 'Resume' : 'Scan'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              if (w) scan.current = new WallScan(w);
              setTick((t) => t + 1);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.dominant}>|dominant part| = Mⁿ·|F(nθ₁, nθ₂)|</Key>
          <Key colour={INK.muted} dashed>
            |small term| = |c₃|·|r|ⁿ
          </Key>
          <Key colour={INK.term}>record closest approaches to the curve</Key>
          <Key colour={INK.zero}>zeros, and the band a zero needs</Key>
        </Legend>
        <GapCallout n={s?.n ?? 0} best={best} w={w} />
        <DemoNote>
          The angles nθ₁, nθ₂ are reduced mod 2π in double precision, accurate to about n·10⁻¹⁶ radians, ample for the closeness shown. A record is an n whose orbit
          point is closer to the curve F = 0 than every earlier one, measured by |F|. For points spread at random over the torus the record after N steps would be
          about 1/N; the dashed rose line is |c₃|ρⁿ, the distance a zero would need.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function GapCallout({ n, best, w }: { n: number; best: { n: number; log10F: number; gap: number } | null; w: WallAnalysis | null }) {
  if (!w) return <DemoCallout tone="violet">This recurrence does not have the wall shape.</DemoCallout>;
  if (!best || n < 1000) {
    return (
      <DemoCallout>
        In the top chart the two curves meet only at the zeros, all early, and then the dominant part pulls away at a steady slope. Press Scan to follow the closest
        approaches of the orbit to the curve far beyond, to a million or ten million.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      Up to n = {grouped(n)} the orbit came within 10<sup>{num(best.log10F, 3)}</sup> of the curve (at n = {grouped(best.n)}), while a zero there would have needed
      10<sup>{expText(log10Band(w, best.n))}</sup>. The records fall like a power of n and the target like an exponential, so the race looks hopeless for any
      later zero. Turning that into a proof needs a lower bound for |F(nθ₁, nθ₂)| of the form n<sup>−C</sup>, and none has been published. A single cosine
      vanishes only at isolated angles, and closeness to those is a linear form in logarithms, which Baker’s theorem bounds; a sum of two cosines vanishes along a
      whole curve, and no such reduction is known. The Lean proof of December 2026 bounds the zeros in this case too, far beyond any scan; it is not yet refereed.
    </DemoCallout>
  );
}
