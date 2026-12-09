'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ZERO, formatBig } from '@/lib/skolem/bigint';
import { heightOf, leanLists, signsBoundSize, skolemBoundSize, slog2, slog2FromLog2, slog2Tower } from '@/lib/skolem/claim';
import { isSquarefree } from '@/lib/skolem/poly';
import { ModularZeroSearch, charPoly, isZeroSequence, makeRecurrence, nthTerm } from '@/lib/skolem/recurrence';
import { SKOLEM_PROBLEM_PARTS, type ClaimPart } from '@/lib/skolem/status';
import { INK, useChunkedLoop } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { grouped, num } from '../shared/format';

/**
 * SkolemProblem.lean read with numbers in it. Pick a recurrence: N is its order and M the largest
 * coefficient or starting value. The claimed bound skolemExplicit(N, M), the period skolemPeriod(N)
 * and, for simple recurrences, the positivity threshold signsExplicit(N, M) are measured on the
 * super-logarithmic scale (each step right is one more exponential), next to a live search.
 */

const PRESETS = ['berstel', 'fibonacci', 'tribonacci', 'order-five-wall', 'bavencoffe-5'];
const SEARCH_CAP = 100_000_000;
const AXIS_MAX = 12;
const LOG2_10 = Math.log2(10);
const LOG10_2 = Math.log10(2);

const STANDING: Record<ClaimPart['standing'], { label: string; colour: string }> = {
  new: { label: 'beyond known results', colour: INK.claim },
  'partly-known': { label: 'known in part', colour: INK.dominant },
  known: { label: 'already a theorem', colour: INK.proved },
  routine: { label: 'routine', colour: INK.muted },
};

/** A huge number described by digits, from log₂ and log₂ log₂. */
function digitsText(log2: number, log2log2: number): string {
  if (Number.isFinite(log2) && log2 < 60) return grouped(2 ** log2);
  if (Number.isFinite(log2)) return `a number with about ${num(log2 * LOG10_2, 3)} digits`;
  return `a number whose digit count has about ${num(log2log2 * LOG10_2, 3)} digits`;
}

export function ReadingTheClaim() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('order-five-wall'));
  const [, setTick] = useState(0);
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const N = spec.coeffs.length;
  const M = heightOf(spec.coeffs, spec.init);
  const size = skolemBoundSize(N, M);
  const simple = useMemo(() => rec.coeffs[N - 1] !== ZERO && isSquarefree(charPoly(rec.coeffs)), [rec, N]);
  const signs = signsBoundSize(N, M);
  const lists = leanLists(spec.coeffs, spec.init);
  const allZero = isZeroSequence(rec);

  const searchRef = useRef<{ key: string; s: ModularZeroSearch; zeros: number[] } | null>(null);
  const key = `${spec.coeffs.join(',')}|${spec.init.join(',')}`;
  if (!searchRef.current || searchRef.current.key !== key) searchRef.current = { key, s: new ModularZeroSearch(rec), zeros: [] };
  const search = searchRef.current;
  const running = !allZero && search.s.checked < SEARCH_CAP && search.zeros.length <= 50;

  useChunkedLoop(
    (budget) => {
      const cur = searchRef.current;
      if (!cur) return false;
      const t0 = performance.now();
      while (cur.s.checked < SEARCH_CAP && performance.now() - t0 < budget) {
        const before = cur.s.candidates.length;
        cur.s.advance(cur.zeros.length ? 500 : 20000);
        for (const n of cur.s.candidates.slice(before)) {
          if (cur.zeros.length > 50) break;
          if (n > 20000 || nthTerm(rec, n) === ZERO) cur.zeros.push(n);
        }
        if (cur.zeros.length > 50) break;
      }
      setTick((x) => (x + 1) % 1_000_000);
      return cur.s.checked < SEARCH_CAP && cur.zeros.length <= 50;
    },
    running,
    { budgetMs: 10 }
  );

  const period = size.period;
  const periodSlog = Number.isFinite(period.log2P) ? slog2FromLog2(period.log2P) : 2 + slog2(period.log2log2P);
  const rows: { label: string; value: string; x: number; colour: string }[] = [
    { label: 'how far this search has reached', value: `n = ${grouped(search.s.checked)}`, x: slog2(Math.max(1, search.s.checked)), colour: INK.term },
    { label: 'atoms in the observable universe', value: 'about 10⁸⁰', x: slog2FromLog2(80 * LOG2_10), colour: INK.muted },
    { label: 'a googolplex, 10^(10¹⁰⁰)', value: 'a 1 with a googol zeros', x: slog2FromLog2(1e100 * LOG2_10), colour: INK.muted },
    {
      label: `the claimed period skolemPeriod(${N})`,
      value: period.exact !== null ? formatBig(period.exact) : digitsText(period.log2P, period.log2log2P),
      x: periodSlog,
      colour: INK.claim,
    },
    { label: `the claimed bound skolemExplicit(${N}, ${M})`, value: `a tower of six 2s on ${grouped(size.x)}`, x: slog2Tower(6, size.x), colour: INK.claim },
  ];
  if (simple) rows.push({ label: `the positivity threshold signsExplicit(${N}, ${M})`, value: `a tower of seven 2s on ${grouped(signs.x)}`, x: slog2Tower(7, signs.x), colour: INK.claim });

  const delta = Number.isFinite(size.delta)
    ? `about ${num(size.delta, 3)}`
    : Number.isFinite(size.log2Delta)
      ? `a number with about ${num(size.log2Delta * LOG10_2, 3)} digits`
      : `a number whose digit count has about ${num(size.log2log2Delta * LOG10_2, 3)} digits`;

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={N} label="N, the order" />
          <DemoStat value={M} label="M, largest |coefficient| or |starting value|" />
          <DemoStat value={grouped(size.x)} label="x = 2N + N! + 440" tone="fuchsia" />
          <DemoStat value={num(size.iteratedLog10, 4)} label="log₁₀ six times of the bound" tone="fuchsia" />
        </div>

        <div className="space-y-2" role="img" aria-label="Sizes on a super-logarithmic scale">
          {rows.map((r) => {
            const pct = Math.max(1, Math.min(100, ((r.x + 1) / (AXIS_MAX + 1)) * 100));
            return (
              <div key={r.label} className="text-xs">
                <div className="flex flex-wrap justify-between gap-x-3 text-muted-foreground">
                  <span>{r.label}</span>
                  <span className="font-mono text-foreground/90 break-all">{r.value}</span>
                </div>
                <div className="mt-1 h-2.5 w-full rounded bg-muted/40">
                  <div className="h-2.5 rounded" style={{ width: `${pct}%`, backgroundColor: r.colour }} />
                </div>
              </div>
            );
          })}
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>how many times log₂ brings it down to 1: 0</span>
            <span>{AXIS_MAX}</span>
          </div>
        </div>

        <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-xs leading-relaxed text-foreground/85">
          <p>
            <strong>In words.</strong> If this recurrence has a zero, the file claims it has one at index at most B = skolemExplicit({N}, {M}). B is at least
            a tower of six 2s topped by {size.x} and less than the same tower on {size.x + 1}. Write B in decimal, count its digits, count the digits of that, and so on: after six
            rounds about {num(size.iteratedLog10, 4)} is left. Every other factor in the formula only adds δ to log₂ B = tower(5, {size.x}) + δ, where δ is {delta}:
            nothing, next to tower(5, {size.x}).
          </p>
          <p>
            Beyond B, the file claims, whether u(k) = 0 depends only on k modulo skolemPeriod({N}) = ((2·{N}!)<sup>{N}!+1</sup>)!
            {simple ? `, and this recurrence is simple, so its sign settles by index signsExplicit(${N}, ${M}), a tower of seven 2s on ${N}! + ${M} + 490.` : '. It is not simple, so the positivity parts do not apply to it.'}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border p-3 font-mono text-[11px] leading-relaxed break-words">
            <div className="text-muted-foreground">recSeqList (c₀ multiplies the newest term)</div>
            <div>
              ([{lists.recSeqList[0].join(', ')}], [{lists.recSeqList[1].join(', ')}])
            </div>
            <div className="mt-1 text-muted-foreground">listRecurrence (a₀ multiplies the oldest term)</div>
            <div>
              ([{lists.listRecurrence[0].join(', ')}], [{lists.listRecurrence[1].join(', ')}])
            </div>
          </div>
          <div className="rounded-lg border p-3 text-xs">
            <div className="text-muted-foreground">Where the search found zeros</div>
            <div className="mt-1 font-mono text-foreground/90">
              {allZero ? 'every term' : search.zeros.length ? 'n = ' + search.zeros.slice(0, 12).join(', ') + (search.zeros.length > 12 ? ', …' : '') : 'none so far'}
            </div>
            <div className="mt-1 text-muted-foreground">{running ? 'searching…' : `stopped at n = ${grouped(search.s.checked)}`}</div>
          </div>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">The seven parts of the statement, in the file’s order</div>
          <ul className="space-y-1.5 text-xs">
            {SKOLEM_PROBLEM_PARTS.map((part) => (
              <li key={part.name} className="rounded border p-2">
                <span className="font-mono text-foreground">{part.name}</span>
                <span className="ml-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-950" style={{ backgroundColor: STANDING[part.standing].colour }}>
                  {STANDING[part.standing].label}
                </span>
                <div className="mt-1 text-foreground/80">{part.says}</div>
                <div className="text-muted-foreground">{part.note}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} />
        <ClaimCallout allZero={allZero} zeros={search.zeros} checked={search.s.checked} running={running} N={N} />
        <DemoNote>
          Transcribed from SkolemProblem.lean in the statements archive released on 7 December 2026 (read 9 December 2026). The file’s last line is{' '}
          <code>theorem statement : Statement := sorry</code>: no proof is public, and nothing here has been checked. The search tracks u(n) modulo four primes
          near 2²⁶, so “no zero up to n” is proved; zeros past 20,000 are confirmed only modulo those primes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ClaimCallout({ allZero, zeros, checked, running, N }: { allZero: boolean; zeros: number[]; checked: number; running: boolean; N: number }) {
  if (allZero) return <DemoCallout tone="violet">Every starting value is zero, so every term is zero: the statement holds with k = 0.</DemoCallout>;
  if (zeros.length) {
    return (
      <DemoCallout>
        The search found a zero at n = {zeros[0]}, so this case is settled without any bound: a search always finds a zero when there is one. The hard case is a
        recurrence with no zeros, where a search never ends. That is what the claimed bound would end.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="fuchsia">
      No zero up to n = {grouped(checked)}{running ? ' so far' : ''}.{' '}
      {N <= 4
        ? 'At order 4 or less this is already decidable, by Baker’s theorem, with a bound you could search. '
        : 'From order 5 no algorithm is known in the published literature. '}
      If the claimed statement is true, a search to the tower above would settle every case, which would solve the Skolem problem in principle. No computer could
      run that search: the claim is a proof of decidability, not a practical method. And it is unverified: every proof in the file is <code>sorry</code>.
    </DemoCallout>
  );
}
