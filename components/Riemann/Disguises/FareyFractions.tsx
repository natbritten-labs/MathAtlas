'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/rh/numerics';
import { mertens } from '@/lib/rh/primes';
import {
  fareyCounts,
  fareySequence,
  makeFareyScan,
  spacingDiscrepancy,
  stepFareyScan,
  type FareyScan,
} from '@/lib/rh/equivalents';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, MONO, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped, hairline } from '../Explicit/shared';

/**
 * The Farey sequence of order n against the same number of evenly spaced
 * points, with every displacement drawn; then the Franel–Landau sum D(n) for
 * every n up to 2000, from fractions generated here by the next-term rule.
 */

const PICTURE_MAX = 60;
const SCAN_MAX = 2000;
/** The cosine sum is checked against M(n) + 1 for every n up to this. */
const BRIDGE_UP_TO = 500;
const SIDE = 18;
const PLOT_MARGIN = { left: 52, right: 14, top: 22, bottom: 36 };

const CAPS = [
  { value: 500, label: 'n ≤ 500' },
  { value: 1000, label: 'n ≤ 1,000' },
  { value: 2000, label: 'n ≤ 2,000' },
];

interface ScanState {
  /** D(n) for every n ≤ done. */
  sums: Float64Array;
  done: number;
  current: FareyScan | null;
  fractions: number;
  ms: number;
  bridgeChecked: number;
  bridgeWorst: number;
  largest: number;
  largestAt: number;
}

export function FareyFractions() {
  const [order, setOrder] = useState(7);
  const [compare, setCompare] = useState(false);
  const [seed, setSeed] = useState(1);
  const [pick, setPick] = useState(0.4);
  const [cap, setCap] = useState(500);
  const [, setTick] = useState(0);
  const [mounted, setMounted] = useState(false);

  const counts = useMemo(() => fareyCounts(SCAN_MAX), []);
  const M = useMemo(() => mertens(SCAN_MAX), []);

  // --- The picture -----------------------------------------------------------------------

  const picture = useMemo(() => {
    const sequence = fareySequence(order);
    const total = sequence.length - 1;
    const values = sequence.slice(1).map(([a, b]) => a / b);
    const scan = makeFareyScan(order, total);
    stepFareyScan(scan);
    return { sequence, total, values, scan };
  }, [order]);

  const random = useMemo(() => {
    const rng = makeRng(seed * 1000 + order);
    const points = Array.from({ length: picture.total }, () => rng.uniform()).sort((x, y) => x - y);
    return { points, sum: spacingDiscrepancy(points) };
  }, [picture.total, seed, order]);

  // The neighbouring pair of fractions around the point the reader last touched.
  const gap = useMemo(() => {
    const { sequence } = picture;
    let k = 1;
    while (k < sequence.length - 1 && sequence[k][0] / sequence[k][1] < pick) k++;
    return { left: sequence[k - 1], right: sequence[k] };
  }, [picture, pick]);
  const [ga, gb] = gap.left;
  const [gc, gd] = gap.right;

  const pictureRef = useCanvas(
    (ctx, width, height) => {
      const x = (v: number) => SIDE + v * (width - 2 * SIDE);
      const rowFarey = 78;
      const rowEven = 150;
      const barsMid = height - 62;
      const barsHalf = 44;
      const { sequence, total, values } = picture;

      // The selected gap, and the mediant that will one day divide it.
      ctx.fillStyle = INK.accentSoft;
      ctx.fillRect(x(ga / gb), rowFarey - 34, x(gc / gd) - x(ga / gb), 34);
      const mediant = (ga + gc) / (gb + gd);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x(mediant), rowFarey - 34);
      ctx.lineTo(x(mediant), rowFarey);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `${ga + gc}/${gb + gd}`, Math.max(22, Math.min(width - 22, x(mediant))), rowFarey - 44, INK.accent, 'center', MONO);

      // The two lines.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x(0), rowFarey);
      ctx.lineTo(x(1), rowFarey);
      ctx.moveTo(x(0), rowEven);
      ctx.lineTo(x(1), rowEven);
      ctx.stroke();

      // Displacements: from each fraction down to its evenly spaced partner.
      ctx.strokeStyle = INK.error;
      ctx.lineWidth = total > 400 ? 0.6 : 1;
      ctx.beginPath();
      for (let k = 1; k <= total; k++) {
        ctx.moveTo(x(values[k - 1]), rowFarey);
        ctx.lineTo(x(k / total), rowEven);
      }
      ctx.stroke();

      // Evenly spaced points.
      ctx.strokeStyle = INK.smooth;
      ctx.lineWidth = total > 400 ? 0.6 : 1.2;
      ctx.beginPath();
      for (let k = 0; k <= total; k++) {
        ctx.moveTo(x(k / total), rowEven);
        ctx.lineTo(x(k / total), rowEven + 8);
      }
      ctx.stroke();

      // Farey fractions: the smaller the denominator, the taller the tick.
      ctx.strokeStyle = INK.prime;
      ctx.lineWidth = total > 400 ? 0.7 : 1.4;
      ctx.beginPath();
      for (const [a, b] of sequence) {
        ctx.moveTo(x(a / b), rowFarey);
        ctx.lineTo(x(a / b), rowFarey - (5 + 22 / b ** 0.7));
      }
      ctx.stroke();

      // Labels, smallest denominators first, wherever there is room.
      const placed: number[] = [];
      const byDenominator = sequence.slice().sort((p, q) => p[1] - q[1] || p[0] - q[0]);
      for (const [a, b] of byDenominator) {
        const px = x(a / b);
        const text = `${a}/${b}`;
        const half = 3.6 * text.length + 4;
        if (placed.some((other) => Math.abs(other - px) < half + 12)) continue;
        placed.push(px);
        label(ctx, text, px, rowFarey + 12, INK.prime, 'center', MONO);
        if (placed.length > 40) break;
      }

      // The displacement of each fraction, magnified.
      const farey = values.map((f, k) => f - (k + 1) / total);
      const rand = random.points.map((u, k) => u - (k + 1) / total);
      let top = 1e-9;
      for (const d of farey) top = Math.max(top, Math.abs(d));
      if (compare) for (const d of rand) top = Math.max(top, Math.abs(d));
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(x(0), barsMid);
      ctx.lineTo(x(1), barsMid);
      ctx.stroke();
      if (compare) {
        ctx.strokeStyle = INK.smooth;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 1; k <= total; k++) {
          ctx.moveTo(x(k / total), barsMid);
          ctx.lineTo(x(k / total), barsMid - (rand[k - 1] / top) * barsHalf);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = INK.error;
      ctx.lineWidth = total > 400 ? 0.8 : 1.6;
      ctx.beginPath();
      for (let k = 1; k <= total; k++) {
        ctx.moveTo(x(k / total), barsMid);
        ctx.lineTo(x(k / total), barsMid - (farey[k - 1] / top) * barsHalf);
      }
      ctx.stroke();

      label(ctx, `F_${order}: ${grouped(total + 1)} fractions`, SIDE, 14, INK.prime);
      label(ctx, `${grouped(total)} evenly spaced points`, SIDE, rowEven + 22, INK.smooth);
      label(ctx, `displacements, magnified: full height is ${sig(top, 2)}`, SIDE, barsMid - barsHalf - 10, INK.dim);
    },
    [picture, random, compare, ga, gb, gc, gd, order],
  );

  const choose = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.pointerType !== 'mouse' && e.buttons === 0) return;
    const width = e.currentTarget.clientWidth;
    setPick(Math.max(1e-6, Math.min(1, (pointerPos(e)[0] - SIDE) / (width - 2 * SIDE))));
  };

  // --- D(n) for every n ------------------------------------------------------------------

  const state = useRef<ScanState | null>(null);
  useEffect(() => {
    state.current = {
      sums: new Float64Array(SCAN_MAX + 1),
      done: 0,
      current: null,
      fractions: 0,
      ms: 0,
      bridgeChecked: 0,
      bridgeWorst: 0,
      largest: 0,
      largestAt: 0,
    };
    setMounted(true);
    return () => {
      state.current = null;
    };
  }, []);

  const scan = state.current;
  const done = scan?.done ?? 0;

  useChunkedLoop(
    (budgetMs) => {
      const s = state.current;
      if (!s) return false;
      const start = performance.now();
      while (s.done < cap && performance.now() - start < budgetMs) {
        const n = s.done + 1;
        if (!s.current) s.current = makeFareyScan(n, counts[n], n <= BRIDGE_UP_TO);
        const before = s.current.count;
        const finished = stepFareyScan(s.current, 25_000);
        s.fractions += s.current.count - before;
        if (!finished) continue;
        s.sums[n] = s.current.absSum;
        if (s.current.trig) {
          s.bridgeChecked = n;
          s.bridgeWorst = Math.max(s.bridgeWorst, Math.abs(s.current.cosSum - (M[n] + 1)));
        }
        const scaled = s.current.absSum / Math.sqrt(n);
        if (n >= 2 && scaled > s.largest) {
          s.largest = scaled;
          s.largestAt = n;
        }
        s.current = null;
        s.done = n;
      }
      s.ms += performance.now() - start;
      setTick((t) => t + 1);
      return s.done < cap;
    },
    mounted && done < cap,
    { budgetMs: 9 },
  );

  const shown = Math.min(done, cap);
  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, cap], [0, 0.32], PLOT_MARGIN);
      drawAxes(ctx, plot, niceTicks(0, cap, width < 480 ? 4 : 5), [0, 0.1, 0.2, 0.3], {
        xLabel: 'order n of the Farey sequence',
        fmtX: grouped,
        fmtY: (v) => fixed(v, 1),
      });
      if (scan) {
        const pts: [number, number][] = [];
        for (let n = 1; n <= shown; n++) pts.push([n, scan.sums[n] / Math.sqrt(n)]);
        drawCurve(ctx, plot, pts, INK.error, 1.5);
        if (scan.largestAt > 0 && scan.largestAt <= cap) {
          disc(ctx, plot.x(scan.largestAt), plot.y(scan.largest), 3.5, INK.computed);
          label(ctx, `${fixed(scan.largest, 3)} at n = ${scan.largestAt}`, plot.x(scan.largestAt) + 8, plot.y(scan.largest) - 4, INK.computed);
        }
      }
      hairline(ctx, plot, order, INK.accent);
      label(ctx, 'D(n)/√n', plot.left + 2, 10, INK.dim);
    },
    [cap, shown, order, mounted],
  );

  const cosine = picture.scan.cosSum;
  const mPlusOne = M[order] + 1;
  const expectedLength = (3 * order * order) / Math.PI ** 2;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={pictureRef}
          className="h-[330px] w-full cursor-crosshair touch-pan-y touch-pinch-zoom"
          role="img"
          aria-label={`The ${picture.total + 1} Farey fractions of order ${order} on a line, joined to ${picture.total} evenly spaced points on a second line; the displacements add up to ${fixed(picture.scan.absSum, 3)}`}
          onPointerDown={choose}
          onPointerMove={choose}
        />
        <canvas
          ref={plotRef}
          className="h-[220px] w-full"
          role="img"
          aria-label={`The Franel–Landau sum D(n) divided by the square root of n, for n up to ${shown}`}
        />
      </div>

      <DemoControls>
        <LabeledSlider
          label={`Order n of the picture (cap ${PICTURE_MAX})`}
          value={order}
          displayValue={`n = ${order}`}
          min={1}
          max={PICTURE_MAX}
          step={1}
          onValueChange={setOrder}
        />

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setOrder((n) => Math.max(1, n - 1))} disabled={order <= 1}>
            n − 1
          </ActionButton>
          <ActionButton primary onClick={() => setOrder((n) => Math.min(PICTURE_MAX, n + 1))} disabled={order >= PICTURE_MAX}>
            Step: n + 1
          </ActionButton>
          <ToggleButton pressed={compare} onPressedChange={setCompare} tone="blue">
            Compare with random points
          </ToggleButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={!compare}>
            New sample
          </ActionButton>
        </div>

        <DemoCallout>
          Between the neighbours {ga}/{gb} and {gc}/{gd}: {gb} × {gc} − {ga} × {gd} = {gb * gc - ga * gd}. Every pair of
          neighbours in every Farey sequence gives exactly 1. The next fraction to arrive between them is their mediant,
          ({ga} + {gc})/({gb} + {gd}) = {ga + gc}/{gb + gd}, and it arrives at n = {gb + gd}. Touch the upper line to
          choose another gap.
        </DemoCallout>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={grouped(picture.total + 1)}
            label={`fractions in F_${order}; 3n²/π² is ${fixed(expectedLength, 1)}`}
            tone="amber"
          />
          <DemoStat value={fixed(picture.scan.absSum, 4)} label={`D(${order}), the sum of all the displacements`} tone="rose" />
          <DemoStat value={fixed(picture.scan.absSum / Math.sqrt(order), 4)} label={`D(${order})/√${order}`} tone="rose" />
          <DemoStat
            value={compare ? fixed(random.sum, 3) : '—'}
            label={`the same sum for ${grouped(picture.total)} random points, sample ${seed}`}
            tone="blue"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(cosine, 9)} label={`∑ cos 2πf over the fractions of F_${order}`} tone="emerald" />
          <DemoStat
            value={mPlusOne < 0 ? `−${-mPlusOne}` : String(mPlusOne)}
            label={`M(${order}) + 1, from a sieve of μ`}
            tone="amber"
            alarming={Math.abs(cosine - mPlusOne) > 1e-6}
          />
          <DemoStat
            value={scan && scan.bridgeChecked > 0 ? sig(scan.bridgeWorst, 2) : '—'}
            label={`largest gap between those two for every n ≤ ${scan?.bridgeChecked ?? 0}`}
            tone="emerald"
          />
          <DemoStat
            value={scan && scan.largestAt > 0 ? fixed(scan.largest, 4) : '—'}
            label={`largest D(n)/√n for 2 ≤ n ≤ ${grouped(shown)}${scan && scan.largestAt > 0 ? `, at n = ${scan.largestAt}` : ''}`}
            tone="rose"
          />
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">How far to compute D(n) (cap {grouped(SCAN_MAX)})</div>
          <OptionGroup options={CAPS} value={cap} onValueChange={setCap} aria-label="How far to compute D(n)" />
        </div>
        {done < cap ? (
          <Progress fraction={(done / cap) ** 3} name="Farey sums computed">
            n = {grouped(done)} of {grouped(cap)}; {grouped(scan?.fractions ?? 0)} fractions
          </Progress>
        ) : (
          <DemoNote>
            Every Farey sequence up to order {grouped(cap)} generated: {grouped(scan?.fractions ?? 0)} fractions in{' '}
            {fixed((scan?.ms ?? 0) / 1000, 2)} s. The sequence of order {grouped(cap)} alone has {grouped(counts[cap] + 1)}.
          </DemoNote>
        )}

        <Legend>
          <Key colour={INK.prime}>Farey fractions (taller tick, smaller denominator)</Key>
          <Key colour={INK.smooth}>the same number of evenly spaced points{compare ? ', and the displacements of random points' : ''}</Key>
          <Key colour={INK.error}>displacements, and their sum D(n)</Key>
          <Key colour={INK.accent} dashed>
            the mediant of the chosen neighbours
          </Key>
        </Legend>
        <DemoNote>
          The k-th fraction above zero, f<sub>k</sub>, is joined to the k-th of A evenly spaced points, k/A, where A is
          the number of fractions in (0, 1]. D(n) is the total length of those displacements. Franel and Landau (1924):
          the Riemann hypothesis is equivalent to D(n) growing no faster than n<sup>½ + ε</sup> for every ε &gt; 0,
          which makes that bound a theorem since November 2026.
          Random points do far worse: their sum grows like n itself. The fractions are produced in order by the
          next-term rule, with no sorting, and the sums are double-precision arithmetic: after an early peak D(n)/√n drifts
          slowly downwards over this range, which is what the theorem leads you to expect and by itself proves nothing about larger n. The cosine sum
          is the bridge to the Möbius walk: over all of F<sub>n</sub> it comes to M(n) + 1 exactly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
