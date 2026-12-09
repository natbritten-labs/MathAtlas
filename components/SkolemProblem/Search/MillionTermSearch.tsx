'use client';

import { ModuleLink } from '@/components/shared/ModuleLink';
import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO } from '@/lib/skolem/bigint';
import { ModularZeroSearch, SEARCH_PRIMES, charPoly, isZeroSequence, makeRecurrence, nthTerm, type Recurrence } from '@/lib/skolem/recurrence';
import { polyRoots } from '@/lib/skolem/roots';
import { INK, disc, drawAxes, label, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { grouped, num, tenTo } from '../shared/format';

/**
 * Search far past the reach of exact arithmetic. The terms are tracked modulo four primes near 2²⁶:
 * a term that is nonzero modulo any one of them is certainly nonzero, so the search proves that there
 * is no zero up to where it has reached. A term that vanishes modulo all four is a candidate zero,
 * checked exactly when it is small enough.
 */

const PRESETS = ['berstel', 'tribonacci', 'order-five-wall', 'bavencoffe-5', 'lucas', 'fibonacci'];
/** Candidates up to here are confirmed with exact BigInt arithmetic. */
const EXACT_LIMIT = 20000;
const STEPS_PER_SLICE = 20000;
/** Stop after this many zeros: a sequence with a zero at every n (or along a progression) would otherwise fill memory and the chart. */
const MAX_ZEROS = 200;

interface Found {
  n: number;
  exact: boolean | null;
}

function confirm(rec: Recurrence, n: number): boolean | null {
  return n <= EXACT_LIMIT ? nthTerm(rec, n) === ZERO : null;
}

export function MillionTermSearch() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('berstel'));
  const [logTarget, setLogTarget] = useState(6);
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const growth = useMemo(() => {
    const roots = polyRoots(charPoly(rec.coeffs));
    return roots.length ? Math.log10(Math.max(1, roots[0].modulus)) : 0;
  }, [rec]);
  const search = useRef(new ModularZeroSearch(rec));
  const found = useRef<Found[]>([]);
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const target = Math.round(10 ** logTarget);

  const reset = (next: RecurrenceSpec) => {
    setSpec(next);
    search.current = new ModularZeroSearch(makeRecurrence(next.coeffs, next.init));
    found.current = [];
    setRunning(false);
    setTick((t) => t + 1);
  };

  useChunkedLoop(
    (budget) => {
      const s = search.current;
      const t0 = performance.now();
      while (s.checked < target && performance.now() - t0 < budget) {
        const before = s.candidates.length;
        // Small steps while zeros are turning up, so confirming them stays inside the budget.
        s.advance(Math.min(found.current.length ? 500 : STEPS_PER_SLICE, target - s.checked));
        for (const n of s.candidates.slice(before)) {
          if (found.current.length >= MAX_ZEROS) break;
          found.current.push({ n, exact: confirm(rec, n) });
        }
        if (found.current.length >= MAX_ZEROS) break;
      }
      setTick((t) => (t + 1) % 1_000_000);
      const more = s.checked < target && found.current.length < MAX_ZEROS;
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const s = search.current;
  const zeros = found.current;
  const allZero = isZeroSequence(rec);

  const ref = useCanvas(
    (ctx, width, height) => {
      const xMax = Math.max(logTarget, 1);
      const plot = makePlot(width, height, [0, xMax], [0, 1], { left: 16, right: 16, top: 26, bottom: 38 });
      const ticks = Array.from({ length: Math.floor(xMax) + 1 }, (_, i) => i);
      drawAxes(ctx, plot, ticks, [], { xLabel: 'n (log scale)', fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`) });
      const reach = Math.log10(Math.max(1, s.checked));
      ctx.fillStyle = INK.provedSoft;
      ctx.fillRect(plot.x(0), plot.top + plot.height * 0.3, plot.x(Math.min(reach, xMax)) - plot.x(0), plot.height * 0.4);
      label(ctx, s.checked ? `no zero beyond those marked, up to ${grouped(s.checked)}` : 'press Search', plot.left + 4, plot.top - 12, INK.proved, 'left');
      for (const z of zeros) {
        const x = plot.x(Math.log10(z.n + 1));
        disc(ctx, x, plot.top + plot.height / 2, 4.5, z.exact === false ? INK.muted : INK.zero);
      }
    },
    [s.checked, zeros.length, logTarget]
  );

  const confirmed = zeros.filter((z) => z.exact === true);
  const unconfirmed = zeros.filter((z) => z.exact === null);
  const digits = Math.max(1, Math.round(s.checked * growth));

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas ref={ref} className="h-[150px] w-full rounded" role="img" aria-label="How far the zero search has reached, on a logarithmic scale, with the zeros found" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={grouped(s.checked)} label="terms proved nonzero or found zero" tone="emerald" />
          <DemoStat value={confirmed.length + unconfirmed.length} label="zeros found" tone="rose" />
          <DemoStat value={zeros.length ? grouped(zeros[zeros.length - 1].n) : '–'} label="last zero" tone="rose" />
          <DemoStat value={growth > 0 ? `≈ ${digits < 1e6 ? grouped(digits) : num(digits, 2)}` : '–'} label={`digits in u(${grouped(s.checked)}), never written down`} />
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={reset} presets={PRESETS} />
        <LabeledSlider label="search up to n =" min={3} max={7} step={0.5} value={logTarget} displayValue={tenTo(logTarget)} onValueChange={setLogTarget} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!running} onClick={() => setRunning((r) => !r)} disabled={allZero || zeros.length >= MAX_ZEROS || (s.checked >= target && !running)}>
            {running ? 'Pause' : s.checked > 0 && s.checked < target ? 'Resume' : 'Search'}
          </ActionButton>
          <ActionButton onClick={() => reset(spec)}>Reset</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.proved}>range searched: every term there is accounted for</Key>
          <Key colour={INK.zero}>zeros</Key>
        </Legend>
        <SearchCallout
          allZero={allZero}
          checked={s.checked}
          target={target}
          confirmed={confirmed.map((z) => z.n)}
          unconfirmed={unconfirmed.map((z) => z.n)}
          running={running}
          capped={zeros.length >= MAX_ZEROS}
        />
        <DemoNote>
          The search keeps u(n) modulo the primes {SEARCH_PRIMES.map((p) => p.toLocaleString('en-US')).join(', ')}, in ordinary floating-point arithmetic. A term
          that is nonzero modulo one of them is certainly nonzero. Zeros up to n = {EXACT_LIMIT.toLocaleString('en-US')} are confirmed exactly by repeated squaring
          of the companion matrix. The digit count uses the largest characteristic root, |λ|ⁿ.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SearchCallout({
  allZero,
  checked,
  target,
  confirmed,
  unconfirmed,
  running,
  capped,
}: {
  capped: boolean;
  allZero: boolean;
  checked: number;
  target: number;
  confirmed: number[];
  unconfirmed: number[];
  running: boolean;
}) {
  if (allZero) return <DemoCallout tone="violet">With every starting value zero the sequence is identically zero. Choose a nonzero starting value.</DemoCallout>;
  if (checked === 0) {
    return <DemoCallout>Press Search. The terms will soon have millions of digits, far too many to compute, yet the search can still prove they are not zero.</DemoCallout>;
  }
  const zs = [...confirmed, ...unconfirmed];
  const zeroText = zs.length ? `The zeros are at n = ${zs.slice(0, 12).map(grouped).join(', ')}${zs.length > 12 ? ', …' : ''}.` : 'There are no zeros at all in that range.';
  const caveat = unconfirmed.length
    ? ` ${unconfirmed.length === 1 ? 'One' : unconfirmed.length} of them ${unconfirmed.length === 1 ? 'vanishes' : 'vanish'} modulo all four primes but ${unconfirmed.length === 1 ? 'is' : 'are'} too large to confirm exactly here.`
    : '';
  if (capped) {
    return (
      <DemoCallout tone="violet">
        Stopped after {MAX_ZEROS} zeros, the last at n = {grouped(zs[zs.length - 1])}. A sequence with this many zeros usually has whole progressions of them, which
        the search can never finish listing; see{' '}
        <ModuleLink href="/skolem-problem/zeros-in-progressions">
          Zeros in Progressions
        </ModuleLink>{' '}
        for how to find them exactly.
      </DemoCallout>
    );
  }
  if (running || checked < target) {
    return (
      <DemoCallout>
        Searched to n = {grouped(checked)}. {zeroText}
        {caveat}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Done: every term up to n = {grouped(checked)} is accounted for. {zeroText}
      {caveat} This is a proof about those terms and no others. Whether u({grouped(checked)}) or any later term is zero is exactly what no search can settle.
    </DemoCallout>
  );
}
