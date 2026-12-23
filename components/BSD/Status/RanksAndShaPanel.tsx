'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { DemoCallout, DemoStat } from '@/components/shared/DemoControls';
import { CATALOGUE } from '@/lib/bsd/catalogue';
import { bsdTerms, nearestSquare } from '@/lib/bsd/formula';
import { independenceCheck } from '@/lib/bsd/point-search';
import { curveKnowledge } from '@/lib/bsd/status';
import { INK } from '../shared/canvas';
import { num, useAfterMount } from '../LFunction/shared';
import { ProvedMark } from './shared';

/**
 * Ranks and Sha, before and after the December 2026 Lean proof, for every catalogue curve: the independent points found
 * (checked by the height determinant), the order of vanishing and the order of Sha computed from the
 * formula, what published theorems prove, and what the Lean proof adds.
 */

interface Row {
  label: string;
  points: number;
  independent: boolean;
  normalised: number;
  analyticRank: number;
  sha: number;
  squareDistance: number;
}

function computeRows(): Row[] {
  return CATALOGUE.map((e) => {
    const check = independenceCheck(e.curve, e.generators);
    const t = bsdTerms(e);
    return {
      label: e.label,
      points: e.generators.length,
      independent: check.independent,
      normalised: check.normalised,
      analyticRank: t.analyticRank,
      sha: t.shaAnalytic,
      squareDistance: nearestSquare(t.shaAnalytic).error,
    };
  });
}

export function RanksAndShaPanel() {
  const rows = useAfterMount(computeRows, 'catalogue');
  const [selected, setSelected] = useState('5077a1');
  const entry = CATALOGUE.find((e) => e.label === selected)!;
  const known = curveKnowledge(entry);
  const row = rows?.find((r) => r.label === selected);
  const gainers = CATALOGUE.filter((e) => !curveKnowledge(e)?.proved.sha);

  return (
    <div className="space-y-4">
      <div className="relative max-h-[380px] overflow-auto rounded-lg border border-slate-700" style={{ background: INK.background }}>
        <table className="w-full min-w-[640px] text-xs tabular-nums text-slate-200">
          <caption className="p-2 text-left text-xs text-slate-400">Every column after the curve computed live; select a row for the details</caption>
          <thead className="sticky top-0" style={{ background: INK.background }}>
            <tr className="text-left text-slate-400">
              <th className="px-2 py-1 font-normal">curve</th>
              <th className="px-2 py-1 text-center font-normal" style={{ color: INK.generator }}>
                independent points
              </th>
              <th className="px-2 py-1 text-center font-normal" style={{ color: INK.analytic }}>
                order of vanishing
              </th>
              <th className="px-2 py-1 text-right font-normal" style={{ color: INK.sha }}>
                Sha from the formula
              </th>
              <th className="px-2 py-1 font-normal">Sha finite</th>
              <th className="px-2 py-1 font-normal">formula</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {CATALOGUE.map((e) => {
              const r = rows?.find((x) => x.label === e.label);
              const k = curveKnowledge(e);
              const isSel = e.label === selected;
              return (
                <tr
                  key={e.label}
                  onClick={() => setSelected(e.label)}
                  aria-selected={isSel}
                  className={cn('cursor-pointer border-t border-slate-800', isSel && 'outline outline-1 outline-amber-400', k && !k.proved.sha && 'bg-violet-400/10')}
                >
                  <td className="px-2 py-1">{e.label}</td>
                  <td className="px-2 py-1 text-center">{r ? `${r.points}${r.independent ? '' : ' (dependent?)'}` : '·'}</td>
                  <td className="px-2 py-1 text-center">{r ? r.analyticRank : '·'}</td>
                  <td className="px-2 py-1 text-right">{r ? num(r.sha, 8) : '·'}</td>
                  <td className="px-2 py-1 font-sans">{k ? <ProvedMark proved={k.proved.sha} lean={k.lean?.sha} /> : '—'}</td>
                  <td className="px-2 py-1 font-sans">{k ? <ProvedMark proved={k.proved.formula} numerical={!k.proved.formula} /> : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows === null && <p className="p-2 text-xs text-slate-400">computing every curve…</p>}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={rows ? rows.filter((r) => r.points === r.analyticRank).length + ' / ' + rows.length : '—'} label="curves where points found = order of vanishing" tone="emerald" />
        <DemoStat value={gainers.length} label="curves whose Sha is finite only by the Lean proof" tone="violet" />
        <DemoStat value={rows ? num(Math.max(...rows.map((r) => r.squareDistance)), 2) : '—'} label="largest distance of Sha from a square" tone="rose" />
        <DemoStat value={row ? num(row.normalised, 4) : '—'} label={`${selected}: normalised height determinant (0 would mean dependent)`} />
      </div>

      {known && (
        <div className="grid gap-3 md:grid-cols-2">
          <DemoCallout>
            <strong>{selected}, what is known.</strong> {known.rank} Sha: {known.sha} Formula: {known.formula}
          </DemoCallout>
          <DemoCallout tone="amber">
            <strong>What the Lean proof adds.</strong>{' '}
            {known.proved.sha
              ? `Nothing new for ${selected}: its rank, the finiteness of its Sha and its formula were already theorems. The Lean proof extends the first two to every curve, and leaves the formula open in general.`
              : `Sha of ${selected} is finite, and the order of vanishing is its rank, ${entry.rank}, by a general proof rather than by computation. What it does not give is the order of Sha: that it is ${row ? Math.round(row.sha) : entry.sha}${row ? ` (the formula gives ${num(row.sha, 10)})` : ''} still rests on the full formula, which is open.`}
          </DemoCallout>
        </div>
      )}
      <DemoCallout tone="amber">
        <strong>The rank becomes computable.</strong> Searching for points gives a lower bound for the rank and descents give upper bounds, and the elements of Sha are
        exactly what keeps the two apart. If Sha is finite, descents of higher and higher order eventually meet the points found, so the procedure stops with the rank for
        every curve. Published theorems guarantee that only when L vanishes at most once at s = 1; the Lean proof of December 2026 guarantees it always. For the curves of rank 2,
        3 and 4 here the bounds happened to meet early.
      </DemoCallout>
    </div>
  );
}
