'use client';

import React, { useMemo, useState } from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { exampleById } from '@/lib/skolem/data';
import { type DominantKind, DOMINANT_EXAMPLES, analyseDominant, randomRecurrence, zerosBelow } from '@/lib/skolem/dominant';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { formatInit, formatRecurrence, grouped, num } from '../shared/format';

/**
 * Threshold against last zero for a row of recurrences: the presets, then random ones. For a single
 * real dominant root the threshold always comes after the last zero, and an exact search below it
 * settles the question.
 */

interface Row {
  key: string;
  label: string;
  coeffs: number[];
  init: number[];
  kind: DominantKind;
  rho: number;
  N: number | null;
  zeros: number[];
  complete: boolean;
}

function analyse(key: string, labelText: string, coeffs: number[], init: number[]): Row {
  const rec = makeRecurrence(coeffs, init);
  const a = analyseDominant(rec);
  const below = a.threshold !== null ? zerosBelow(rec, a.threshold) : null;
  return {
    key,
    label: labelText,
    coeffs,
    init,
    kind: a.kind,
    rho: a.rho,
    N: a.threshold,
    zeros: below?.zeros ?? [],
    complete: below !== null && below.searched >= (a.threshold ?? 0) && below.unconfirmed.length === 0,
  };
}

const KIND_LABEL: Record<DominantKind, string> = {
  zero: 'zero sequence',
  'root-at-zero': 'root at 0',
  'single-real': 'one real root',
  'conjugate-pair': 'complex pair',
  crowded: 'tie',
};

function startingRows(): Row[] {
  const rows: Row[] = [];
  for (const id of ['fibonacci', 'tribonacci', 'lucas']) {
    const e = exampleById(id);
    rows.push(analyse(id, e.label, [...e.coeffs], [...e.init]));
  }
  for (const e of DOMINANT_EXAMPLES) rows.push(analyse(e.id, e.label, [...e.coeffs], [...e.init]));
  const b = exampleById('berstel');
  rows.push(analyse('berstel', b.label, [...b.coeffs], [...b.init]));
  return rows;
}

export function ThresholdRace() {
  const initial = useMemo(startingRows, []);
  const [extra, setExtra] = useState<Row[]>([]);
  const [draws, setDraws] = useState(0);
  const rows = [...initial, ...extra];
  const decided = rows.filter((r) => r.kind === 'single-real' && r.N !== null);
  const undecided = rows.filter((r) => r.kind !== 'single-real');

  const draw = () => {
    const next: Row[] = [];
    let guard = 0;
    while (next.length < 6 && guard++ < 200) {
      const { coeffs, init } = randomRecurrence(Math.random);
      const row = analyse(`r${draws}-${guard}`, 'random', coeffs, init);
      if (row.kind === 'zero' || row.kind === 'root-at-zero') continue;
      next.push(row);
    }
    setDraws((d) => d + 1);
    setExtra((old) => [...next, ...old].slice(0, 30));
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const pts = decided.map((r) => ({ last: r.zeros.length ? r.zeros[r.zeros.length - 1] : -1, N: r.N as number }));
      const maxV = Math.max(16, ...pts.map((p) => Math.min(p.N, 200)));
      const plot = makePlot(width, height, [-2, maxV * 1.05], [0, maxV * 1.05], { left: 44, right: 12, top: 12, bottom: 38 });
      const ticks = [0, Math.round(maxV / 4), Math.round(maxV / 2), Math.round((3 * maxV) / 4), Math.round(maxV)];
      drawAxes(ctx, plot, ticks, ticks, { xLabel: 'last zero (−1: none)', yLabel: 'threshold N' });
      drawCurve(
        ctx,
        plot,
        [
          [-2, -1],
          [maxV * 1.05, maxV * 1.05 + 1],
        ],
        INK.proved,
        1.5,
        [6, 4]
      );
      label(ctx, 'N = last zero + 1', plot.x(maxV * 0.55), plot.y(maxV * 0.55 + 1) - 12, INK.proved, 'right');
      for (const p of pts) {
        const y = Math.min(p.N, maxV * 1.04);
        disc(ctx, plot.x(p.last), plot.y(y), 4, p.N > maxV ? INK.open : INK.dominant);
      }
    },
    [decided]
  );

  const gaps = decided.filter((r) => r.zeros.length).map((r) => (r.N as number) - r.zeros[r.zeros.length - 1]);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <div className="min-w-0 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-medium">sequence</th>
                <th className="py-1 pr-2 font-medium">dominant</th>
                <th className="py-1 pr-2 font-medium">ratio</th>
                <th className="py-1 pr-2 font-medium">threshold N</th>
                <th className="py-1 font-medium">zeros below N</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-border/60 align-top">
                  <td className="py-1 pr-2">
                    <div className="font-sans text-foreground">{r.label}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {formatRecurrence(r.coeffs)}; {formatInit(r.init)}
                    </div>
                  </td>
                  <td className={r.kind === 'single-real' ? 'py-1 pr-2 text-sky-600 dark:text-sky-400' : 'py-1 pr-2 text-violet-600 dark:text-violet-400'}>
                    {KIND_LABEL[r.kind]}
                  </td>
                  <td className="py-1 pr-2">{r.rho > 0 ? num(r.rho, 3) : '–'}</td>
                  <td className="py-1 pr-2 text-emerald-600 dark:text-emerald-400">{r.N !== null ? grouped(r.N) : r.kind === 'single-real' ? '> 10¹²' : 'none'}</td>
                  <td className="py-1 text-rose-600 dark:text-rose-400">
                    {r.N !== null ? (r.zeros.join(', ') || 'none') + (r.complete ? '' : ' …') : <span className="text-muted-foreground">not decided this way</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-3">
          <canvas ref={ref} className="h-[240px] w-full rounded" role="img" aria-label="Each decided sequence as a dot: its last zero against its threshold, all above the line N = last zero + 1" />
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={decided.length} label="decided by a threshold" tone="emerald" />
            <DemoStat value={undecided.length} label="ties: not covered here" tone="violet" />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={draw}>
            Draw six random recurrences
          </ActionButton>
          {extra.length > 0 && <ActionButton onClick={() => setExtra([])}>Clear random rows</ActionButton>}
        </div>
        <Legend>
          <Key colour={INK.dominant}>a sequence with one real dominant root (violet if N is off the chart)</Key>
          <Key colour={INK.proved} dashed>
            the line N = last zero + 1, the best a threshold can do
          </Key>
        </Legend>
        <RaceCallout draws={draws} gaps={gaps} undecided={undecided.length} total={rows.length} />
        <DemoNote>
          Random rows have order 2 to 4 and coefficients and starting values from −3 to 3. Each threshold comes from the bounds of the first demo, evaluated in floating point with a safety margin; the zeros below
          it come from an exact modular search, so for those rows the list is complete (a trailing … marks a search cut short at 200,000 terms).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RaceCallout({ draws, gaps, undecided, total }: { draws: number; gaps: number[]; undecided: number; total: number }) {
  const tight = gaps.filter((g) => g === 1).length;
  if (draws === 0) {
    return (
      <DemoCallout tone="emerald">
        Every dot sits above the dashed line: the threshold always comes after the last zero, as it must, and often immediately after it. Draw random recurrences to
        test it on sequences nobody chose.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone={undecided ? 'violet' : 'emerald'}>
      Of {total} sequences, {total - undecided} have one real root strictly largest and are decided by a threshold; for {tight} of the {gaps.length} with zeros, N is
      exactly one past the last zero. The other {undecided} have a tie at the top, usually a complex pair, and the threshold method says nothing about them. That
      case needs a lower bound for how close nθ + φ can come to an odd multiple of π/2: see{' '}
      <ModuleLink href="/skolem-problem/orders-up-to-four">
        Orders Up to Four
      </ModuleLink>
      .
    </DemoCallout>
  );
}
