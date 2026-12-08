'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { SimButtons } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { advanceCatalanSearch, createCatalanSearch, type CatalanHit, type CatalanSearch as Search } from '@/lib/abc/fermat';
import { INK, useChunkedLoop } from '../shared/canvas';

/**
 * Search every sum of two coprime perfect powers up to N for a third perfect power with
 * 1/p + 1/q + 1/r < 1. The work runs a slice per animation frame.
 */

const EXP_MIN = 3;
const EXP_MAX = 8;

export function CatalanSearch() {
  const [exp, setExp] = useState(5);
  const N = Math.round(10 ** exp);
  const searchRef = useRef<Search | null>(null);
  const [snapshot, setSnapshot] = useState<{ hits: CatalanHit[]; pairs: number; progress: number; done: boolean; N: number }>({
    hits: [],
    pairs: 0,
    progress: 0,
    done: false,
    N,
  });
  const [running, setRunning] = useState(false);

  const publish = (s: Search) =>
    setSnapshot({ hits: [...s.hits], pairs: s.pairs, progress: s.powers.length ? Math.min(1, s.i / s.powers.length) : 1, done: s.done, N: s.N });

  const ensure = () => {
    if (!searchRef.current || searchRef.current.N !== N) searchRef.current = createCatalanSearch(N);
    return searchRef.current;
  };

  useChunkedLoop(
    (budgetMs) => {
      const s = ensure();
      const start = performance.now();
      while (!s.done && performance.now() - start < budgetMs) advanceCatalanSearch(s, 20_000);
      publish(s);
      if (s.done) setRunning(false);
      return !s.done;
    },
    running,
    { budgetMs: 12 },
  );

  const reset = (nextN = N) => {
    setRunning(false);
    searchRef.current = createCatalanSearch(nextN);
    publish(searchRef.current);
  };

  const step = () => {
    const s = ensure();
    if (s.done) return;
    advanceCatalanSearch(s, 50_000);
    publish(s);
  };

  const powersCount = useMemo(() => createCatalanSearch(N).powers.length - 1, [N]);
  const stale = snapshot.N !== Math.min(N, 4e9);

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <LabeledSlider
          label="Search up to N"
          value={exp}
          min={EXP_MIN}
          max={EXP_MAX}
          step={1}
          onValueChange={(v) => {
            const e = Math.round(v);
            setExp(e);
            reset(Math.round(10 ** e));
          }}
          displayValue={`N = 10^${exp}`}
        />
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && snapshot.done && !stale) reset();
            setRunning((r) => !r);
          }}
          onStep={step}
          onReset={() => reset()}
          resetLabel="Clear"
        />
      </DemoControls>
      <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <div className="min-w-0">
          <div className="mb-2 h-2 overflow-hidden rounded bg-muted">
            <div className="h-full" style={{ width: `${(stale ? 0 : snapshot.progress) * 100}%`, background: INK.c }} />
          </div>
          {snapshot.hits.length === 0 || stale ? (
            <p className="text-sm text-muted-foreground">Press Play to search. Solutions appear here as they are found.</p>
          ) : (
            <ul className="space-y-1 font-mono text-sm">
              {snapshot.hits
                .slice()
                .sort((u, v) => u.z.value - v.z.value)
                .map((h) => (
                  <li key={`${h.x.value}+${h.y.value}`} className="flex flex-wrap gap-x-2">
                    <span>
                      <Pow e={h.x} colour={INK.a} /> + <Pow e={h.y} colour={INK.b} /> = <Pow e={h.z} colour={INK.c} />
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({grouped(h.x.value)} + {grouped(h.y.value)} = {grouped(h.z.value)}; exponent sum {h.exponentSum.toFixed(3)})
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 self-start">
          <DemoStat value={grouped(powersCount)} label="perfect powers up to N" />
          <DemoStat value={stale ? 0 : grouped(snapshot.pairs)} label="pairs of powers added" />
          <DemoStat value={stale ? 0 : snapshot.hits.length} label="solutions found" tone="emerald" />
          <DemoStat value={stale ? '0%' : `${Math.round(snapshot.progress * 100)}%`} label="of the smaller summands done" />
        </div>
      </div>
      <DemoControls>
        <SearchCallout found={stale ? 0 : snapshot.hits.length} done={!stale && snapshot.done} exp={exp} />
        <DemoNote>
          Each perfect power is listed once with its largest exponent (64 = 2⁶, never 8² or 4³), which makes 1/p + 1/q + 1/r as small as
          possible; 1 counts as a power with any exponent. The search adds every pair of coprime powers with sum at most N and looks the sum up
          in the same list.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Pow({ e, colour }: { e: { base: number; exponent: number; value: number }; colour: string }) {
  if (e.value === 1) return <span style={{ color: colour }}>1</span>;
  return (
    <span style={{ color: colour }}>
      {e.base}
      <sup>{e.exponent}</sup>
    </span>
  );
}

function SearchCallout({ found, done, exp }: { found: number; done: boolean; exp: number }) {
  if (!done)
    return <DemoCallout>There are far more pairs than powers: the work grows like the square of the number of perfect powers below N.</DemoCallout>;
  const expected = exp >= 5 ? 5 : exp >= 4 ? 4 : 3;
  return (
    <DemoCallout tone={found === expected ? 'emerald' : 'violet'}>
      Done: {found} solution{found === 1 ? '' : 's'} up to 10<sup>{exp}</sup>.{' '}
      {exp >= 5
        ? 'These are the five small ones. The other five known solutions are enormous: the next, 15613³ = 33⁸ + 1549034², is about 3.8 × 10¹², and the largest has 15 digits in its z^r.'
        : 'Raise N to 10⁵ and the search finds 243 + 14641 = 14884, that is 3⁵ + 11⁴ = 122².'}{' '}
      Nobody has found an eleventh, and abc would mean there are finitely many.
    </DemoCallout>
  );
}
