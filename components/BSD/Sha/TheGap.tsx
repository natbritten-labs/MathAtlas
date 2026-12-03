'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { getEntry, type CatalogueEntry } from '@/lib/bsd/catalogue';
import { bsdTerms, nearestSquare } from '@/lib/bsd/formula';
import { shaTorsionDimensions, toTwoIsogenyForm, twoIsogenyDescent } from '@/lib/bsd/descent';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { BlockRow, type BlockSegment } from './RankBlocks';

/**
 * The gap, curve by curve: the rank from the points, plus the "phantom
 * generators" an ℓ-descent would see in Sha[ℓ], whose size comes from the order
 * of Sha the formula predicts. For 210e8, which has a point of order 2, the
 * descent via 2-isogeny is also run live.
 */

const LABELS = ['11a1', '37a1', '389a1', '5077a1', '571a1', '182b3', '210e8'];
const CURVES: CatalogueEntry[] = LABELS.map(getEntry);
const SECONDS_PER_CURVE = 0.18;

interface Computed {
  analyticRank: number;
  sha: number;
}

type Ell = 2 | 3;

function segmentsFor(entry: CatalogueEntry, c: Computed | undefined, ell: Ell): BlockSegment[] {
  const segs: BlockSegment[] = [{ count: entry.generators.length, colour: INK.generator, label: 'independent points (generators)' }];
  if (!c) return segs;
  const dims = shaTorsionDimensions(nearestSquare(c.sha).square, ell);
  if (!dims) return segs;
  const lo = Math.min(...dims);
  const hi = Math.max(...dims);
  segs.push({ count: lo, colour: INK.sha, phantom: true, label: `phantom generators from Sha[${ell}]` });
  if (hi > lo) segs.push({ count: hi - lo, colour: INK.muted, phantom: true, label: 'more, if Sha’s structure is the other one allowed' });
  return segs;
}

function format(x: number, digits: number): string {
  return Number.isFinite(x) ? x.toFixed(digits) : '—';
}

export function TheGap() {
  const [computed, setComputed] = useState<Record<string, Computed>>({});
  const [running, setRunning] = useState(false);
  const [ell, setEll] = useState<Ell>(2);
  const [selected, setSelected] = useState('571a1');
  const [descent210, setDescent210] = useState<{ lower: number; upper: number } | null>(null);
  const [clock, setClock] = useState(0);

  useEffect(() => setRunning(true), []);

  useAnimationLoop((dt) => {
    const t = clock + dt;
    if (t < SECONDS_PER_CURVE) {
      setClock(t);
      return;
    }
    setClock(0);
    const next = CURVES.find((c) => !computed[c.label]);
    if (!next) {
      setRunning(false);
      return;
    }
    const terms = bsdTerms(next);
    setComputed((old) => ({ ...old, [next.label]: { analyticRank: terms.analyticRank, sha: terms.shaAnalytic } }));
    if (next.label === '210e8') {
      const form = toTwoIsogenyForm(next.curve);
      const D = form ? twoIsogenyDescent(form) : null;
      if (D) setDescent210({ lower: D.lower, upper: D.upper });
    }
  }, running);

  const entry = getEntry(selected);
  const c = computed[selected];
  const dims = c ? shaTorsionDimensions(nearestSquare(c.sha).square, ell) : null;
  const allDone = CURVES.every((x) => computed[x.label]);

  return (
    <DemoFrame>
      <div className="space-y-3 bg-[#050510] p-4">
        <div className="text-xs text-slate-400">
          Each row: the rank from the points, plus the elements of Sha that an {ell}-descent cannot tell apart from points. Together they are what the descent sees.
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] text-xs tabular-nums text-slate-200">
            <thead>
              <tr className="text-left text-slate-400">
                <th className="px-1.5 py-1 font-normal">curve</th>
                <th className="px-1.5 py-1 text-center font-normal" style={{ color: INK.generator }}>
                  rank (points)
                </th>
                <th className="px-1.5 py-1 text-center font-normal" style={{ color: INK.analytic }}>
                  analytic rank
                </th>
                <th className="px-1.5 py-1 text-right font-normal" style={{ color: INK.sha }}>
                  #Sha predicted
                </th>
                <th className="px-1.5 py-1 font-normal">what a {ell}-descent sees</th>
              </tr>
            </thead>
            <tbody>
              {CURVES.map((e) => {
                const r = computed[e.label];
                const isSel = selected === e.label;
                return (
                  <tr
                    key={e.label}
                    onClick={() => setSelected(e.label)}
                    aria-selected={isSel}
                    className={cn('cursor-pointer border-t border-slate-800', isSel && 'outline outline-1 outline-amber-400', e.sha > 1 && 'bg-red-500/10')}
                  >
                    <td className="px-1.5 py-1 font-mono" style={{ color: e.sha > 1 ? INK.sha : undefined }}>
                      {e.label}
                    </td>
                    <td className="px-1.5 py-1 text-center font-mono">{e.generators.length}</td>
                    <td className="px-1.5 py-1 text-center font-mono">{r ? r.analyticRank : '·'}</td>
                    <td className="px-1.5 py-1 text-right font-mono font-bold" style={{ color: r && e.sha > 1 ? INK.sha : undefined }}>
                      {r ? format(r.sha, 6) : running ? 'computing…' : '·'}
                    </td>
                    <td className="px-1.5 py-1">
                      <MiniBlocks segments={segmentsFor(e, r, ell)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="rounded-lg border border-slate-800 p-3">
          <div className="mb-2 text-xs text-slate-300">
            <span className="font-mono">{entry.label}</span>: <span className="font-mono" style={{ color: INK.curve }}>{entry.equation}</span>
          </div>
          <BlockRow
            segments={segmentsFor(entry, c, ell)}
            caption={
              c ? (
                <span>
                  {entry.generators.length} from points{dims ? ` + ${dims.length > 1 ? dims.join(' or ') : dims[0]} from Sha[${ell}]` : ''} ={' '}
                  {dims ? (dims.length > 1 ? dims.map((d) => d + entry.generators.length).join(' or ') : dims[0] + entry.generators.length) : '—'} blocks
                </span>
              ) : (
                'computing…'
              )
            }
          />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Descent"
          options={[
            { value: 2 as Ell, label: '2-descent' },
            { value: 3 as Ell, label: '3-descent' },
          ]}
          value={ell}
          onValueChange={setEll}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={entry.generators.length} label={`rank of ${entry.label} from its points`} tone="emerald" />
          <DemoStat value={c ? c.analyticRank : '—'} label="analytic rank, computed" tone="fuchsia" />
          <DemoStat value={c ? format(c.sha, 8) : '—'} label="#Sha the formula predicts" tone="rose" />
        </div>
        {c && <SelectedNote entry={entry} sha={nearestSquare(c.sha).square} ell={ell} dims={dims} descent210={descent210} analyticRank={c.analyticRank} />}
        {allDone && (
          <DemoCallout tone="rose">
            Wherever Sha is predicted to be 1, a descent sees exactly the rank. Where it is not, an ℓ-descent sees more than the rank whenever ℓ divides the order
            of Sha, and for these rank-0 curves no amount of searching for points closes the gap.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.generator}>a generator of the rational points</Key>
          <Key colour={INK.sha} dashed>
            a phantom generator: an element of Sha[ℓ]
          </Key>
          <Key colour={INK.muted} dashed>
            possible further phantoms
          </Key>
        </Legend>
        <DemoNote>
          The order of Sha here is the analytic order, solved for from the formula with every other term computed, so the phantom blocks are what the conjecture
          predicts. The blocks count the rank part only: a descent also sees the points of order ℓ, which are left out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function MiniBlocks({ segments }: { segments: BlockSegment[] }) {
  return (
    <div className="flex flex-wrap gap-1" aria-hidden>
      {segments.flatMap((s, i) =>
        Array.from({ length: s.count }, (_, j) => (
          <span
            key={`${i}-${j}`}
            className="inline-block h-3.5 w-3.5 rounded-sm"
            style={s.phantom ? { border: `1.5px dashed ${s.colour}` } : { background: s.colour }}
          />
        )),
      )}
    </div>
  );
}

function SelectedNote({
  entry,
  sha,
  ell,
  dims,
  descent210,
  analyticRank,
}: {
  analyticRank: number;
  entry: CatalogueEntry;
  sha: number;
  ell: Ell;
  dims: number[] | null;
  descent210: { lower: number; upper: number } | null;
}) {
  if (sha === 1) {
    return (
      <DemoCallout tone="emerald">
        The formula gives #Sha = 1 for {entry.label}: nothing hides from the descent, which sees exactly the rank, {entry.generators.length}.
        {entry.generators.length >= 2 ? ' (For rank 2 or more this is a prediction: not even the finiteness of Sha is proved for any such curve.)' : ''}
      </DemoCallout>
    );
  }
  const structure = sha === 4 ? '(ℤ/2)²' : sha === 9 ? '(ℤ/3)²' : sha === 16 ? '(ℤ/4)² or (ℤ/2)⁴' : null;
  return (
    <DemoCallout tone="rose">
      The formula predicts #Sha = {sha} for {entry.label}, rank {entry.generators.length}. Cassels’s pairing makes a finite Sha a square A × A
      {structure ? `, so Sha would be ${structure}` : ''}, and an {ell}-descent would then overestimate the rank by{' '}
      {dims ? (dims.length > 1 ? dims.join(' or ') : dims[0]) : '—'}.
      {entry.label === '571a1' && ' 571a1 has no point of order 2, so the descent of the previous demo does not apply to it: here its Sha shows only through the formula.'}
      {entry.label === '210e8' &&
        (descent210
          ? ` 210e8 has a point of order 2, so the descent via 2-isogeny runs on it (computed now): the Selmer groups allow rank ${descent210.upper}, the points found give ${descent210.lower}, and the analytic rank is ${analyticRank}. The surplus of ${descent210.upper - analyticRank} is Sha at work, in 210e8 or in the curve 2-isogenous to it.`
          : ' 210e8 has a point of order 2; its descent via 2-isogeny is computing…')}
      {entry.label === '182b3' && ell === 2 && ' Its Sha has odd order, so a 2-descent sees nothing extra: switch to 3-descent.'}
    </DemoCallout>
  );
}
