'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { INK, SERIES } from '@/components/SetTheory/shared/canvas';
import { binomial, formatBig } from '@/lib/set-theory/counting';
import { formatSet, fromMembers, has, isSubset, members, size, type Mask } from '@/lib/set-theory/finite';
import { inOut, subsetLattice } from '@/lib/set-theory/membership';

const NAMES = ['a', 'b', 'c', 'd', 'e'];
const W = 760;
const LEFT = 92;
const ROW_H = 74;
const TOP = 46;
const BOTTOM = 44;
const NODE_H = 22;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => String(k).split('').map((d) => SUPERSCRIPT[Number(d)]).join('');

/** Which element an edge s → t adds (t has exactly one more member than s). */
const added = (s: Mask, t: Mask) => Math.round(Math.log2(t ^ s));

/**
 * Demo 3, "All the subsets": every subset of the reader’s set, in rows by size, joined by "add one element"
 * edges (the Hasse diagram of the power set). Each subset is a row of small discs, one per element, filled
 * when the element is in: its bit string. Hover or tap a subset to follow it.
 */
export function AllTheSubsets() {
  const [chosen, setChosen] = useState<Mask>(fromMembers([0, 1, 2, 3]));
  const [selected, setSelected] = useState<Mask>(fromMembers([0, 2]));
  const [hover, setHover] = useState<Mask | null>(null);

  const elems = members(chosen);
  const n = elems.length;
  const lattice = useMemo(() => subsetLattice(chosen), [chosen]);
  const sel = selected & chosen;
  const focus = hover !== null && isSubset(hover, chosen) ? hover : sel;

  const nodeW = Math.max(28, n * 11 + 12);
  const H = TOP + n * ROW_H + NODE_H + BOTTOM;
  const pos = useMemo(() => {
    const m = new Map<Mask, { x: number; y: number }>();
    lattice.rows.forEach((row, k) =>
      row.forEach((s, j) => m.set(s, { x: LEFT + ((W - LEFT - 12) * (j + 0.5)) / row.length, y: TOP + (n - k) * ROW_H + NODE_H / 2 })),
    );
    return m;
  }, [lattice, n]);

  const toggle = (i: number) => setChosen((c) => c ^ (1 << i));
  const flags = inOut(focus, chosen);
  const rowCounts = lattice.rows.map((_, k) => binomial(n, k));
  const total = rowCounts.reduce((s, c) => s + c, BigInt(0));
  const name = (s: Mask) => formatSet(s, NAMES);

  return (
    <DemoFrame>
      <div className="overflow-x-auto" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[560px]" role="group" aria-label={`The ${formatBig(total)} subsets of ${name(chosen)}, by size`}>
          {/* Row labels: the size of the subsets and how many there are. */}
          {lattice.rows.map((row, k) => {
            const y = TOP + (n - k) * ROW_H + NODE_H / 2;
            return (
              <g key={`row-${k}`}>
                <text x={14} y={y - 2} fontSize={20} fontWeight={700} fill={INK.result} fontFamily="ui-monospace, monospace">
                  {formatBig(rowCounts[k])}
                </text>
                <text x={14} y={y + 14} fontSize={11} fill={INK.muted}>
                  {`size ${k}`}
                </text>
                <line x1={LEFT - 10} x2={W - 6} y1={y} y2={y} stroke="rgba(148, 163, 184, 0.06)" />
                <title>{`${row.length} subsets with ${k} members`}</title>
              </g>
            );
          })}

          {/* Edges: add one element. Those at the focused subset take the colour of the element they add or remove. */}
          {lattice.edges.map(([s, t]) => {
            const a = pos.get(s)!;
            const b = pos.get(t)!;
            const touch = s === focus || t === focus;
            const inside = isSubset(t, focus);
            return (
              <line
                key={`${s}-${t}`}
                x1={a.x}
                y1={a.y - NODE_H / 2}
                x2={b.x}
                y2={b.y + NODE_H / 2}
                stroke={touch ? SERIES[added(s, t)] : inside ? INK.resultSoft : INK.order}
                strokeOpacity={touch ? 1 : inside ? 1 : 0.28}
                strokeWidth={touch ? 2.6 : 1.1}
              />
            );
          })}

          {/* The subsets. */}
          {lattice.rows.flat().map((s) => {
            const p = pos.get(s)!;
            const isFocus = s === focus;
            const below = isSubset(s, focus);
            const label = `${name(s)}: ${elems.map((i) => `${NAMES[i]} ${has(s, i) ? 'in' : 'out'}`).join(', ') || 'no elements'}`;
            return (
              <g
                key={s}
                transform={`translate(${p.x} ${p.y})`}
                role="button"
                tabIndex={0}
                aria-label={label}
                aria-pressed={s === sel}
                className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-yellow-300"
                onClick={() => setSelected(s)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelected(s);
                  }
                }}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(s)}
                onPointerLeave={() => setHover(null)}
              >
                <rect
                  x={-nodeW / 2}
                  y={-NODE_H / 2}
                  width={nodeW}
                  height={NODE_H}
                  rx={NODE_H / 2}
                  fill={isFocus ? INK.resultSoft : below ? 'rgba(96, 165, 250, 0.14)' : INK.panel}
                  stroke={isFocus ? INK.result : below ? 'rgba(96, 165, 250, 0.6)' : 'rgba(167, 139, 250, 0.5)'}
                  strokeWidth={isFocus ? 2.5 : 1.2}
                />
                {elems.map((i, j) => {
                  const cx = -((n - 1) * 11) / 2 + j * 11;
                  return has(s, i) ? (
                    <circle key={i} cx={cx} cy={0} r={4} fill={SERIES[i]} />
                  ) : (
                    <circle key={i} cx={cx} cy={0} r={3.2} fill="none" stroke="rgba(148, 163, 184, 0.55)" strokeWidth={1} />
                  );
                })}
                {n === 0 && (
                  <text textAnchor="middle" dy="0.35em" fontSize={12} fill={INK.text}>
                    ∅
                  </text>
                )}
              </g>
            );
          })}

          {/* Name the bottom, the top and the focused subset. */}
          {n > 0 && (
            <>
              <text x={pos.get(0)!.x} y={pos.get(0)!.y + NODE_H / 2 + 18} textAnchor="middle" fontSize={13} fill={INK.text}>
                ∅ (the empty set)
              </text>
              <text x={pos.get(chosen)!.x} y={pos.get(chosen)!.y - NODE_H / 2 - 10} textAnchor="middle" fontSize={13} fill={INK.text}>
                {`${name(chosen)} (the whole set)`}
              </text>
            </>
          )}
          {focus !== 0 && focus !== chosen && (
            <text
              x={Math.min(W - 40, Math.max(LEFT + 30, pos.get(focus)!.x))}
              y={pos.get(focus)!.y - NODE_H / 2 - 8}
              textAnchor="middle"
              fontSize={13}
              fontWeight={700}
              fill={INK.result}
            >
              {name(focus)}
            </text>
          )}
        </svg>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Elements of the set</span>
          {NAMES.map((nm, i) => (
            <ToggleButton key={nm} pressed={has(chosen, i)} onPressedChange={() => toggle(i)} aria-label={`Include element ${nm}`}>
              <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full" style={{ background: SERIES[i] }} aria-hidden />
              {nm}
            </ToggleButton>
          ))}
        </div>

        <div className="rounded-lg border p-3">
          <div className="mb-2 font-mono text-sm">
            <span className="text-muted-foreground">{hover !== null ? 'Pointing at ' : 'Selected: '}</span>
            <span style={{ color: INK.result }} className="font-bold">
              {name(focus)}
            </span>
          </div>
          {n === 0 ? (
            <p className="text-sm text-muted-foreground">With no elements there are no choices to make, and exactly one subset: ∅. So 2⁰ = 1.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="text-center font-mono text-sm">
                <tbody>
                  <tr>
                    <th scope="row" className="pr-3 text-left font-sans text-xs font-normal text-muted-foreground">
                      element
                    </th>
                    {elems.map((i) => (
                      <td key={i} className="px-2 font-bold" style={{ color: SERIES[i] }}>
                        {NAMES[i]}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="pr-3 text-left font-sans text-xs font-normal text-muted-foreground">
                      in or out
                    </th>
                    {flags.map((f, j) => (
                      <td key={j} className="px-2" style={{ color: f ? INK.text : INK.muted }}>
                        {f ? 'in' : 'out'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="pr-3 text-left font-sans text-xs font-normal text-muted-foreground">
                      bit
                    </th>
                    {flags.map((f, j) => (
                      <td key={j} className="px-2" style={{ color: f ? INK.result : INK.muted }}>
                        {f ? '1' : '0'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="pr-3 text-left font-sans text-xs font-normal text-muted-foreground">
                      choices
                    </th>
                    {elems.map((i, j) => (
                      <td key={i} className="px-2 text-muted-foreground">
                        {j === 0 ? '2' : '× 2'}
                      </td>
                    ))}
                    <td className="pl-2 text-left text-foreground">{`= ${formatBig(total)}`}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="elements" value={String(n)} />
          <DemoStat label={`subsets, 2${sup(n)}`} value={formatBig(total)} />
          <DemoStat label="row counts" value={rowCounts.map((c) => formatBig(c)).join(' + ')} className="col-span-2" />
        </div>
        <DemoCallout>
          {`The subset ${name(focus)} has ${size(focus)} member${size(focus) === 1 ? '' : 's'}, so it has 2${sup(size(focus))} = ${formatBig(
            2 ** size(focus),
          )} subset${size(focus) === 0 ? '' : 's'} of its own: ${size(focus) === 0 ? 'just ∅ itself' : 'the shaded nodes below it, always including ∅ and itself'}.`}
        </DemoCallout>
        <DemoNote>
          Each subset is a pill of small discs, one per element in the order a, b, c, d, e: filled in that element’s colour when it is in, hollow when it is
          out. A line joins two subsets that differ by one element. The row counts at the side are the binomial coefficients.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
