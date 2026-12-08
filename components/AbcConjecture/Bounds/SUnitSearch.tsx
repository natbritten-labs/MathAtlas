'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { advanceSUnitSearch, createSUnitSearch, MAX_SMOOTH, S_CHOICES, type SUnitSearch as Search, type SUnitSolution } from '@/lib/abc/bounds';
import { factorNumber } from '@/lib/abc/factor';
import { FactorChips } from '../shared/FactorChips';
import { useChunkedLoop } from '../shared/canvas';

/**
 * S-unit equations: every coprime a + b = c in which a, b and c use only the primes of a fixed
 * set S. Baker's method proves there are finitely many and bounds them all, effectively, which
 * is where the unconditional abc bounds come from.
 */

const T_MIN = 3;
const T_MAX = 15;
const chips = (n: number) => factorNumber(n).map(([p, e]) => ({ p: BigInt(p), e }));
const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

interface View {
  solutions: SUnitSolution[];
  pairs: number;
  done: boolean;
  smoothCount: number;
  reach: number;
}

const viewOf = (s: Search): View => ({
  solutions: [...s.solutions],
  pairs: s.pairsChecked,
  done: s.done,
  smoothCount: s.smooth.length,
  reach: s.smooth.length ? s.smooth[s.smooth.length - 1] : 1,
});

export function SUnitSearch() {
  const [sIndex, setSIndex] = useState(2);
  const [t, setT] = useState(12);
  const S = S_CHOICES[sIndex];
  const search = useRef<Search | null>(null);
  const [view, setView] = useState<View>({ solutions: [], pairs: 0, done: false, smoothCount: 0, reach: 1 });
  const [running, setRunning] = useState(false);

  useEffect(() => {
    search.current = createSUnitSearch(S, 10 ** t);
    setView(viewOf(search.current));
    setRunning(true);
  }, [S, t]);

  useChunkedLoop(
    (budgetMs) => {
      const s = search.current;
      if (!s) return false;
      const start = performance.now();
      while (!s.done && performance.now() - start < budgetMs) advanceSUnitSearch(s, 20_000);
      setView(viewOf(s));
      return !s.done;
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) },
  );

  const sorted = [...view.solutions].sort((x, y) => y.c - x.c);
  const largest = sorted[0];
  const capped = view.smoothCount >= MAX_SMOOTH;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Primes allowed" options={S_CHOICES.map((s, i) => ({ value: i, label: `S = {${s.join(', ')}}` }))} value={sIndex} onValueChange={setSIndex} />
        <LabeledSlider label="Search c up to 10^t, t" min={T_MIN} max={T_MAX} step={1} value={t} displayValue={`10^${t}`} onValueChange={(v) => setT(Math.round(v))} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <div className="max-h-80 overflow-auto rounded-md border">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-card text-muted-foreground">
              <tr>
                <th className="px-2 py-1 text-left font-medium">a</th>
                <th className="px-2 py-1 text-left font-medium">b</th>
                <th className="px-2 py-1 text-left font-medium">c</th>
              </tr>
            </thead>
            <tbody>
              {sorted.slice(0, 120).map(({ a, b, c }) => (
                <tr key={`${a}+${b}`} className="border-t align-top">
                  <td className="px-2 py-1">
                    <div className="font-mono">{grouped(a)}</div>
                    <FactorChips factors={chips(a)} size="sm" />
                  </td>
                  <td className="px-2 py-1">
                    <div className="font-mono">{grouped(b)}</div>
                    <FactorChips factors={chips(b)} size="sm" />
                  </td>
                  <td className="px-2 py-1">
                    <div className="font-mono">{grouped(c)}</div>
                    <FactorChips factors={chips(c)} size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={view.solutions.length} label="solutions found" tone="emerald" />
          <DemoStat value={largest ? grouped(largest.c) : '—'} label="largest c" />
          <DemoStat value={grouped(view.smoothCount)} label={`numbers ≤ ${capped ? grouped(view.reach) : `10^${t}`} built from S`} />
          <DemoStat value={grouped(view.pairs)} label="pairs (a, c) tried" />
        </div>
      </div>
      <DemoControls>
        <DemoCallout tone="emerald">
          {view.done ? '' : 'Searching… '}
          {largest
            ? `${view.solutions.length} solutions with every prime in {${S.join(', ')}}; the largest is ${grouped(largest.a)} + ${grouped(largest.b)} = ${grouped(largest.c)}. `
            : ''}
          {view.done && t >= 9
            ? 'Raising the search limit adds nothing new: the list stopped growing long before 10^' + t + '. Baker’s method proves that it is complete, with a bound on c that is effective but astronomically larger than any search.'
            : 'Raise the limit and watch the list stop growing.'}
          {S.length === 2 ? ' For S = {2, 3} there are only three: 1 + 2 = 3, 1 + 3 = 4 and 1 + 8 = 9. With 1 + 1 = 2 they are the four pairs of 3-smooth numbers one apart (1 and 2, 2 and 3, 3 and 4, 8 and 9) that Levi ben Gershon proved in 1343 are the only ones.' : ''}
          {capped ? ` With this many primes the list of S-numbers is cut at ${grouped(view.reach)} to keep the search quick.` : ''}
        </DemoCallout>
        <DemoNote>
          For each S-number c, the search tries every S-number a below c/2 that shares no prime with c, and asks whether c − a is also made of the primes of S. Every
          solution is a triple whose radical divides the product of S, so its c is bounded in terms of S: a tiny case of the abc question with the radical held
          fixed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
