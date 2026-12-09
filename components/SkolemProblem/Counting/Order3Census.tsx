'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { BERSTEL, BERSTEL_REVERSED, type CensusRecord, type CensusState, advanceCensus, newCensus, trivialRelation } from '@/lib/skolem/zero-count';
import { INK, drawAxes, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { formatRecurrence, grouped, plural } from '../shared/format';

/**
 * Every order-3 integer recurrence with small coefficients and starting values, run to a horizon:
 * how many zeros does each have? Degenerate recurrences are skipped by the exact test, sequences that
 * secretly have lower order by a Hankel determinant, and trivial symmetries are counted once.
 */

const CHUNK = 1500;

function relationText(r: CensusRecord): string | null {
  const v = makeRecurrence(r.coeffs, r.init);
  const rel = trivialRelation(v, BERSTEL);
  if (rel) {
    const twist = rel.twisted ? '(−1)ⁿ times ' : '';
    if (rel.shift === 0) return `${twist}Berstel’s sequence itself`;
    return `${twist}Berstel’s sequence shifted ${rel.shift > 0 ? 'forwards' : 'back'} by ${Math.abs(rel.shift)}`;
  }
  const rev = trivialRelation(v, BERSTEL_REVERSED, -60, 80);
  if (rev) return `Berstel’s sequence run backwards, times 2ⁿ${rev.shift ? `, shifted by ${rev.shift}` : ''}`;
  return null;
}

export function Order3Census() {
  const [coeffRange, setCoeffRange] = useState(4);
  const [initRange, setInitRange] = useState(2);
  const [horizon, setHorizon] = useState(120);
  const census = useRef<CensusState>(newCensus({ coeffRange, initRange, horizon }));
  const cache = useRef(new Map<string, boolean>());
  // Starts on load, in small chunks, so the histogram is never empty.
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  const reset = (b: number, c: number, h: number) => {
    census.current = newCensus({ coeffRange: b, initRange: c, horizon: h });
    setRunning(false);
    setTick((t) => t + 1);
  };

  useChunkedLoop(
    (budget) => {
      const s = census.current;
      const t0 = performance.now();
      while (!s.done && performance.now() - t0 < budget) advanceCensus(s, CHUNK, cache.current);
      setTick((t) => (t + 1) % 1_000_000);
      if (s.done) setRunning(false);
      return !s.done;
    },
    running,
    { budgetMs: 12 }
  );

  const s = census.current;
  const hist = s.histogram;
  const maxZeros = hist.length - 1;
  const records = s.records;
  const recordTexts = useMemo(() => records.map(relationText), [records]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const bins = Math.max(7, hist.length);
      const maxCount = Math.max(1, ...hist);
      const yTop = Math.max(Math.ceil(Math.log10(maxCount + 1)), Math.log10(maxCount + 1) + 0.5);
      const plot = makePlot(width, height, [-0.5, bins - 0.5], [0, yTop], { left: 44, right: 12, top: 18, bottom: 38 });
      const yTicks = Array.from({ length: Math.floor(yTop) + 1 }, (_, i) => i);
      drawAxes(ctx, plot, Array.from({ length: bins }, (_, i) => i), yTicks, {
        xLabel: `zeros among u(0), …, u(${s.settings.horizon - 1})`,
        fmtY: (v) => (v === 0 ? '1' : `10^${v}`),
      });
      const bw = Math.max(4, (plot.width / bins) * 0.7);
      hist.forEach((count, z) => {
        if (!count) return;
        const h = Math.log10(count + 1);
        const x = plot.x(z) - bw / 2;
        ctx.fillStyle = z === 6 ? INK.zero : z >= 5 ? INK.zeroSoft : INK.term;
        ctx.fillRect(x, plot.y(h), bw, plot.y(0) - plot.y(h));
        label(ctx, grouped(count), plot.x(z), plot.y(h) - 9, z >= 5 ? INK.zero : INK.dim, 'center');
      });
      if (!s.cursor) label(ctx, 'press Run census', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [s.cursor, hist.join(','), s.settings.horizon]
  );

  const progress = s.total ? s.cursor / s.total : 0;
  const berstelInBox = coeffRange >= 4;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas ref={ref} className="h-[270px] w-full rounded" role="img" aria-label="Histogram of the number of zeros of every small order-3 recurrence, on a log scale" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`${Math.round(progress * 100)}%`} label={`of ${grouped(s.total)} coefficient and start choices`} />
          <DemoStat value={grouped(s.examined)} label="non-degenerate sequences run" />
          <DemoStat value={grouped(s.degenerate)} label="skipped as degenerate (exact)" tone="violet" />
          <DemoStat value={grouped(s.lowerOrder)} label="skipped: really order < 3" />
          <DemoStat value={maxZeros >= 0 ? maxZeros : '–'} label="most zeros found" tone="rose" />
          <DemoStat value={records.length && maxZeros >= 0 ? records.length : '–'} label="sequences with that many" tone="rose" />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="coefficients from −B to B"
            min={1}
            max={4}
            value={coeffRange}
            displayValue={`B = ${coeffRange}`}
            onValueChange={(v) => {
              setCoeffRange(v);
              reset(v, initRange, horizon);
            }}
          />
          <LabeledSlider
            label="starting values from −S to S"
            min={1}
            max={3}
            value={initRange}
            displayValue={`S = ${initRange}`}
            onValueChange={(v) => {
              setInitRange(v);
              reset(coeffRange, v, horizon);
            }}
          />
          <LabeledSlider
            label="horizon"
            min={20}
            max={300}
            step={10}
            value={horizon}
            displayValue={`${horizon} terms`}
            onValueChange={(v) => {
              setHorizon(v);
              reset(coeffRange, initRange, v);
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!running} onClick={() => setRunning((r) => !r)} disabled={s.done}>
            {running ? 'Pause' : s.cursor > 0 && !s.done ? 'Resume' : 'Run census'}
          </ActionButton>
          <ActionButton onClick={() => reset(coeffRange, initRange, horizon)}>Reset</ActionButton>
        </div>
        {records.length > 0 && maxZeros >= 4 && (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Sequences with the most zeros so far:</p>
            <ul className="space-y-1 font-mono text-xs">
              {records.slice(0, 8).map((r, i) => (
                <li key={`${r.coeffs.join()}|${r.init.join()}`} className="break-words">
                  {formatRecurrence(r.coeffs)}, start {r.init.join(', ').replace(/-/g, '−')}: zeros {r.zeros.join(', ')}
                  {recordTexts[i] && <span className="text-rose-500 dark:text-rose-400"> ({recordTexts[i]})</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        <Legend>
          <Key colour={INK.term}>sequences with up to four zeros</Key>
          <Key colour={INK.zeroSoft}>five zeros</Key>
          <Key colour={INK.zero}>six zeros</Key>
        </Legend>
        <CensusCallout s={s} maxZeros={maxZeros} records={records} recordTexts={recordTexts} berstelInBox={berstelInBox} />
        <DemoNote>
          Each family is counted once: starting values with gcd 1 and first nonzero value positive (u and c·u have the same zeros), and a₁ &gt; 0, or a₁ = 0 and
          a₃ &gt; 0 (u(n) and (−1)ⁿu(n) have the same zeros). Degeneracy is decided exactly (lib/skolem/degenerate.ts); a zero Hankel determinant det[u(i + j)]
          flags a sequence of lower order. Zeros are found modulo two primes near 2²⁶ and confirmed in exact arithmetic. Only zeros with 0 ≤ n &lt; horizon are
          counted, so a shift of a sequence can have fewer.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CensusCallout({
  s,
  maxZeros,
  records,
  recordTexts,
  berstelInBox,
}: {
  s: CensusState;
  maxZeros: number;
  records: CensusRecord[];
  recordTexts: (string | null)[];
  berstelInBox: boolean;
}) {
  if (!s.cursor) {
    return (
      <DemoCallout>
        Press Run census to run every order-3 recurrence in the box and count its zeros. Beukers proved in 1991 that a non-degenerate one has at most six.
      </DemoCallout>
    );
  }
  if (!s.done) return <DemoCallout>Running: {grouped(s.examined)} non-degenerate sequences so far, the most zeros {Math.max(0, maxZeros)}.</DemoCallout>;
  if (maxZeros === 6) {
    const allBerstel = recordTexts.every((t) => t !== null);
    return (
      <DemoCallout tone="emerald">
        {plural(records.length, 'sequence')} in the box {records.length === 1 ? 'reaches' : 'reach'} six zeros, and {allBerstel ? 'every one of them is' : 'not all are'}{' '}
        Berstel’s sequence in disguise: the same coefficients 2, −4, 4 with starting values taken from a different point of the sequence, possibly before u(0).
        Nothing reaches seven, as Beukers’ theorem says it cannot.
      </DemoCallout>
    );
  }
  if (s.settings.horizon < 53 && berstelInBox) {
    return (
      <DemoCallout tone="violet">
        The most is {maxZeros}. Berstel’s sequence is in this box, but its sixth zero is at n = 52, beyond the horizon of {s.settings.horizon}. Raise the horizon.
      </DemoCallout>
    );
  }
  const reversed = s.many.find((r) => r.zeros.length === 5 && trivialRelation(makeRecurrence(r.coeffs, r.init), BERSTEL_REVERSED, -60, 80));
  return (
    <DemoCallout tone="violet">
      {reversed && (
        <>
          The sequence {formatRecurrence(reversed.coeffs)}, start {reversed.init.join(', ').replace(/-/g, '−')}, is Berstel’s run backwards and multiplied by
          2ⁿ: it has five zeros here and a sixth before u(0).{' '}
        </>
      )}
      The most zeros in this box is {maxZeros}. By Beukers’ theorem a sequence with six zeros is a trivial transform of Berstel’s (a shift, a reversal, a
      constant multiple or a factor cⁿ){berstelInBox ? '' : ', and none in this box has all six below the horizon'}.
    </DemoCallout>
  );
}
