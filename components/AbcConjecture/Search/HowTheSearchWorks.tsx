'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { factor } from '@/lib/abc/factor';
import { advanceHitSearch, buildRadTables, candidatesFor, createHitSearch } from '@/lib/abc/hits';
import { bruteForcePairs } from '@/lib/abc/search-stats';
import { FactorChips } from '../shared/FactorChips';
import { INK } from '../shared/canvas';

/**
 * For one c: a hit needs rad(a)·rad(b) < R = c/rad(c), so the summand with the smaller radical has
 * radical below √R. Only those a are tried. Compare with the c/2 splits a brute-force search checks.
 */

const N = 100_000;
const PRESETS = [
  { value: 4375, label: '5⁴·7' },
  { value: 65536, label: '2¹⁶' },
  { value: 59049, label: '3¹⁰' },
  { value: 78125, label: '5⁷' },
  { value: 99999, label: '99999' },
] as const;

let tablesCache: ReturnType<typeof buildRadTables> | null = null;
const tables = () => (tablesCache ??= buildRadTables(N));

export function HowTheSearchWorks() {
  const [c, setC] = useState(4375);
  const info = useMemo(() => candidatesFor(c, tables()), [c]);
  const fc = useMemo(() => factor(BigInt(c)).factors, [c]);
  const radC = Math.round(c / info.R);
  // Whole-run work: the candidate pairs the real search checks for every c up to N, against brute force.
  const whole = useMemo(() => {
    const s = createHitSearch(N, 1, tables());
    advanceHitSearch(s, N);
    return { tried: s.checked, brute: bruteForcePairs(N), hits: s.hits.length };
  }, []);
  const hitSet = new Set(info.hits.map((h) => Math.min(h.a, h.b)));

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="c" options={PRESETS} value={PRESETS.some((p) => p.value === c) ? c : -1} onValueChange={setC} />
        <LabeledSlider label="c" min={3} max={N} value={c} displayValue={grouped(c)} onValueChange={(v) => setC(Math.round(v))} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-mono" style={{ color: INK.c }}>
              c = {grouped(c)} =
            </span>
            <FactorChips factors={fc} size="sm" />
          </div>
          <div className="space-y-2 text-xs">
            <WorkBar label="brute force" value={info.bruteForce} max={info.bruteForce} colour={INK.conjecture} />
            <WorkBar label="tried" value={info.tried.length} max={info.bruteForce} colour={INK.c} />
            <WorkBar label="hits" value={info.hits.length} max={info.bruteForce} colour={INK.hit} />
            <p className="text-[11px] text-muted-foreground">Logarithmic bars.</p>
          </div>
          {info.tried.length > 0 && (
            <div className="text-xs">
              <div className="mb-1 text-muted-foreground">The candidates, smaller radical first (hits in green):</div>
              <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto font-mono">
                {info.tried.slice(0, 120).map((a) => (
                  <span key={a} className="rounded border border-border px-1" style={hitSet.has(Math.min(a, c - a)) ? { color: INK.hit, borderColor: INK.hit } : undefined}>
                    {grouped(a)}
                  </span>
                ))}
                {info.tried.length > 120 && <span className="text-muted-foreground">… {info.tried.length - 120} more</span>}
              </div>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={grouped(radC)} label="rad(c)" tone="rose" />
          <DemoStat value={info.R.toFixed(1)} label="R = c / rad(c)" />
          <DemoStat value={Math.sqrt(info.R).toFixed(2)} label="smaller radical must be below √R" />
          <DemoStat value={info.hits.length} label="hits with this c" tone="emerald" />
          <DemoStat value={grouped(whole.tried)} label={`pairs tried for every c ≤ ${grouped(N)}`} />
          <DemoStat value={grouped(whole.brute)} label="pairs brute force would try" />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.conjecture}>every split a + b = c</Key>
          <Key colour={INK.c}>splits the search tries</Key>
          <Key colour={INK.hit}>hits</Key>
        </Legend>
        <SearchCallout c={c} R={info.R} tried={info.tried.length} brute={info.bruteForce} hits={info.hits.length} whole={whole} />
        <DemoNote>
          rad(abc) = rad(a)·rad(b)·rad(c) &lt; c means rad(a)·rad(b) &lt; c/rad(c). The numbers are sorted once by radical, so the candidates for each c
          are the start of that list. ABC@Home used refinements of the same idea (Willem Jan Palenstijn’s Leiden PhD thesis, chapter 7) to reach 10¹⁸.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function WorkBar({ label, value, max, colour }: { label: string; value: number; max: number; colour: string }) {
  const frac = value <= 0 ? 0 : Math.log10(value + 1) / Math.log10(max + 1);
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 shrink-0 text-muted-foreground">{label}</span>
      <div className="h-3 flex-1 rounded bg-muted">
        <div className="h-3 rounded" style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%`, backgroundColor: colour }} />
      </div>
      <span className="w-16 shrink-0 text-right font-mono">{grouped(value)}</span>
    </div>
  );
}

function SearchCallout({ c, R, tried, brute, hits, whole }: { c: number; R: number; tried: number; brute: number; hits: number; whole: { tried: number; brute: number; hits: number } }) {
  const overall = `Over every c up to ${grouped(N)} the search tries ${grouped(whole.tried)} pairs instead of ${grouped(whole.brute)}, about one in ${grouped(Math.round(whole.brute / Math.max(1, whole.tried)))}, and finds all ${grouped(whole.hits)} hits.`;
  if (R <= 2) {
    return (
      <DemoCallout>
        {`rad(c) = ${grouped(Math.round(c / R))} is more than half of c, so R ≤ 2 and no split can be a hit: the search skips this c without trying anything. Most c are like this. `}
        {overall}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      {`R = ${R.toFixed(1)}, so only the ${grouped(tried)} values of a with a small enough radical are tried, out of ${grouped(brute)} splits; ${hits ? `${hits} of them ${hits === 1 ? 'is a hit' : 'are hits'}` : 'none is a hit'}. `}
      {overall}
    </DemoCallout>
  );
}
