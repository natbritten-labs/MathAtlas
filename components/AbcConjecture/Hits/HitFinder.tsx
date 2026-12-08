'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { factor } from '@/lib/abc/factor';
import { grouped } from '@/lib/abc/bigint';
import { HIT_COUNTS } from '@/lib/abc/hit-counts';
import { MAX_SEARCH_N, type Hit } from '@/lib/abc/hits';
import { FactorChips } from '../shared/FactorChips';
import { INK } from '../shared/canvas';
import { useHitSearch } from './useHitSearch';

/**
 * Find every hit with c ≤ N, live, and list them by quality.
 */

const T_MIN = 2;
const T_MAX = Math.log10(MAX_SEARCH_N);
const SHOW = 15;

export function HitFinder() {
  const [t, setT] = useState(4);
  const N = Math.min(MAX_SEARCH_N, Math.round(10 ** t));
  const search = useHitSearch(10_000);
  const sorted = useMemo(() => search.hits.slice().sort((u, v) => v.quality - u.quality), [search.hits]);
  const [picked, setPicked] = useState<Hit | null>(null);
  const shown = picked && search.hits.includes(picked) ? picked : sorted[0] ?? null;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <LabeledSlider label="search every c up to N (log scale)" min={T_MIN} max={T_MAX} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => search.start(N)} disabled={search.running}>
            Search up to {grouped(N)}
          </ActionButton>
          {search.running && <ActionButton onClick={search.stop}>Stop</ActionButton>}
          <div className="h-2 min-w-[120px] flex-1 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${(search.reached / Math.max(1, search.N)) * 100}%` }} />
          </div>
        </div>
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2">q</th>
                <th className="py-1 pr-2">a</th>
                <th className="py-1 pr-2">b</th>
                <th className="py-1 pr-2">c</th>
                <th className="py-1">rad(abc)</th>
              </tr>
            </thead>
            <tbody>
              {sorted.slice(0, SHOW).map((h) => (
                <tr
                  key={`${h.a}-${h.c}`}
                  className={`cursor-pointer border-t border-border hover:bg-muted/50 ${shown === h ? 'bg-primary/10' : ''}`}
                  onClick={() => setPicked(h)}
                >
                  <td className="py-1 pr-2 text-module">{h.quality.toFixed(4)}</td>
                  <td className="py-1 pr-2" style={{ color: INK.a }}>
                    {grouped(h.a)}
                  </td>
                  <td className="py-1 pr-2" style={{ color: INK.b }}>
                    {grouped(h.b)}
                  </td>
                  <td className="py-1 pr-2" style={{ color: INK.c }}>
                    {grouped(h.c)}
                  </td>
                  <td className="py-1" style={{ color: INK.rad }}>
                    {grouped(h.rad)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sorted.length === 0 && <p className="py-4 text-sm text-muted-foreground">Searching…</p>}
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={grouped(search.hits.length)} label={`hits with c ≤ ${grouped(search.reached)}`} tone="emerald" />
            <DemoStat value={sorted[0] ? sorted[0].quality.toFixed(4) : '—'} label="best quality found" />
          </div>
          {shown && <HitCard h={shown} />}
        </div>
      </div>
      <DemoControls>
        <FinderCallout hits={search.hits} reached={search.reached} done={search.done} N={search.N} best={sorted[0]} />
        <DemoNote>
          The search runs through every c and, for each, tries only the a whose radical is small enough to possibly give a hit (see Hunting for Triples).
          It works in slices of a few milliseconds per frame, so the page stays responsive even at two million.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function HitCard({ h }: { h: Hit }) {
  const rows = [
    { name: 'a', v: h.a, colour: INK.a },
    { name: 'b', v: h.b, colour: INK.b },
    { name: 'c', v: h.c, colour: INK.c },
  ];
  return (
    <div className="space-y-1.5 rounded border border-border p-3 text-sm">
      {rows.map((r) => (
        <div key={r.name} className="flex flex-wrap items-center gap-2">
          <span className="w-4 font-mono font-bold" style={{ color: r.colour }}>
            {r.name}
          </span>
          <FactorChips factors={factor(BigInt(r.v)).factors} size="sm" />
        </div>
      ))}
      <div className="font-mono text-xs text-muted-foreground">
        rad(abc) = {grouped(h.rad)}, c/rad = {(h.c / h.rad).toFixed(2)}
      </div>
    </div>
  );
}

function FinderCallout({ hits, reached, done, N, best }: { hits: Hit[]; reached: number; done: boolean; N: number; best?: Hit }) {
  if (!done) {
    return <DemoCallout>Searching… {grouped(hits.length)} hits so far among all c up to {grouped(reached)}.</DemoCallout>;
  }
  const k = Math.round(Math.log10(N));
  const row = 10 ** k === N ? HIT_COUNTS.find((r) => r.exponent === k) : undefined;
  const below = hits.filter((h) => h.c < N).length;
  return (
    <DemoCallout tone="emerald">
      {grouped(hits.length)} hits with c ≤ {grouped(N)}
      {row ? `; ${grouped(below)} with c below 10^${k}, exactly the ${grouped(row.counts[0])} in the published ABC@Home table` : ''}. The best is{' '}
      {best ? `${grouped(best.a)} + ${grouped(best.b)} = ${grouped(best.c)} with quality ${best.quality.toFixed(4)}` : '—'}
      {best && best.c === 4375 ? ': de Weger’s 1 + 2·3⁷ = 5⁴·7, fifth in the all-time table.' : '.'} Hits thin out relative to all triples, but their
      number keeps growing.
    </DemoCallout>
  );
}
