'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import {
  ISOGENY_CLASS_11,
  apTable,
  balanceColumn,
  balanceProduct,
  computeBreakdown,
  formatDistance,
  formatFixed,
  solveForSha,
  type BalanceColumn,
} from '@/lib/bsd/formula-display';
import { useAfterMount } from '../LFunction/shared';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { BalanceScale, type PanWeights } from './BalanceScale';

/**
 * The isogeny balance: 11a1, 11a2 and 11a3 share one L-function (their a_p
 * agree at every prime) but split it differently between the real period,
 * the Tamagawa number and the torsion. Switching curves moves the weights on
 * one pan; changing all three together keeps the beam level throughout,
 * changing them one at a time tips it until the last one is in place.
 */

type Label = (typeof ISOGENY_CLASS_11)[number];
type Mode = 'together' | 'one';

const MOVE_SECONDS = 0.8;
const HOLD_SECONDS = 0.5;
const P_MAX = 100;

interface Move {
  from: PanWeights;
  to: PanWeights;
}

const ENTRIES = ISOGENY_CLASS_11.map(getEntry);

function computeColumns(): Record<Label, BalanceColumn> {
  const out = {} as Record<Label, BalanceColumn>;
  ENTRIES.forEach((e, i) => {
    out[ISOGENY_CLASS_11[i]] = balanceColumn(computeBreakdown(e));
  });
  return out;
}

function weightsOf(c: BalanceColumn): PanWeights {
  return { omega: c.omega, c: c.tamagawaProduct, torsion: c.torsionOrder };
}

/** Geometric interpolation, so the logarithm of each weight moves linearly. */
function lerpLog(a: number, b: number, u: number): number {
  return Math.exp(Math.log(a) * (1 - u) + Math.log(b) * u);
}

function movesBetween(from: PanWeights, to: PanWeights, mode: Mode): Move[] {
  if (mode === 'together') return [{ from, to }];
  const moves: Move[] = [];
  let cur = from;
  for (const key of ['omega', 'c', 'torsion'] as const) {
    if (cur[key] === to[key]) continue;
    const next = { ...cur, [key]: to[key] };
    moves.push({ from: cur, to: next });
    cur = next;
  }
  return moves;
}

export function TheIsogenyBalance() {
  const [selected, setSelected] = useState<Label>('11a1');
  const [mode, setMode] = useState<Mode>('together');
  const columns = useAfterMount(computeColumns, '11a');
  const [weights, setWeights] = useState<PanWeights | null>(null);
  const anim = useRef<{ moves: Move[]; i: number; t: number } | null>(null);
  const [animating, setAnimating] = useState(false);
  const previous = useRef<Label>('11a1');
  const table = useMemo(() => apTable(ENTRIES, P_MAX), []);

  useEffect(() => {
    if (columns && !weights) setWeights(weightsOf(columns[selected]));
  }, [columns, weights, selected]);

  const switchTo = (next: Label, from: Label = previous.current) => {
    setSelected(next);
    previous.current = next;
    if (!columns) return;
    const start = from === next ? weightsOf(columns[next]) : weights ?? weightsOf(columns[from]);
    const moves = movesBetween(start, weightsOf(columns[next]), mode);
    if (moves.length === 0) {
      setWeights(weightsOf(columns[next]));
      return;
    }
    anim.current = { moves, i: 0, t: 0 };
    setAnimating(true);
  };

  useAnimationLoop((dt) => {
    const a = anim.current;
    if (!a) return;
    a.t += dt;
    const m = a.moves[a.i];
    const u0 = Math.min(1, a.t / MOVE_SECONDS);
    const u = u0 * u0 * (3 - 2 * u0);
    setWeights({ omega: lerpLog(m.from.omega, m.to.omega, u), c: lerpLog(m.from.c, m.to.c, u), torsion: lerpLog(m.from.torsion, m.to.torsion, u) });
    if (a.t >= MOVE_SECONDS + HOLD_SECONDS) {
      a.i += 1;
      a.t = 0;
      if (a.i >= a.moves.length) {
        anim.current = null;
        setAnimating(false);
      }
    }
  }, animating);

  const lShared = columns ? columns[selected].lValue : null;
  const left = weights ? balanceProduct(weights.omega, weights.c, weights.torsion) : NaN;
  const settled = !animating && columns !== null;
  const col = columns?.[selected];
  const allBalance = columns ? ISOGENY_CLASS_11.every((l) => Math.abs(columns[l].product - columns[l].lValue) < 1e-10) : false;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Curve"
            options={ISOGENY_CLASS_11.map((l) => ({ value: l, label: l }))}
            value={selected}
            onValueChange={(l) => switchTo(l)}
          />
          <OptionGroup
            aria-label="How the weights change"
            options={[
              { value: 'together' as Mode, label: 'change all pieces together' },
              { value: 'one' as Mode, label: 'one piece at a time' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
          <ActionButton
            onClick={() => {
              const others = ISOGENY_CLASS_11.filter((l) => l !== selected);
              switchTo(others[0]);
            }}
            disabled={!columns || animating}
          >
            Switch curve
          </ActionButton>
        </div>
      </DemoControls>

      <div className="grid gap-4 bg-[#050510] p-4 lg:grid-cols-[1.1fr_1fr]">
        <BalanceScale weights={weights} lValue={lShared} curveLabel={`${selected}: ${getEntry(selected).equation}`} />
        <div className="min-w-0 space-y-3">
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[340px] text-xs tabular-nums text-slate-200">
              <caption className="mb-1 text-left text-xs text-slate-400">The pieces of each curve, computed (select a column with the buttons above)</caption>
              <thead>
                <tr className="text-slate-400">
                  <th className="px-1.5 py-1 text-left font-normal" />
                  {ISOGENY_CLASS_11.map((l) => (
                    <th key={l} className={cn('px-1.5 py-1 text-right font-normal', l === selected && 'text-amber-300')}>
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono">
                {(
                  [
                    ['Ω', INK.period, (c: BalanceColumn) => formatFixed(c.omega, 10)],
                    ['∏c_p', INK.tamagawa, (c: BalanceColumn) => String(c.tamagawaProduct)],
                    ['#tors', INK.torsion, (c: BalanceColumn) => String(c.torsionOrder)],
                    ['Ω · ∏c / tors²', INK.measured, (c: BalanceColumn) => formatFixed(c.product, 10)],
                    ['L(E, 1)', INK.analytic, (c: BalanceColumn) => formatFixed(c.lValue, 10)],
                    ['#Sha = ratio', INK.sha, (c: BalanceColumn) => formatFixed(solveForSha(c.lValue, c.product), 10)],
                  ] as const
                ).map(([name, colour, f]) => (
                  <tr key={name} className="border-t border-slate-800">
                    <td className="whitespace-nowrap px-1.5 py-1 font-sans" style={{ color: colour }}>
                      {name === '∏c_p' ? (
                        <>
                          ∏c<sub>p</sub>
                        </>
                      ) : (
                        name
                      )}
                    </td>
                    {ISOGENY_CLASS_11.map((l) => (
                      <td key={l} className={cn('break-all px-1.5 py-1 text-right', l === selected && 'bg-amber-400/10')}>
                        {columns ? f(columns[l]) : '…'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ApAgreement table={table} />
        </div>
      </div>

      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatFixed(left, 10)} label="first pan: Ω · ∏c_p / tors² (live)" />
          <DemoStat value={lShared === null ? '…' : formatFixed(lShared, 10)} label={`second pan: L(E, 1) from ${selected}’s own point counts`} tone="fuchsia" />
          <DemoStat
            value={lShared === null || !Number.isFinite(left) ? '…' : formatDistance(Math.abs(left - lShared))}
            label={settled ? 'difference between the pans' : 'difference while the weights move'}
            alarming={!settled && Number.isFinite(left) && lShared !== null && Math.abs(left - lShared) > 1e-6}
          />
          <DemoStat value={table.allAgree ? `${table.primes.length} of ${table.primes.length}` : 'no'} label={`primes up to ${P_MAX} where all three a_p agree`} tone="teal" />
        </div>
        {col && settled && (
          <DemoCallout tone="fuchsia">
            {`On ${selected}, Ω = ${formatFixed(col.omega, 6)}, ∏c_p = ${col.tamagawaProduct} and ${col.torsionOrder} torsion point${col.torsionOrder > 1 ? 's' : ''}: Ω · ∏c_p / tors² = ${formatFixed(col.product, 10)}, and L(E, 1) = ${formatFixed(col.lValue, 10)}. `}
            {allBalance
              ? 'All three curves balance to 10⁻¹⁰ with Sha of order 1, each splitting the same number differently: the factor of 5 moves between the period, the Tamagawa number and the torsion.'
              : 'The pans differ by more than 10⁻¹⁰ here, which would need checking.'}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.period}>real period Ω</Key>
          <Key colour={INK.tamagawa}>Tamagawa product</Key>
          <Key colour={INK.torsion}>torsion, squared</Key>
          <Key colour={INK.analytic}>L(E, 1), the analytic side</Key>
        </Legend>
        <DemoNote>
          Each curve’s L(E, 1) is computed from its own point counts; the table of a<sub>p</sub> shows why the three values coincide. The beam tilts with the logarithm of the
          ratio of the pans. At the bad prime 11 (lime) all three have a<sub>11</sub> = 1. Changing all three pieces together moves their logarithms in step, so the product never changes and the beam never moves; one piece at
          a time, it tips until the last piece is in place.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ApAgreement({ table }: { table: { primes: number[]; rows: number[][]; allAgree: boolean } }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="text-[11px] tabular-nums text-slate-200">
        <caption className="mb-1 text-left text-xs text-slate-400">
          a<sub>p</sub> = p + 1 − #E(𝔽<sub>p</sub>) for each curve, primes up to {P_MAX}
        </caption>
        <tbody className="font-mono">
          <tr className="text-slate-400">
            <th className="sticky left-0 bg-[#050510] px-1.5 py-0.5 text-left font-normal">p</th>
            {table.primes.map((p) => (
              <td key={p} className={cn('px-1 py-0.5 text-right', p === 11 && 'text-lime-300')}>
                {p}
              </td>
            ))}
          </tr>
          {table.rows.map((row, i) => (
            <tr key={ISOGENY_CLASS_11[i]} className="border-t border-slate-800">
              <th className="sticky left-0 bg-[#050510] px-1.5 py-0.5 text-left font-normal text-amber-300">{ISOGENY_CLASS_11[i]}</th>
              {row.map((a, j) => {
                const agree = table.rows.every((r) => r[j] === a);
                return (
                  <td key={table.primes[j]} className="px-1 py-0.5 text-right" style={{ color: agree ? INK.modp : INK.sha }}>
                    {a < 0 ? `−${-a}` : a}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
