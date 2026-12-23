'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bP4kOrder, groupDigits, thetaEntry, type ThetaEntry } from '@/lib/poincare/exotic';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * How many smooth spheres? A bar chart (log scale) of |Θₙ|, the number of smooth structures on the
 * n-sphere, for n = 1 … 20, computed from the Kervaire–Milnor exact sequence in lib/poincare/exotic.ts.
 * Tap a bar for its factorisation |bPₙ₊₁| × |coker Jₙ|. Below, a slider for k shows |bP₄ₖ| exactly.
 */

const DIMS = Array.from({ length: 20 }, (_, i) => i + 1);
const ENTRIES: ThetaEntry[] = DIMS.map((n) => thetaEntry(n) as ThetaEntry);

const W = 400;
const H = 236;
const LEFT = 34;
const RIGHT = 6;
const TOP = 14;
const BOTTOM = 26;
const PLOT_W = W - LEFT - RIGHT;
const PLOT_H = H - TOP - BOTTOM;
const DECADES = 6;
const BAND = PLOT_W / DIMS.length;
const POWERS = ['1', '10', '10²', '10³', '10⁴', '10⁵', '10⁶'];

const yOf = (log10: number) => TOP + PLOT_H - (log10 / DECADES) * PLOT_H;

function barColour(e: ThetaEntry): string {
  if (e.order === null) return INK.loop;
  return e.order === BigInt(1) ? INK.good : INK.bad;
}

function ThetaChart({ selected, onSelect }: { selected: number; onSelect: (n: number) => void }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="group" aria-label="Number of smooth structures on the n-sphere, n from 1 to 20, log scale">
      <defs>
        <pattern id="remains-unknown" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="rgba(251, 191, 36, 0.12)" />
          <line x1="0" y1="0" x2="0" y2="6" stroke={INK.loop} strokeWidth="2" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill={INK.background} />
      {POWERS.map((p, i) => (
        <g key={p}>
          <line x1={LEFT} x2={W - RIGHT} y1={yOf(i)} y2={yOf(i)} stroke={INK.grid} strokeWidth={1} />
          <text x={LEFT - 4} y={yOf(i) + 3.5} fill={INK.muted} fontSize={10} textAnchor="end">
            {p}
          </text>
        </g>
      ))}
      {ENTRIES.map((e, i) => {
        const x = LEFT + i * BAND + 2.5;
        const bw = BAND - 5;
        const isSel = e.n === selected;
        const unknown = e.order === null;
        const lg = unknown ? DECADES : Math.log10(Number(e.order));
        const top = unknown ? TOP : Math.min(yOf(lg), yOf(0) - 3);
        const colour = barColour(e);
        return (
          <g
            key={e.n}
            role="button"
            tabIndex={0}
            aria-label={`Dimension ${e.n}: ${unknown ? 'more than one by the Lean proofs of December 2026, exact count unknown' : `${e.order} smooth structure${e.order === BigInt(1) ? '' : 's'}`}`}
            aria-pressed={isSel}
            onClick={() => onSelect(e.n)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                onSelect(e.n);
              }
            }}
            style={{ cursor: 'pointer', outline: 'none' }}
          >
            <rect x={LEFT + i * BAND} y={TOP} width={BAND} height={PLOT_H + BOTTOM} fill={isSel ? 'rgba(251, 113, 133, 0.12)' : 'transparent'} />
            <rect
              x={x}
              y={top}
              width={bw}
              height={yOf(0) - top}
              rx={2}
              fill={unknown ? 'url(#remains-unknown)' : colour}
              fillOpacity={unknown ? 1 : isSel ? 1 : 0.75}
              stroke={isSel ? INK.accent : unknown ? INK.loop : 'none'}
              strokeWidth={isSel ? 2 : 1}
              strokeDasharray={unknown && !isSel ? '3 2' : undefined}
            />
            {unknown && (
              <text x={x + bw / 2} y={TOP + PLOT_H / 2} fill={INK.loop} fontSize={13} fontWeight={700} textAnchor="middle">
                ?
              </text>
            )}
            <text x={x + bw / 2} y={H - BOTTOM + 15} fill={isSel ? INK.accent : INK.text} fontSize={10} fontWeight={isSel ? 700 : 400} textAnchor="middle">
              {e.n}
            </text>
          </g>
        );
      })}
      <line x1={LEFT} x2={W - RIGHT} y1={yOf(0)} y2={yOf(0)} stroke={INK.axis} strokeWidth={1} />
      <text x={W - RIGHT} y={H - 2} fill={INK.muted} fontSize={9} textAnchor="end">
        dimension n
      </text>
    </svg>
  );
}

function describe(e: ThetaEntry): React.ReactNode {
  if (e.status === 'classical')
    return (
      <>
        <strong>Dimension {e.n}: one smooth sphere.</strong> Every closed {e.n === 1 ? 'curve' : 'surface'} that looks like a sphere is the standard one, smoothly
        too. This has been known since the nineteenth century.
      </>
    );
  if (e.status === 'perelman')
    return (
      <>
        <strong>Dimension 3: one smooth sphere.</strong> Perelman’s proof says a simply connected closed 3-manifold is S³, and Moise’s theorem (1952) says a
        3-manifold carries only one smooth structure, so there are no exotic 3-spheres.
      </>
    );
  if (e.status === 'unknown')
    return (
      <>
        <strong>Dimension 4: more than one.</strong> Freedman proved in 1982 that a homotopy 4-sphere is a topological sphere. In December 2026 two computer-checked Lean proofs,
        not yet refereed, showed that S⁴ has an exotic smooth twin. How many it has is not something those proofs settle, so the bar keeps its question mark.
      </>
    );
  const order = e.order as bigint;
  const bP = e.bP as bigint;
  const product = `${groupDigits(bP)} × ${e.cokerJ}`;
  return (
    <>
      <strong>
        Dimension {e.n}: {groupDigits(order)} smooth sphere{order === BigInt(1) ? '' : 's'}.
      </strong>{' '}
      |Θ<sub>{e.n}</sub>| = |bP<sub>{e.n + 1}</sub>| × |coker J<sub>{e.n}</sub>|
      {e.kervaireHalves ? ' ÷ 2' : ''} = {product}
      {e.kervaireHalves ? ' ÷ 2' : ''}.{' '}
      {bP > BigInt(1)
        ? `${groupDigits(bP)} of them bound parallelisable manifolds (the bP part). `
        : 'None of the exotic ones bound a parallelisable manifold. '}
      {e.cokerJ && e.cokerJ > 1
        ? e.kervaireHalves
          ? 'The stable homotopy part contributes the rest, halved because a framed manifold with Kervaire invariant one exists in this dimension.'
          : 'The rest come from the stable homotopy groups of spheres (the coker J part).'
        : 'The stable homotopy part adds nothing here.'}
      {order === BigInt(1) ? ' So the smooth Poincaré conjecture holds in this dimension.' : ` So ${groupDigits(order - BigInt(1))} of them are exotic.`}
    </>
  );
}

function BigOrders() {
  const [k, setK] = useState(2);
  const series = useMemo(() => {
    const out: { k: number; digits: number; value: bigint }[] = [];
    for (let j = 2; j <= 40; j++) {
      const v = bP4kOrder(j) as bigint;
      out.push({ k: j, digits: v.toString().length, value: v });
    }
    return out;
  }, []);
  const current = series[k - 2];
  const maxDigits = series[series.length - 1].digits;
  const sw = 400;
  const sh = 110;
  const px = (j: number) => 30 + ((j - 2) / 38) * (sw - 40);
  const py = (d: number) => sh - 18 - (d / maxDigits) * (sh - 30);
  const path = series.map((s, i) => `${i ? 'L' : 'M'}${px(s.k).toFixed(1)},${py(s.digits).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-3">
      <LabeledSlider label="k (spheres of dimension 4k − 1)" value={k} min={2} max={40} onValueChange={setK} displayValue={`k = ${k}, dimension ${4 * k - 1}`} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <DemoStat value={4 * k - 1} label="dimension of the sphere" />
        <DemoStat value={current.digits} label={`digits in |bP_${4 * k}|`} />
        <DemoStat value={k <= 5 ? groupDigits(current.value) : `≈ 10^${current.digits - 1}`} label={`|bP_${4 * k}|`} />
      </div>
      <div className="max-h-28 overflow-auto rounded-md border border-border bg-muted/30 p-2 font-mono text-xs leading-relaxed break-all text-foreground">
        |bP<sub>{4 * k}</sub>| = {groupDigits(current.value)}
      </div>
      <svg viewBox={`0 0 ${sw} ${sh}`} className="block h-auto w-full" aria-label="Digits of the order of bP 4k against k">
        <rect width={sw} height={sh} fill={INK.background} />
        <line x1={30} x2={sw - 10} y1={sh - 18} y2={sh - 18} stroke={INK.axis} />
        <line x1={30} x2={30} y1={10} y2={sh - 18} stroke={INK.axis} />
        <path d={path} fill="none" stroke={INK.bad} strokeWidth={2} />
        <circle cx={px(k)} cy={py(current.digits)} r={4.5} fill={INK.accent} stroke={INK.text} strokeWidth={1} />
        <text x={26} y={16} fill={INK.muted} fontSize={9} textAnchor="end">
          {maxDigits}
        </text>
        <text x={26} y={sh - 18} fill={INK.muted} fontSize={9} textAnchor="end">
          0
        </text>
        <text x={34} y={14} fill={INK.muted} fontSize={9}>
          digits
        </text>
        <text x={px(2)} y={sh - 5} fill={INK.muted} fontSize={9} textAnchor="middle">
          k = 2
        </text>
        <text x={px(40)} y={sh - 5} fill={INK.muted} fontSize={9} textAnchor="end">
          k = 40
        </text>
      </svg>
    </div>
  );
}

export function HowManySpheres() {
  const [selected, setSelected] = useState(7);
  const entry = ENTRIES[selected - 1];
  const exoticDims = ENTRIES.filter((e) => e.order !== null && e.order > BigInt(1)).length;

  return (
    <DemoFrame>
      <div className="space-y-4 p-3 sm:p-4">
        <div className="overflow-hidden rounded-lg border border-border">
          <ThetaChart selected={selected} onSelect={setSelected} />
        </div>
        <Legend>
          <Key colour={INK.good}>one smooth sphere</Key>
          <Key colour={INK.bad}>exotic spheres exist</Key>
          <Key colour={INK.loop} dashed>
            count unknown
          </Key>
        </Legend>
        <DemoCallout>{describe(entry)}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={entry.order === null ? '?' : groupDigits(entry.order)} label={`|Θ_${selected}|, smooth ${selected}-spheres`} />
          <DemoStat value={entry.bP === null ? '—' : groupDigits(entry.bP)} label={`|bP_${selected + 1}|`} />
          <DemoStat value={entry.cokerJ === null ? '—' : entry.cokerJ} label={`|coker J_${selected}|`} />
          <DemoStat value={`${exoticDims} of 19`} label="dimensions ≤ 20 with exotic spheres, among those counted" />
        </div>
        <DemoControls>
          <div className="w-full">
            <h4 className="mb-2 text-sm font-semibold text-foreground">The bP part grows without bound</h4>
            <BigOrders />
          </div>
        </DemoControls>
        <DemoNote>
          Heights are on a log scale: each grid line is ten times the last. Green means the n-sphere has only its standard smooth structure; red means exotic
          spheres exist. For n ≤ 4 the exact sequence is not used, so the bP and coker J readouts show “—”. Every count is computed from Bernoulli numbers and a
          table of the stable homotopy groups of spheres.
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
