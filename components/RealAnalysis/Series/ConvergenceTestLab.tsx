'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { cn } from '@/lib/utils';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { conclude, testSeries, type SeriesVerdict } from '@/lib/real-analysis/series-tests';
import { INK, Key, Legend, MARGIN, Stage, TypeBox, Stat, DemoCallout, axes, caption, clamp, count, dots, makeFrame, plain, powerTick, spanOf, ticks, trace } from '../shared/kit';

const EXAMPLES = ['1/n^2', '(-1)^n/n', 'n^2/2^n', '1/(n ln(n))', '1/(n ln(n)^2)', '(n/(n+1))^(n^2)', 'sin(n)/n^2', 'sin(n)/n'];
const LAST = 100000;
const LOOK: Record<SeriesVerdict, { mark: string; word: string; className: string }> = {
  absolutely: { mark: '✓', word: 'converges, even without its signs', className: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' },
  converges: { mark: '✓', word: 'converges', className: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' },
  diverges: { mark: '✕', word: 'diverges', className: 'border-rose-500/50 bg-rose-500/10 text-rose-300' },
  silent: { mark: '–', word: 'says nothing', className: 'border-slate-600/50 bg-slate-500/5 text-slate-400' },
};

/** Tests put to a series the reader types. A test may prove something, or stay silent. */
export function ConvergenceTestLab() {
  const [source, setSource] = useState('1/(n ln(n))');
  const { sums, first, hole } = useMemo(() => {
    const f = formula(source, 'n').f;
    let first = 1;
    while (first < 50 && !Number.isFinite(f(first))) first++;
    let hole: number | null = null;
    let [s, lost] = [0, 0];
    const sums = Float64Array.from({ length: LAST }, (_, k) => {
      if (k + 1 < first) return NaN;
      const term = f(k + 1);
      if (hole === null && Number.isNaN(term - term)) hole = k + 1;
      const y = term - lost;
      const t = s + y;
      lost = t - s - y;
      return (s = t);
    });
    return { sums, first, hole };
  }, [source]);
  const results = useMemo(() => testSeries(formula(source, 'n').expr), [source]);
  const verdict = conclude(results);
  const [a, b] = spanOf(sums.slice(first - 1), 0.12, 1e6);
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.4, 230, 320)}
        label={`Partial sums of the series with terms ${source}`}
        frame={(w, h) => makeFrame(w, h, [0, 5], [a, b], { ...MARGIN, left: 56, top: 26 })}
        deps={[sums]}
        draw={(ctx, f) => {
          axes(ctx, f, [0, 1, 2, 3, 4, 5], ticks(a, b, 5), powerTick);
          const path: [number, number][] = [];
          for (let k = first; k <= 60; k++) path.push([Math.log10(k), sums[k - 1]]);
          trace(ctx, f, path, 'rgba(52, 211, 153, 0.4)', 1);
          dots(ctx, f, sums, Math.log10, () => INK.curve);
          caption(ctx, 'sum so far', 8, 11);
          caption(ctx, 'terms added', f.w - 12, 11, INK.dim, 'right');
        }}
      />
      <DemoControls>
        <Legend><Key colour={INK.curve} dot>partial sums</Key></Legend>
        <TypeBox label={<>a<sub>n</sub> =</>} aria-label="nth term of the series" value={source} check={(s) => tryFormula(s, 'n').error ?? (Array.from({ length: 50 }, (_, k) => tryFormula(s, 'n').value!.f(k + 1)).some(Number.isFinite) ? null : 'None of the first fifty terms has a value')} onChange={setSource} presets={EXAMPLES} />
        <ul className="grid gap-2 sm:grid-cols-2">
          {results.map((r) => (
            <li key={r.id} className={cn('rounded-lg border p-3 text-sm', LOOK[r.verdict].className)}>
              <p className="font-semibold"><span aria-hidden className="mr-2 inline-block w-4 text-center">{LOOK[r.verdict].mark}</span><MathText>{r.name}</MathText>: {LOOK[r.verdict].word}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300"><MathText>{r.says}</MathText></p>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={Number.isFinite(sums[LAST - 1]) ? plain(Number(sums[LAST - 1].toPrecision(7))) : 'undefined'} label={`sum of terms ${count(first)} to ${count(LAST)}`} />
          <Stat value={verdict === 'silent' ? 'could not tell' : LOOK[verdict].word} label={hole === null ? 'conclusion for the whole series' : `conclusion for the terms far enough beyond number ${count(hole)}`} alarming={verdict === 'diverges'} tone={verdict === 'silent' ? 'amber' : 'emerald'} />
        </div>
        <DemoCallout>
          {hole !== null
            ? `Term ${count(hole)} has no value, or one too large to compute, so there is no sum from the first term. The tests look only at the terms far out.`
            : verdict === 'silent'
            ? 'No test here settles this series. That says nothing about the series, only about the tests.'
            : verdict === 'diverges'
              ? 'The dots may look almost level, but a test proves that they pass every bound or never settle. Pictures of partial sums are poor witnesses.'
              : verdict === 'converges'
                ? 'It converges, but only because plus and minus work against each other. No test here showed that the sizes alone have a finite sum.'
                : 'Even the sizes of the terms have a finite sum. A series like this keeps its value however you reorder it.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
