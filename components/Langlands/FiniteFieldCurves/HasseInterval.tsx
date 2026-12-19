'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mod, primesUpTo } from '@/lib/langlands/arith';
import { countPoints, discriminant, getCurve, traceOfFrobenius } from '@/lib/langlands/elliptic';
import {
  createCurveCensus,
  hasseBound,
  hasseRatio,
  missingCounts,
  summariseTraces,
  type TraceRecord,
} from '@/lib/langlands/finite-fields';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { CURVE_OPTIONS, SUM_COLOUR, formatCount, formatSigned } from './shared';

/**
 * a_p against p for every prime up to a limit, inside the parabola ±2√p that
 * Hasse's theorem says it can never leave; and, for one prime, the point
 * counts of every curve y² = x³ + ax + b at once.
 */

const MAX_LIMIT = 20000;
const PRIMES = primesUpTo(MAX_LIMIT);
const CENSUS_PRIMES = primesUpTo(151).filter((p) => p >= 5);
const PRIMES_PER_FRAME = 14;
const SCATTER_HEIGHT = 340;
const CENSUS_HEIGHT = 220;
const COMPARE_OPTIONS = [{ value: 'none', label: 'none' }, ...CURVE_OPTIONS];

interface Trace {
  aps: Int16Array;
  done: number;
}

function primesBelow(limit: number): number {
  let lo = 0;
  let hi = PRIMES.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (PRIMES[mid] <= limit) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function niceTicks(max: number, target: number): number[] {
  const raw = max / target;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  const ticks: number[] = [];
  for (let t = 0; t <= max + 1e-9; t += step) ticks.push(t);
  return ticks;
}

export function HasseInterval() {
  const [curveLabel, setCurveLabel] = useState('11a');
  const [compareLabel, setCompareLabel] = useState('none');
  const [limit, setLimit] = useState(5000);
  const [picked, setPicked] = useState<number | null>(null);
  const [censusIndex, setCensusIndex] = useState(CENSUS_PRIMES.indexOf(37));
  const [version, setVersion] = useState(0);

  const tracesRef = useRef(new Map<string, Trace>());
  const traceFor = (name: string): Trace => {
    let t = tracesRef.current.get(name);
    if (!t) {
      t = { aps: new Int16Array(PRIMES.length), done: 0 };
      tracesRef.current.set(name, t);
    }
    return t;
  };

  const count = primesBelow(limit);
  const active = compareLabel === 'none' || compareLabel === curveLabel ? [curveLabel] : [curveLabel, compareLabel];
  const main = traceFor(curveLabel);
  const other = active.length > 1 ? traceFor(compareLabel) : null;
  const scanning = active.some((name) => traceFor(name).done < count);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let computed = 0;
      while (computed < PRIMES_PER_FRAME && performance.now() - start < budgetMs) {
        let worked = false;
        for (const name of active) {
          const t = traceFor(name);
          if (t.done >= count) continue;
          t.aps[t.done] = traceOfFrobenius(getCurve(name).curve, PRIMES[t.done]);
          t.done++;
          worked = true;
        }
        if (!worked) break;
        computed++;
      }
      setVersion((v) => v + 1);
      return active.some((name) => traceFor(name).done < count);
    },
    scanning,
    { budgetMs: 8, onDone: () => setVersion((v) => v + 1) },
  );

  const recordsOf = (name: string, t: Trace): TraceRecord[] => {
    const disc_ = discriminant(getCurve(name).curve);
    const out: TraceRecord[] = [];
    const n = Math.min(t.done, count);
    for (let i = 0; i < n; i++) out.push({ p: PRIMES[i], ap: t.aps[i], bad: mod(disc_, PRIMES[i]) === 0 });
    return out;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const records = useMemo(() => recordsOf(curveLabel, main), [curveLabel, main, count, version]);
  const otherRecords = useMemo(
    () => (other ? recordsOf(compareLabel, other) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [compareLabel, other, count, version],
  );
  const summary = useMemo(() => summariseTraces(records), [records]);
  const otherSummary = useMemo(() => summariseTraces(otherRecords), [otherRecords]);

  const entry = getCurve(curveLabel);
  const yMax = 2 * Math.sqrt(limit) * 1.1;
  const margin = { left: 44, right: 12, top: 14, bottom: 38 };

  const scatterRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, limit], [-yMax, yMax], margin);
      const yTicks = niceTicks(yMax, 3);
      drawAxes(ctx, plot, niceTicks(limit, width < 500 ? 4 : 8), [...yTicks.slice(1).map((t) => -t).reverse(), ...yTicks], {
        xLabel: 'prime p',
        yLabel: 'a_p',
        fmtX: (v) => formatCount(v),
        fmtY: (v) => formatSigned(v),
      });
      const upper: [number, number][] = [];
      const lower: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const x = (limit * i * i) / 90000; // denser near zero, where the parabola turns fastest
        upper.push([x, 2 * Math.sqrt(x)]);
        lower.push([x, -2 * Math.sqrt(x)]);
      }
      drawCurve(ctx, plot, upper, INK.truth, 1.5, [6, 5]);
      drawCurve(ctx, plot, lower, INK.truth, 1.5, [6, 5]);
      drawCurve(ctx, plot, [[0, 0], [limit, 0]], INK.axis, 1);
      label(ctx, '+2√p', plot.x(limit) - 6, plot.y(2 * Math.sqrt(limit)) + 12, INK.truth, 'right');
      label(ctx, '−2√p', plot.x(limit) - 6, plot.y(-2 * Math.sqrt(limit)) - 12, INK.truth, 'right');

      const r = records.length > 1200 ? 1.5 : 2;
      ctx.globalAlpha = 0.8;
      for (const rec of otherRecords) if (!rec.bad) disc(ctx, plot.x(rec.p), plot.y(rec.ap), r, SUM_COLOUR);
      for (const rec of records) if (!rec.bad) disc(ctx, plot.x(rec.p), plot.y(rec.ap), r, INK.galois);
      ctx.globalAlpha = 1;
      for (const rec of records) {
        if (!rec.bad) continue;
        const px = plot.x(rec.p);
        const py = plot.y(rec.ap);
        disc(ctx, px, py, 4.5, INK.bad);
        label(ctx, `p = ${rec.p}`, px + 7, py - 9, INK.bad);
      }
      if (picked !== null && picked < records.length) {
        const rec = records[picked];
        const px = plot.x(rec.p);
        const py = plot.y(rec.ap);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([2, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, plot.y(2 * Math.sqrt(rec.p)));
        ctx.lineTo(px, plot.y(-2 * Math.sqrt(rec.p)));
        ctx.stroke();
        ctx.setLineDash([]);
        const right = px > plot.left + plot.width * 0.7;
        label(ctx, `a_${rec.p} = ${formatSigned(rec.ap)}`, px + (right ? -10 : 10), py - 12, INK.accent, right ? 'right' : 'left');
      }
    },
    [records, otherRecords, limit, yMax, picked],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.pointerType === 'touch' && e.buttons === 0) return;
    const [px] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, [0, limit], [-yMax, yMax], margin);
    const target = plot.xInv(px);
    if (records.length === 0) return;
    let i = Math.min(records.length - 1, primesBelow(target));
    if (i > 0 && Math.abs(PRIMES[i - 1] - target) < Math.abs(PRIMES[i] - target)) i--;
    setPicked(i);
  };

  // --- every curve modulo one prime -----------------------------------------
  const cp = CENSUS_PRIMES[censusIndex];
  const census = useMemo(() => createCurveCensus(cp), [cp]);
  const censusRunning = census.aDone < cp;
  useChunkedLoop(
    () => {
      const more = census.step(Math.max(1, Math.ceil(cp / 50)));
      setVersion((v) => v + 1);
      return more;
    },
    censusRunning,
    { onDone: () => setVersion((v) => v + 1) },
  );
  const bound = hasseBound(cp);
  const missing = censusRunning ? [] : missingCounts(census);
  const attained = census.counts.length - missingCounts(census).length;
  const curveGoodAtCp = mod(discriminant(entry.curve), cp) !== 0;
  const curveCount = countPoints(entry.curve, cp);

  const censusRef = useCanvas(
    (ctx, width, height) => {
      const edge = 2 * Math.sqrt(cp);
      const xLo = cp + 1 - edge - 1.2;
      const xHi = cp + 1 + edge + 1.2;
      let top = 1;
      for (const c of census.counts) top = Math.max(top, c);
      const plot = makePlot(width, height, [xLo, xHi], [0, top * 1.12], { left: 44, right: 12, top: 14, bottom: 38 });
      const span = census.hi - census.lo;
      const every = Math.max(1, Math.ceil(span / (width < 500 ? 6 : 12)));
      const xTicks: number[] = [];
      for (let n = cp + 1; n <= census.hi; n += every) xTicks.push(n);
      for (let n = cp + 1 - every; n >= census.lo; n -= every) xTicks.unshift(n);
      drawAxes(ctx, plot, xTicks, niceTicks(top, 3), {
        xLabel: `number of points N on a curve modulo ${cp}`,
        yLabel: 'curves',
        fmtY: (v) => formatCount(v),
      });
      const barW = Math.max(1.5, (plot.x(1) - plot.x(0)) * 0.78);
      const base = plot.y(0);
      for (let i = 0; i < census.counts.length; i++) {
        const n = census.lo + i;
        const c = census.counts[i];
        const px = plot.x(n);
        if (c > 0) {
          ctx.fillStyle = curveGoodAtCp && n === curveCount ? INK.accent : INK.galois;
          ctx.fillRect(px - barW / 2, plot.y(c), barW, base - plot.y(c));
        } else if (!censusRunning) {
          disc(ctx, px, base - 5, 4, INK.bad);
        }
      }
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      for (const x of [cp + 1 - edge, cp + 1 + edge]) {
        ctx.beginPath();
        ctx.moveTo(plot.x(x), plot.top);
        ctx.lineTo(plot.x(x), base);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      label(ctx, 'p + 1 − 2√p', plot.x(cp + 1 - edge) + 5, plot.top + 9, INK.truth);
      label(ctx, 'p + 1 + 2√p', plot.x(cp + 1 + edge) - 5, plot.top + 9, INK.truth, 'right');
    },
    [census, cp, version, censusRunning, curveGoodAtCp, curveCount],
  );

  const pickedRecord = picked !== null && picked < records.length ? records[picked] : null;
  const percent = (k: number, n: number) => (n ? `${((100 * k) / n).toFixed(1)}%` : '—');
  const badList = records.filter((r) => r.bad).map((r) => r.p);

  return (
    <DemoFrame>
      <canvas
        ref={scatterRef}
        className="block w-full cursor-crosshair touch-pan-y touch-pinch-zoom"
        style={{ height: SCATTER_HEIGHT, background: INK.background }}
        aria-label={`The number a sub p for the curve ${curveLabel} at each prime up to ${limit}, plotted between the curves plus and minus two root p. ${records.length} primes plotted; none lies outside.`}
        onPointerDown={pick}
        onPointerMove={pick}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Curve (amber)</span>
          <OptionGroup
            aria-label="Curve"
            options={CURVE_OPTIONS}
            value={curveLabel}
            onValueChange={(v) => {
              setCurveLabel(v);
              setPicked(null);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Compare with (pink)</span>
          <OptionGroup aria-label="Curve to compare with" options={COMPARE_OPTIONS} value={compareLabel} onValueChange={setCompareLabel} />
        </div>
        <LabeledSlider
          label="Primes up to"
          value={limit}
          displayValue={formatCount(limit)}
          min={500}
          max={MAX_LIMIT}
          step={500}
          onValueChange={(v) => {
            setLimit(v);
            setPicked(null);
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            primary
            onClick={() => {
              for (const name of active) tracesRef.current.delete(name);
              setPicked(null);
              setVersion((v) => v + 1);
            }}
          >
            Count again from p = 2
          </ActionButton>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {scanning
              ? `Counting points: ${formatCount(records.length)} of ${formatCount(count)} primes done…`
              : `All ${formatCount(count)} primes up to ${formatCount(limit)} counted.`}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={summary.good ? summary.maxRatio.toFixed(4) : '—'}
            label={summary.good ? `largest |a_p| / 2√p so far, at p = ${formatCount(summary.maxAt)}` : 'largest |a_p| / 2√p'}
            tone="amber"
          />
          <DemoStat
            value={String(summary.violations)}
            label={`of ${formatCount(summary.good)} good primes outside the parabola`}
            tone="emerald"
            alarming={summary.violations > 0}
          />
          <DemoStat
            value={`${formatCount(summary.supersingular)} (${percent(summary.supersingular, summary.good)})`}
            label={`primes with a_p = 0 for ${curveLabel}`}
            tone="amber"
          />
          {other ? (
            <DemoStat
              value={`${formatCount(otherSummary.supersingular)} (${percent(otherSummary.supersingular, otherSummary.good)})`}
              label={`primes with a_p = 0 for ${compareLabel}; its largest ratio is ${otherSummary.maxRatio.toFixed(4)}`}
              tone="rose"
            />
          ) : (
            <DemoStat value={badList.length ? badList.join(', ') : '—'} label="bad primes (rose)" tone="rose" />
          )}
        </div>

        <DemoCallout tone={summary.violations > 0 ? 'rose' : undefined}>
          {pickedRecord ? (
            <>
              At p = {formatCount(pickedRecord.p)} the curve has {formatCount(pickedRecord.p + 1 - pickedRecord.ap)}{' '}
              points, so a<sub>p</sub> = {formatSigned(pickedRecord.ap)}. The bound 2√p is{' '}
              {(2 * Math.sqrt(pickedRecord.p)).toFixed(2)}, and |a<sub>p</sub>| is{' '}
              {(100 * hasseRatio(pickedRecord.ap, pickedRecord.p)).toFixed(1)}% of it
              {pickedRecord.bad ? '. This is a bad prime, where the reduced curve is singular.' : '.'}{' '}
            </>
          ) : (
            <>Move over the plot, or tap it, to read off one prime. </>
          )}
          {entry.cm
            ? `${curveLabel} has complex multiplication: a_p = 0 at every good prime with ${entry.cm === -3 ? 'p ≡ 2 mod 3' : 'p ≡ 3 mod 4'}, which is half of all primes, so half the dots sit on the axis.`
            : `${curveLabel} has no complex multiplication: a_p = 0 only now and then, and the dots fill the region between the two dashed curves without ever crossing them.`}
        </DemoCallout>
      </DemoControls>

      <canvas
        ref={censusRef}
        className="block w-full border-t"
        style={{ height: CENSUS_HEIGHT, background: INK.background }}
        aria-label={`How many of the curves y squared equals x cubed plus a x plus b modulo ${cp} have each number of points, from ${census.lo} to ${census.hi}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => setCensusIndex((i) => Math.max(0, i - 1))} disabled={censusIndex === 0}>
            Previous prime
          </ActionButton>
          <ActionButton
            primary
            onClick={() => setCensusIndex((i) => Math.min(CENSUS_PRIMES.length - 1, i + 1))}
            disabled={censusIndex === CENSUS_PRIMES.length - 1}
          >
            Next prime
          </ActionButton>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {censusRunning
              ? `Counting points on every curve modulo ${cp}: ${formatCount(census.curves)} done…`
              : `Every curve modulo ${cp} counted.`}
          </span>
        </div>
        <LabeledSlider
          label="Every curve modulo the prime"
          value={censusIndex}
          displayValue={`p = ${cp}`}
          min={0}
          max={CENSUS_PRIMES.length - 1}
          onValueChange={(v) => setCensusIndex(Math.round(v))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatCount(census.curves)} label={`curves y² = x³ + ax + b modulo ${cp} counted (p² − p in all)`} tone="amber" />
          <DemoStat value={`${census.lo} … ${census.hi}`} label={`whole numbers within 2√p ≈ ${(2 * Math.sqrt(cp)).toFixed(2)} of p + 1`} />
          <DemoStat
            value={`${attained} of ${2 * bound + 1}`}
            label="of those numbers occur as a point count"
            tone="emerald"
            alarming={missing.length > 0}
          />
          <DemoStat value={String(census.outside)} label="curves outside the interval" tone="emerald" alarming={census.outside > 0} />
        </div>
        <DemoNote>
          Amber dots are point counts, the arithmetic side: one dot per prime at height a<sub>p</sub> = p + 1 − N<sub>p</sub>. The dashed
          white curves are Hasse’s bound ±2√p, and rose marks a bad prime. The lower chart fixes one prime and counts
          the points on every curve y² = x³ + ax + b modulo p (all p² pairs a, b, leaving out the p singular ones): a
          bar at N is the number of curves with exactly N points
          {curveGoodAtCp ? `; the violet bar is where ${curveLabel} itself lands, with ${curveCount} points` : ''}. For
          every prime on offer here, each whole number between the dashed lines is hit by some curve and none falls
          outside. That every number in the interval occurs is a theorem of Deuring for prime fields.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
