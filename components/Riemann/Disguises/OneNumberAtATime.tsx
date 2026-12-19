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
} from '@/components/shared/DemoControls';
import {
  LI_LAMBDA_1,
  RAMANUJAN_GAP,
  ROBIN_THRESHOLD,
  colossallyAbundant,
  divisorsOf,
  factorise,
  harmonic,
  lagariasBound,
  liCoefficient,
  makeDivisorScan,
  robinBound,
  sigmaOf,
  stepDivisorScan,
  type ColossallyAbundant,
  type DivisorScan,
} from '@/lib/rh/equivalents';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped, hairline, useZeros } from '../Explicit/shared';

/**
 * Robin's and Lagarias's inequalities, tested one number at a time, then by a
 * scan to ten million, then at the colossally abundant numbers that no scan
 * could reach; and the Li coefficients from zeros found here.
 */

const SCAN_LIMIT = 10_000_000;
const SCAN_SLICE = 100_000;
const N_MAX = 1e12;
const CA_MAX = 400;
const LI_ZEROS = 2000;
const LI_TERMS = 40;
const DIVISORS_SHOWN = 48;
const PLOT_MARGIN = { left: 52, right: 14, top: 22, bottom: 36 };
const RATIO_RANGE: [number, number] = [0.95, 1.08];
const X_MIN = Math.log(Math.log(100));
/** A second bound, drawn in violet so that it can be told from Robin's. */
const LAGARIAS = '#a78bfa';

const PRESETS = [
  { value: 12, label: '12' },
  { value: 120, label: '120' },
  { value: 5040, label: '5,040' },
  { value: 5041, label: '5,041' },
  { value: 10_080, label: '10,080' },
  { value: 720_720, label: '720,720' },
  { value: 21_621_600, label: '21,621,600' },
];

/** A factorisation as text for MathText: "2^4 · 3^2 · 5 · 7", with runs of equal exponents gathered up. */
function factorisationText(primes: number[], exponents: number[]): string {
  const parts: string[] = [];
  let i = 0;
  while (i < primes.length) {
    let j = i;
    while (j + 1 < primes.length && exponents[j + 1] === exponents[i]) j++;
    const power = exponents[i] > 1 ? `^${exponents[i]}` : '';
    if (j - i >= 3) parts.push(`(${primes[i]} · ${primes[i + 1]} ⋯ ${primes[j]})${power}`);
    else for (let k = i; k <= j; k++) parts.push(`${primes[k]}${power}`);
    i = j + 1;
  }
  return parts.join(' · ');
}

/** A bound to two decimals, with thousands separators and a true minus sign. */
function bound(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const size = Math.abs(x);
  if (size >= 1e15) return sig(x, 6);
  return (x < 0 ? '−' : '') + size.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function percent(x: number): string {
  return `${fixed(100 * x, Math.abs(x) < 0.1 ? 2 : 1)}%`;
}

function Bar({ name, value, top, colour }: { name: React.ReactNode; value: number; top: number; colour: string }) {
  const width = Number.isFinite(value) && value > 0 ? Math.min(100, (100 * value) / top) : 0;
  return (
    <div className="grid grid-cols-[minmax(0,11rem)_1fr_4.5rem] items-center gap-2 text-xs">
      <span className="text-muted-foreground">{name}</span>
      <span className="h-3 overflow-hidden rounded-full bg-muted">
        <span className="block h-full rounded-full" style={{ width: `${width}%`, background: colour }} />
      </span>
      <span className="text-right font-mono tabular-nums">{Number.isFinite(value) ? fixed(value, 4) : 'undefined'}</span>
    </div>
  );
}

export function OneNumberAtATime() {
  const [n, setN] = useState(5040);
  const [text, setText] = useState('5040');
  const [caCount, setCaCount] = useState(60);
  const [picked, setPicked] = useState<number | null>(null);
  const [zerosUsed, setZerosUsed] = useState(LI_ZEROS);
  const [mounted, setMounted] = useState(false);
  const [, setTick] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const choose = (value: number) => {
    const clamped = Math.max(1, Math.min(N_MAX, Math.floor(value)));
    setN(clamped);
    setText(String(clamped));
  };

  // --- One number --------------------------------------------------------------------------

  const one = useMemo(() => {
    const factors = factorise(n);
    const sigma = sigmaOf(n);
    const divisors = divisorsOf(n);
    const h = harmonic(n);
    return { factors, sigma, divisors, h, lagarias: lagariasBound(h), robin: n >= 2 ? robinBound(n) : NaN };
  }, [n]);
  const abundancy = one.sigma / n;
  const robinPerN = one.robin / n;
  const lagariasPerN = one.lagarias / n;
  const barTop = Math.max(abundancy, robinPerN > 0 ? robinPerN : 0, lagariasPerN) * 1.02;
  const robinFails = n >= 2 && one.sigma >= one.robin;
  const lagariasFails = one.sigma > one.lagarias;

  const robinVerdict =
    n === 1
      ? 'Robin’s bound is not defined at n = 1, because ln ln 1 does not exist.'
      : !robinFails
        ? `Robin’s inequality holds at n = ${grouped(n)}: σ(n) is ${percent(1 - one.sigma / one.robin)} below the bound.`
        : n <= ROBIN_THRESHOLD
          ? `Robin’s inequality fails at n = ${grouped(n)}${n === 2 ? ' (the bound is negative here, since ln ln 2 < 0)' : `: σ(n) is ${percent(one.sigma / one.robin - 1)} above the bound`}. That is allowed: the criterion only speaks about n > 5,040, and this is one of the 27 exceptions below.`
          : `Robin’s inequality fails at n = ${grouped(n)}, beyond 5,040. This can only be a rounding error: since November 2026 the inequality is a theorem for every n > 5,040.`;
  const lagariasVerdict =
    n === 1
      ? 'Lagarias’s inequality holds with equality: σ(1) = 1 and the bound is exactly 1.'
      : lagariasFails
        ? 'Lagarias’s inequality fails here. This can only be a rounding error: since November 2026 the inequality is a theorem.'
        : `Lagarias’s inequality holds, with ${percent(1 - one.sigma / one.lagarias)} to spare.`;

  // --- The scan ----------------------------------------------------------------------------

  const scanRef = useRef<DivisorScan | null>(null);
  useEffect(() => {
    scanRef.current = makeDivisorScan(SCAN_LIMIT);
    setMounted(true);
    return () => {
      scanRef.current = null;
    };
  }, []);
  const scan = scanRef.current;
  const scanned = scan?.done ?? 0;

  useChunkedLoop(
    (budgetMs) => {
      const s = scanRef.current;
      if (!s) return false;
      const start = performance.now();
      while (s.done < SCAN_LIMIT && performance.now() - start < budgetMs) stepDivisorScan(s, s.done + SCAN_SLICE);
      const spent = performance.now() - start;
      setElapsed((e) => e + spent);
      setTick((t) => t + 1);
      return s.done < SCAN_LIMIT;
    },
    mounted && scanned < SCAN_LIMIT,
    { budgetMs: 8 },
  );

  // --- Colossally abundant numbers -----------------------------------------------------

  const all = useMemo(() => colossallyAbundant(CA_MAX), []);
  const list = useMemo(() => all.slice(0, caCount), [all, caCount]);
  const last = list[list.length - 1];
  const xMax = Math.max(3, Math.log(last.logN)) + 0.12;
  const pickedIndex = picked === null ? list.length - 1 : Math.min(picked, list.length - 1);
  const chosen: ColossallyAbundant = list[pickedIndex];
  // Beyond 5040 the closest approach among those generated.
  const closestCa = useMemo(() => {
    let index = -1;
    for (let i = 0; i < list.length; i++) {
      if (list[i].logN > Math.log(ROBIN_THRESHOLD) + 1e-9 && (index < 0 || list[i].ratio > list[index].ratio)) index = i;
    }
    return { best: index < 0 ? null : list[index], index };
  }, [list]);

  const exceptionPoints = useMemo(
    () => (scan ? scan.robinExceptions.filter((m) => m > 2).map((m) => ({ n: m, ratio: sigmaOf(m) / robinBound(m) })) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scan, scan?.robinExceptions.length],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [X_MIN, xMax], RATIO_RANGE, PLOT_MARGIN);
      drawAxes(ctx, plot, niceTicks(X_MIN, xMax, width < 480 ? 4 : 7), [0.96, 0.98, 1, 1.02, 1.04, 1.06, 1.08], {
        xLabel: 'ln ln n',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, 2),
      });
      // What a scan can reach, and where the criterion starts.
      ctx.fillStyle = INK.primeSoft;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(plot.left, plot.top, plot.x(Math.log(Math.log(Math.max(scanned, 100)))) - plot.left, plot.height);
      ctx.globalAlpha = 1;
      hairline(ctx, plot, Math.log(Math.log(ROBIN_THRESHOLD)), INK.dim);
      label(ctx, '5,040', plot.x(Math.log(Math.log(ROBIN_THRESHOLD))) + 4, plot.top + plot.height - 10, INK.dim);
      drawCurve(ctx, plot, [[X_MIN, 1], [xMax, 1]], INK.error, 1.6);
      label(ctx, 'Robin’s bound', plot.left + plot.width - 6, plot.y(1) - 10, INK.error, 'right');

      // The rate Ramanujan derived from the hypothesis (a theorem since November 2026).
      const rate: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const x = 2.3 + ((xMax - 2.3) * i) / 160;
        rate.push([x, 1 - RAMANUJAN_GAP / (Math.exp(x / 2) * x)]);
      }
      drawCurve(ctx, plot, rate, INK.open, 1.3, [5, 4]);

      // Colossally abundant numbers, straight from their exponents.
      const points: [number, number][] = list.filter((c) => c.logN > 1).map((c) => [Math.log(c.logN), c.ratio]);
      drawCurve(ctx, plot, points, INK.computedSoft, 1.2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      for (const [x, y] of points) disc(ctx, plot.x(x), plot.y(y), list.length > 150 ? 1.6 : 2.4, INK.computed);

      // What the scan found: record-holders of σ(n)/n, and the exceptions.
      if (scan) {
        for (const record of scan.records) {
          if (record.n < 100 || record.ratio >= 1) continue;
          disc(ctx, plot.x(Math.log(Math.log(record.n))), plot.y(record.ratio), 2.6, INK.prime);
        }
      }
      for (const e of exceptionPoints) {
        if (e.n < 100) continue;
        disc(ctx, plot.x(Math.log(Math.log(e.n))), plot.y(Math.min(e.ratio, RATIO_RANGE[1] - 0.002)), 3, INK.error);
      }
      ctx.restore();

      if (chosen.logN > 1) {
        const px = plot.x(Math.log(chosen.logN));
        const py = plot.y(chosen.ratio);
        if (py >= plot.top && py <= plot.top + plot.height) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      if (n > 100) hairline(ctx, plot, Math.log(Math.log(n)), INK.accent);
      label(ctx, 'σ(n) / (e^γ n ln ln n)', plot.left + 2, 10, INK.dim);
    },
    [list, xMax, scanned, exceptionPoints, pickedIndex, n, mounted],
  );

  const pickNearest = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.pointerType !== 'mouse' && e.buttons === 0) return;
    const canvas = e.currentTarget;
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, [X_MIN, xMax], RATIO_RANGE, PLOT_MARGIN);
    const x = plot.xInv(pointerPos(e)[0]);
    let best = 0;
    for (let i = 1; i < list.length; i++) {
      if (Math.abs(Math.log(list[i].logN) - x) < Math.abs(Math.log(list[best].logN) - x)) best = i;
    }
    setPicked(best);
  };

  // --- Li's criterion --------------------------------------------------------------------

  const { zeros, found, ready } = useZeros(LI_ZEROS);
  const used = Math.min(zerosUsed, found);
  const li = useMemo(() => {
    const out = [];
    for (let k = 1; k <= LI_TERMS; k++) out.push(liCoefficient(k, zeros, used));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [used]);

  const liRef = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(1, ...li.map((c) => (Number.isFinite(c.value) ? c.value : 0))) * 1.08;
      const plot = makePlot(width, height, [0, LI_TERMS + 1], [0, top], PLOT_MARGIN);
      drawAxes(ctx, plot, [1, 10, 20, 30, 40], niceTicks(0, top, 4), { xLabel: 'n', fmtY: (v) => String(v) });
      const half = Math.max(1.5, (plot.width / (LI_TERMS + 1)) * 0.32);
      for (const c of li) {
        if (!Number.isFinite(c.value)) continue;
        const px = plot.x(c.n);
        ctx.fillStyle = INK.computed;
        ctx.fillRect(px - half, plot.y(c.partial), 2 * half, plot.y(0) - plot.y(c.partial));
        ctx.fillStyle = INK.open;
        ctx.fillRect(px - half, plot.y(c.value), 2 * half, plot.y(c.partial) - plot.y(c.value));
      }
      label(ctx, `λ_n from ${grouped(used)} zeros, with the estimated tail on top`, plot.left + 2, 10, INK.dim);
    },
    [li, used],
  );

  const first = li[0];
  const digits = Math.floor(chosen.logN / Math.LN10) + 1;

  return (
    <DemoFrame>
      <DemoControls className="border-t-0">
        <div className="flex flex-wrap items-end gap-2">
          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">A whole number n (up to 10<sup>12</sup>)</span>
            <input
              type="text"
              inputMode="numeric"
              value={text}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/[^0-9]/g, '').slice(0, 13);
                setText(digitsOnly);
                const value = Number(digitsOnly);
                if (digitsOnly !== '' && value >= 1 && value <= N_MAX) setN(value);
              }}
              onBlur={() => setText(String(n))}
              className="h-9 w-44 rounded-md border bg-background px-3 font-mono text-sm tabular-nums"
              aria-label="A whole number n"
            />
          </label>
          <ActionButton onClick={() => choose(n - 1)} disabled={n <= 1}>
            n − 1
          </ActionButton>
          <ActionButton onClick={() => choose(n + 1)} disabled={n >= N_MAX}>
            n + 1
          </ActionButton>
          <OptionGroup options={PRESETS} value={n} onValueChange={choose} aria-label="Numbers worth trying" />
        </div>
        <LabeledSlider
          label="Slide n through the small numbers"
          value={Math.min(n, 10_080)}
          displayValue={`n = ${grouped(n)}`}
          min={1}
          max={10_080}
          step={1}
          onValueChange={choose}
        />

        <div className="rounded-lg border p-3">
          <div className="mb-2 text-sm">
            <span className="font-mono">
              {grouped(n)}
              {one.factors.length > 0 && !(one.factors.length === 1 && one.factors[0][1] === 1) && (
                <>
                  {' = '}
                  {one.factors.map(([p, e], i) => (
                    <React.Fragment key={p}>
                      {i > 0 && ' · '}
                      {p}
                      {e > 1 && <sup>{e}</sup>}
                    </React.Fragment>
                  ))}
                </>
              )}
            </span>
            <span className="text-muted-foreground">
              {' '}
              has {grouped(one.divisors.length)} {one.divisors.length === 1 ? 'divisor' : 'divisors'}
              {one.factors.length === 1 && one.factors[0][1] === 1 ? ' (it is prime)' : ''}, and they add up to σ(n) ={' '}
            </span>
            <span className="font-mono font-semibold">{grouped(one.sigma)}</span>
          </div>
          <div className="mb-3 flex max-h-24 flex-wrap gap-1 overflow-y-auto font-mono text-[11px]">
            {one.divisors.slice(0, DIVISORS_SHOWN).map((d) => (
              <span key={d} className="rounded border px-1.5 py-0.5 tabular-nums" style={{ borderColor: INK.primeSoft }}>
                {grouped(d)}
              </span>
            ))}
            {one.divisors.length > DIVISORS_SHOWN && (
              <span className="px-1.5 py-0.5 text-muted-foreground">
                … and {grouped(one.divisors.length - DIVISORS_SHOWN)} more, up to {grouped(n)}
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            <Bar name="σ(n)/n" value={abundancy} top={barTop} colour={INK.prime} />
            <Bar name={<>Robin: e<sup>γ</sup> ln ln n</>} value={robinPerN} top={barTop} colour={INK.error} />
            <Bar
              name={
                <>
                  Lagarias: (H<sub>n</sub> + e<sup>H</sup> ln H<sub>n</sub>)/n
                </>
              }
              value={lagariasPerN}
              top={barTop}
              colour={LAGARIAS}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(one.sigma)} label={`σ(${grouped(n)}), the sum of the divisors`} tone="amber" />
          <DemoStat
            value={n >= 2 ? bound(one.robin) : '—'}
            label="Robin’s bound e^γ n ln ln n"
            tone="rose"
            alarming={robinFails && n > ROBIN_THRESHOLD}
          />
          <DemoStat value={bound(one.lagarias)} label={`Lagarias’s bound, with H_n = ${fixed(one.h, 4)}`} tone="violet" alarming={lagariasFails} />
          <DemoStat value={n >= 3 ? fixed(one.sigma / one.robin, 5) : '—'} label="σ(n) ÷ Robin’s bound (below 1 means the inequality holds)" tone="rose" />
        </div>

        <DemoCallout tone={robinFails && n > ROBIN_THRESHOLD ? 'rose' : undefined}>
          {robinVerdict} {lagariasVerdict}
        </DemoCallout>
      </DemoControls>

      <div style={{ background: INK.background }} className="border-t">
        <canvas
          ref={plotRef}
          className="h-[300px] w-full cursor-crosshair touch-pan-y touch-pinch-zoom sm:h-[340px]"
          role="img"
          aria-label={`The ratio of σ(n) to Robin’s bound against ln ln n, for the record-holders found by a scan up to ${grouped(scanned)} and for the first ${caCount} colossally abundant numbers`}
          onPointerDown={pickNearest}
          onPointerMove={pickNearest}
        />
      </div>

      <DemoControls>
        {scanned < SCAN_LIMIT && (
          <Progress fraction={scanned / SCAN_LIMIT} name="Divisor scan progress">
            testing every n: {grouped(scanned)} of {grouped(SCAN_LIMIT)}
          </Progress>
        )}

        <LabeledSlider
          label={`How many colossally abundant numbers to write down (cap ${CA_MAX})`}
          value={caCount}
          displayValue={`${caCount}; the last has ${grouped(Math.floor(last.logN / Math.LN10) + 1)} digits`}
          min={10}
          max={CA_MAX}
          step={1}
          onValueChange={(v) => {
            setCaCount(v);
            setPicked(null);
          }}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={scan ? String(scan.robinExceptions.length) : '—'}
            label={`exceptions to Robin’s inequality for 2 ≤ n ≤ ${grouped(scanned)}; the last is ${scan && scan.robinExceptions.length > 0 ? grouped(scan.robinExceptions[scan.robinExceptions.length - 1]) : '—'}`}
            tone="rose"
          />
          <DemoStat
            value={scan?.closest ? fixed(scan.closest.ratio, 5) : '—'}
            label={`closest approach in the scan beyond 5,040${scan?.closest ? `, at n = ${grouped(scan.closest.n)}` : ''}`}
            tone="amber"
          />
          <DemoStat
            value={closestCa.best ? fixed(closestCa.best.ratio, 5) : '—'}
            label={`closest approach among the ${caCount} colossally abundant numbers beyond 5,040: number ${closestCa.index + 1}`}
            tone="emerald"
          />
          <DemoStat
            value={scan ? String(scan.lagariasExceptions.length) : '—'}
            label={`exceptions to Lagarias’s inequality for n ≤ ${grouped(scanned)}${scan && scan.lagariasMarginAt > 0 ? `; narrowest margin ${percent(scan.lagariasMargin)}, at n = ${scan.lagariasMarginAt}` : ''}`}
            tone="violet"
            alarming={!!scan && scan.lagariasExceptions.length > 0}
          />
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            Every n ≥ 2 at which Robin’s inequality fails, found by the scan in {fixed(elapsed / 1000, 2)} s (tap one to
            inspect it)
          </div>
          <div className="flex flex-wrap gap-1">
            {(scan?.robinExceptions ?? []).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => choose(m)}
                className="rounded border px-1.5 py-0.5 font-mono text-[11px] tabular-nums hover:bg-muted"
                style={{ borderColor: INK.errorSoft }}
              >
                {grouped(m)}
              </button>
            ))}
          </div>
        </div>

        <DemoCallout tone="emerald">
          {`Colossally abundant number ${pickedIndex + 1} of ${caCount}: n = ${factorisationText(chosen.primes, chosen.exponents)}${Number.isFinite(chosen.value) ? ` = ${grouped(chosen.value)}` : `, a number of ${grouped(digits)} digits`}. Here σ(n)/n = ${fixed(chosen.abundancy, 5)} and the ratio to Robin’s bound is ${fixed(chosen.ratio, 5)}${chosen.logN <= Math.log(ROBIN_THRESHOLD) + 1e-9 ? (chosen.ratio > 1 ? ', an exception' : '') : `, so the inequality holds with ${percent(1 - chosen.ratio)} to spare`}. Point at the chart to choose another.`}
        </DemoCallout>

        <Legend>
          <Key colour={INK.error}>Robin’s bound, and the exceptions at or below 5,040</Key>
          <Key colour={INK.prime}>record-holders for σ(n)/n found by the scan (the shaded range)</Key>
          <Key colour={INK.computed}>colossally abundant numbers, built from their exponents</Key>
          <Key colour={INK.open} dashed>
            1 − 0.83/(√(ln n) · ln ln n): Ramanujan’s rate, derived from the hypothesis and now proved
          </Key>
        </Legend>
        <DemoNote>
          Robin (1984): the Riemann hypothesis is equivalent to σ(n) &lt; e<sup>γ</sup> n ln ln n for every n &gt;
          5,040. Lagarias (2002): and to σ(n) ≤ H<sub>n</sub> + e<sup>H</sup> ln H<sub>n</sub> for every n ≥ 1,
          where H<sub>n</sub> = 1 + ½ + … + 1/n and the exponent H is H<sub>n</sub>. The scan tests every n up to{' '}
          {grouped(SCAN_LIMIT)} with a sieve for σ. The exceptions smaller than 100 are off the chart, and those more than 8% above the bound are pinned to its top edge. Beyond
          the scan, a colossally abundant number is the n that makes σ(n)/n<sup>1 + ε</sup> largest for some ε &gt; 0; its
          exponents can be written down prime by prime, and its size is carried as ln n. The ratio dips after 5,040 and
          then climbs towards 1 without reaching it. All of this is double-precision arithmetic, not a proof: a rigorous
          check needs guaranteed error bounds, and others have carried such checks far beyond this range. One violation beyond
          5,040 would have disproved the hypothesis, and Robin showed that a false hypothesis would have produced
          violations. The hypothesis was proved in November 2026, so both inequalities are theorems and there is no
          violation to find.
        </DemoNote>

        <div className="border-t pt-4">
          <div className="mb-2 text-sm font-medium">One more disguise: Li’s criterion</div>
          <div style={{ background: INK.background }} className="rounded-lg">
            <canvas
              ref={liRef}
              className="h-[210px] w-full"
              role="img"
              aria-label={`The first ${LI_TERMS} Li coefficients computed from ${used} zeros: all positive and increasing`}
            />
          </div>
          <div className="mt-3 space-y-3">
            {!ready && (
              <Progress fraction={found / LI_ZEROS} name="Zeros found so far">
                finding zeros: {grouped(Math.min(found, LI_ZEROS))} of {grouped(LI_ZEROS)}
              </Progress>
            )}
            <LabeledSlider
              label={`Zeros used (cap ${grouped(LI_ZEROS)})`}
              value={Math.min(zerosUsed, LI_ZEROS)}
              displayValue={`${grouped(used)} pairs, up to height ${used > 0 ? fixed(zeros[used - 1], 1) : '—'}`}
              min={10}
              max={LI_ZEROS}
              step={10}
              onValueChange={setZerosUsed}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={first && used > 0 ? fixed(first.partial, 7) : '—'} label={`λ_1 from the ${grouped(used)} zeros alone`} tone="emerald" />
              <DemoStat value={first && used > 0 ? fixed(first.tail, 7) : '—'} label="estimate of what all the higher zeros add" />
              <DemoStat
                value={first && used > 0 ? fixed(first.value, 7) : '—'}
                label={`their sum; the leftover error is about ${first && used > 0 ? sig(first.uncertainty, 1) : '—'}`}
                tone="emerald"
              />
              <DemoStat value={fixed(LI_LAMBDA_1, 7)} label="λ_1 exactly: 1 + γ/2 − ½ ln 4π" tone="amber" />
            </div>
            <DemoNote>
              Xian-Jin Li (1997): the Riemann hypothesis is equivalent to every λ<sub>n</sub> = ∑<sub>ρ</sub> [1 − (1
              − 1/ρ)<sup>n</sup>] being non-negative, so since November 2026 every λ<sub>n</sub> is known to be. The lime bars add up the zeros this browser found, each with its
              mirror image; the slate caps estimate the rest from the average density of zeros, which for small n adds
              about n² (ln(T/2π) + 1)/(2πT) when the zeros stop at height T. Be clear about what this shows. Every zero
              used here sits on the critical line, and a zero on the line contributes 4 sin² of an angle, which cannot
              be negative. So these bars were always going to be positive: only a zero off the line could have pushed
              some λ<sub>n</sub> below zero, and nothing in the first forty would have revealed it. A truncated sum
              proves nothing about the sign; the proof of the hypothesis does.
            </DemoNote>
          </div>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
