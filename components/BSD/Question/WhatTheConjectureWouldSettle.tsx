'use client';

import React, { useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { congruentConductor, isSquarefree, rootNumberOfCongruentCurve, tunnellCounts } from '@/lib/bsd/congruent';
import { functionalEquationResidual } from '@/lib/bsd/formula';
import { analyticRank, leadingTaylorCoefficient, lValue } from '@/lib/langlands/lfunction';
import { INK, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { DEFAULT_LIMIT, cachedLData, cachedSearch, shortNumber } from './data';

/**
 * For every squarefree n up to 60: L(E_n, 1) computed from point counts, the root number, Tunnell's
 * counts and whether the search found a triangle. Two routes to the same yes-or-no, A = 2B and
 * L(E_n, 1) = 0, are compared row by row; the conjecture turns either into a proof.
 */

const NS = Array.from({ length: 60 }, (_, i) => i + 1).filter(isSquarefree);
const ZERO = 1e-8;

interface Row {
  n: number;
  w: 1 | -1;
  conductor: number;
  L1: number;
  A: number;
  B: number;
  found: boolean;
}

function computeRow(n: number): Row {
  const data = cachedLData(n);
  const { A, B } = tunnellCounts(n) as { A: number; B: number };
  return {
    n,
    w: rootNumberOfCongruentCurve(n),
    conductor: congruentConductor(n),
    L1: lValue(data, 1),
    A,
    B,
    found: cachedSearch(n, DEFAULT_LIMIT) !== null,
  };
}

const vanishes = (r: Row) => Math.abs(r.L1) < ZERO;
const agree = (r: Row) => (r.A === 2 * r.B) === vanishes(r);
const GROUPS = [1, 2, 3, 5, 6, 7];

function order(rows: Row[], byMod8: boolean): Row[] {
  if (!byMod8) return rows;
  return [...rows].sort((a, b) => GROUPS.indexOf(a.n % 8) - GROUPS.indexOf(b.n % 8) || a.n - b.n);
}

function formatL(r: Row): string {
  if (r.w === -1) return '0 (forced)';
  if (vanishes(r)) return `≈ 0 (${shortNumber(Math.abs(r.L1))})`;
  return r.L1.toFixed(6);
}

export function WhatTheConjectureWouldSettle() {
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(true);
  const [byMod8, setByMod8] = useState(false);
  const [selected, setSelected] = useState(5);
  const cursor = useRef(0);

  const computeSome = (budgetMs: number) => {
    const start = performance.now();
    const added: Row[] = [];
    do {
      if (cursor.current >= NS.length) break;
      added.push(computeRow(NS[cursor.current++]));
    } while (performance.now() - start < budgetMs);
    if (added.length) setRows((old) => [...old, ...added]);
    return cursor.current < NS.length;
  };

  useChunkedLoop(computeSome, running, { budgetMs: 14, onDone: () => setRunning(false) });

  const shown = order(rows, byMod8);
  const done = rows.length === NS.length;
  const agreeing = rows.filter(agree).length;
  const row = rows.find((r) => r.n === selected) ?? null;

  return (
    <DemoFrame>
      <BarChart rows={rows} byMod8={byMod8} selected={selected} onSelect={setSelected} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((r) => !r && !done)}
            onStep={() => computeSome(0)}
            onReset={() => {
              cursor.current = 0;
              setRows([]);
              setRunning(false);
            }}
          />
          <ToggleButton pressed={byMod8} onPressedChange={setByMod8}>
            Sort by n mod 8
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${rows.length} / ${NS.length}`} label="squarefree n ≤ 60 computed" />
          <DemoStat
            value={`${agreeing} / ${rows.length}`}
            tone="fuchsia"
            alarming={agreeing !== rows.length}
            label="rows where A = 2B exactly when L(E_n, 1) = 0"
          />
          <DemoStat value={rows.filter((r) => r.w === -1).length} label="with root number −1 (L(E_n, 1) = 0 forced)" />
          <DemoStat value={rows.filter((r) => vanishes(r) && !r.found).length} label="L(E_n, 1) = 0 but no small triangle found" />
        </div>
        <SelectedReadout row={row} n={selected} />
        <RowTable shown={shown} selected={selected} onSelect={setSelected} />
        <Legend>
          <Key colour={INK.analytic}>
            L(E<sub>n</sub>, 1), computed from point counts
          </Key>
          <Key colour={INK.point}>triangle found</Key>
          <Key colour={INK.chord}>proved not congruent (A ≠ 2B)</Key>
          <Key colour={INK.accent}>A = 2B, no small triangle found</Key>
        </Legend>
        <DemoNote>
          Each L-value is built from the numbers of solutions of y² = x³ − n²x modulo primes, using the conductor and root number
          stated in the table (both confirmed by the functional equation’s residual). “≈ 0” means below 10⁻⁸: a numerical zero, not a
          proof. Tap a bar or a row to choose n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SelectedReadout({ row, n }: { row: Row | null; n: number }) {
  const extra = useMemo(() => {
    if (!row) return null;
    const data = cachedLData(row.n);
    return {
      rank: analyticRank(data),
      leading: leadingTaylorCoefficient(data, analyticRank(data)),
      residual: functionalEquationResidual(data.coefficients, data.conductor, data.rootNumber),
    };
  }, [row]);
  if (!row || !extra) {
    return <DemoCallout tone="fuchsia">n = {n}: not computed yet. Press Play or Step.</DemoCallout>;
  }
  const tunnellYes = row.A === 2 * row.B;
  let story: string;
  if (row.w === -1) {
    story = `${row.n} ≡ ${row.n % 8} mod 8, so the root number is −1 and the functional equation forces L(E_n, 1) = 0. The conjecture then predicts a rational point of infinite order, so a triangle of area ${row.n}.`;
    if (extra.rank === 1) {
      story += ` Here L′(E_n, 1) ≈ ${extra.leading.toFixed(6)} is numerically non-zero, and for order of vanishing 1 Gross–Zagier and Kolyvagin prove the rank is 1: ${row.n} is congruent even without a triangle in hand.`;
    }
  } else if (vanishes(row)) {
    story = `The root number is +1, yet L(E_n, 1) vanishes numerically, to order ${extra.rank} (with root number +1 the order is even). No published theorem turns a zero of order 2 or more into points; the conjecture says the rank is ${extra.rank}, so there is a triangle. The Lean proof of December 2026 covers this case.`;
  } else {
    story = `L(E_n, 1) ≠ 0, so by Coates and Wiles E_n has only finitely many rational points: ${row.n} is not congruent, unconditionally.`;
  }
  if (row.found && vanishes(row)) story += ` The search found a triangle, which proves ${row.n} congruent directly.`;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={row.conductor.toLocaleString('en-GB')} label={`conductor ${row.n % 2 ? '32' : '16'}n²`} />
        <DemoStat value={row.w === 1 ? '+1' : '−1'} label={`root number (n ≡ ${row.n % 8} mod 8)`} />
        <DemoStat value={formatL(row)} tone="fuchsia" label="L(E_n, 1)" />
        <DemoStat value={extra.rank} tone="fuchsia" label="order of vanishing r at s = 1 (numerical)" />
        <DemoStat value={extra.leading.toFixed(6)} tone="fuchsia" label="first non-zero Taylor coefficient, L^{(r)}(E_n, 1)/r!" />
        <DemoStat value={shortNumber(extra.residual)} label="functional-equation residual at this conductor" />
        <DemoStat value={`A = ${row.A}, 2B = ${2 * row.B}`} label={tunnellYes ? 'Tunnell: A = 2B' : 'Tunnell: A ≠ 2B, proved not congruent'} />
        <DemoStat value={row.found ? 'yes' : 'no'} tone={row.found ? 'blue' : 'amber'} label="small triangle found by the search" />
        <DemoStat value={agree(row) ? '✓ agree' : '✗ disagree'} tone="emerald" label="A = 2B and L(E_n, 1) = 0 give the same answer" />
      </div>
      <DemoCallout tone="fuchsia">{story}</DemoCallout>
    </div>
  );
}

function RowTable({ shown, selected, onSelect }: { shown: Row[]; selected: number; onSelect: (n: number) => void }) {
  return (
    <div className="relative max-h-72 overflow-auto rounded-lg border">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead className="sticky top-0 bg-card text-muted-foreground">
          <tr>
            <th className="px-2 py-1 font-normal">n</th>
            <th className="px-2 py-1 font-normal">n mod 8</th>
            <th className="px-2 py-1 font-normal">root number</th>
            <th className="px-2 py-1 font-normal">
              L(E<sub>n</sub>, 1)
            </th>
            <th className="px-2 py-1 font-normal">A</th>
            <th className="px-2 py-1 font-normal">2B</th>
            <th className="px-2 py-1 font-normal">triangle found</th>
            <th className="px-2 py-1 font-normal">routes agree</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {shown.map((r) => (
            <tr
              key={r.n}
              onClick={() => onSelect(r.n)}
              className={cn('cursor-pointer border-t hover:bg-muted/50', r.n === selected && 'bg-amber-500/15')}
            >
              <td className="px-2 py-1">
                <button type="button" className="underline-offset-2 hover:underline" onClick={() => onSelect(r.n)}>
                  {r.n}
                </button>
              </td>
              <td className="px-2 py-1">{r.n % 8}</td>
              <td className="px-2 py-1">{r.w === 1 ? '+1' : '−1'}</td>
              <td className="px-2 py-1 text-fuchsia-700 dark:text-fuchsia-300">{formatL(r)}</td>
              <td className="px-2 py-1">{r.A}</td>
              <td className="px-2 py-1">{2 * r.B}</td>
              <td className="px-2 py-1 font-sans">{r.found ? 'yes' : r.A === 2 * r.B ? 'not yet' : 'none exists'}</td>
              <td className="px-2 py-1">{agree(r) ? '✓' : '✗'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const MAX_L = 4;

/** Bars of L(E_n, 1), with a status dot under each: the two routes side by side. */
function BarChart({
  rows,
  byMod8,
  selected,
  onSelect,
}: {
  rows: Row[];
  byMod8: boolean;
  selected: number;
  onSelect: (n: number) => void;
}) {
  // Slots for every n, so bars keep their places while rows fill in.
  const slots = useMemo(() => (byMod8 ? [...NS].sort((a, b) => GROUPS.indexOf(a % 8) - GROUPS.indexOf(b % 8) || a - b) : NS), [byMod8]);
  const layout = useRef<{ left: number; slot: number } | null>(null);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 40;
      const right = 10;
      const top = byMod8 ? 34 : 18;
      const bottom = 46;
      const plotH = height - top - bottom;
      const groupGap = byMod8 ? 6 : 0;
      const gaps = byMod8 ? GROUPS.length - 1 : 0;
      const slot = (width - left - right - gaps * groupGap) / slots.length;
      layout.current = { left, slot };
      const yOf = (v: number) => top + plotH * (1 - Math.min(MAX_L, Math.max(0, v)) / MAX_L);
      const baseY = yOf(0);

      // Axis and gridlines.
      ctx.save();
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let v = 1; v <= MAX_L; v++) {
        ctx.beginPath();
        ctx.moveTo(left, yOf(v));
        ctx.lineTo(width - right, yOf(v));
        ctx.stroke();
        label(ctx, String(v), left - 8, yOf(v), INK.muted, 'right');
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(left, baseY);
      ctx.lineTo(width - right, baseY);
      ctx.stroke();
      ctx.restore();
      label(ctx, '0', left - 8, baseY, INK.muted, 'right');
      label(ctx, 'L(E_n, 1)', left + 4, 10, INK.analytic, 'left');

      const byN = new Map(rows.map((r) => [r.n, r]));
      let x = left;
      let prevGroup = slots.length ? slots[0] % 8 : 0;
      let groupStart = left;
      const groupMarks: { from: number; to: number; g: number }[] = [];
      slots.forEach((n, i) => {
        if (byMod8 && n % 8 !== prevGroup) {
          groupMarks.push({ from: groupStart, to: x, g: prevGroup });
          x += groupGap;
          groupStart = x;
          prevGroup = n % 8;
        }
        const cx = x + slot / 2;
        const r = byN.get(n);
        const barW = Math.max(2, slot * 0.66);
        if (r) {
          if (vanishes(r)) {
            ctx.save();
            ctx.strokeStyle = INK.analytic;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, baseY, Math.min(5, slot * 0.38), 0, 2 * Math.PI);
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.fillStyle = INK.analytic;
            ctx.fillRect(cx - barW / 2, yOf(r.L1), barW, baseY - yOf(r.L1));
          }
          const dot = r.found ? INK.point : r.A === 2 * r.B ? INK.accent : INK.chord;
          ctx.fillStyle = dot;
          ctx.beginPath();
          ctx.arc(cx, baseY + 12, Math.min(4, slot * 0.35), 0, 2 * Math.PI);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.15)';
          ctx.fillRect(cx - barW / 2, baseY - 3, barW, 3);
        }
        if (n === selected) {
          ctx.save();
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 0.5, top - 4, slot - 1, baseY - top + 22);
          ctx.restore();
        }
        const showLabel = slot >= 17 || n === selected || (slot >= 9 && i % 3 === 0);
        if (showLabel) label(ctx, String(n), cx, baseY + 28, n === selected ? INK.accent : INK.muted, 'center', '10px system-ui, sans-serif');
        x += slot;
      });
      if (byMod8) {
        groupMarks.push({ from: groupStart, to: x, g: prevGroup });
        for (const m of groupMarks) {
          const forced = m.g >= 5;
          if (forced) {
            ctx.fillStyle = 'rgba(232, 121, 249, 0.07)';
            ctx.fillRect(m.from, top - 6, m.to - m.from, baseY - top + 6);
          }
          label(ctx, `≡ ${m.g}`, (m.from + m.to) / 2, 24, forced ? INK.analytic : INK.text, 'center', '11px system-ui, sans-serif');
        }
        label(ctx, 'root number −1 →', width - right, height - 8, INK.analytic, 'right', '10px system-ui, sans-serif');
      }
      if (rows.length === 0) label(ctx, 'press Play to compute', width / 2, top + plotH / 2, INK.muted, 'center');
    },
    [rows, slots, byMod8, selected],
  );

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const l = layout.current;
    if (!l) return;
    const [px] = pointerPos(e);
    // Walk the slots with the same gaps as the drawing.
    let x = l.left;
    let prev = slots[0] % 8;
    for (const n of slots) {
      if (byMod8 && n % 8 !== prev) {
        x += 6;
        prev = n % 8;
      }
      if (px >= x && px < x + l.slot) {
        onSelect(n);
        return;
      }
      x += l.slot;
    }
  };

  return (
    <canvas
      ref={ref}
      onClick={onClick}
      className="h-[280px] w-full cursor-pointer"
      aria-label="Bars of L(E_n, 1) for each squarefree n up to 60: a ring on the axis where it is zero, and a dot below for whether a triangle was found. Tap a bar to choose n."
    />
  );
}
