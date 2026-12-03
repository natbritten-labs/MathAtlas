'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { abelianDiamond } from '@/lib/hodge/hodge-numbers';
import { analyseWeil, coefficientCounts, TYPES, type WeilAnalysis } from '@/lib/hodge/weil';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { sci } from './format';

/**
 * Abelian fourfolds of Weil type, computed: the complex structure J commuting with √−d, the two Weil
 * 4-forms from the K-linear determinant, and their split by type (p, q), drawn as bars. Beside it, the
 * H^{2,2} cell of the diagram of an abelian fourfold with the Hodge classes counted in two cases.
 */

const DS = [1, 2, 3, 7] as const;
type D = (typeof DS)[number];
const SIGNATURES = [2, 3, 4] as const;
type A = (typeof SIGNATURES)[number];
type Case = 'ppav' | 'weil';

const H22 = abelianDiamond(4)[2][2];

const typeColour = (p: number, q: number) => (p === q ? INK.hodge : p > q ? INK.holomorphic : INK.antiholomorphic);

/** The expected types for signature (a, b): (a, b) and (b, a). */
const expectedTypes = (a: number) => new Set([`${a},${4 - a}`, `${4 - a},${a}`]);

function offTypeSize(w: WeilAnalysis): number {
  const keep = expectedTypes(w.signature[0]);
  let m = 0;
  for (const sizes of w.sizes) TYPES.forEach(([p, q], k) => {
    if (!keep.has(`${p},${q}`)) m = Math.max(m, sizes[k]);
  });
  return m;
}

/** Rounding-level sizes are shown as a bound, so the first paint does not depend on the last bits of floating point. */
const tiny = (x: number) => (x === 0 ? '0' : x < 1e-12 ? '< 10⁻¹²' : sci(x));

function coefficientText(form: number[]): string {
  return coefficientCounts(form)
    .map(({ value, count }) => `${value < 0 ? '−' : ''}${Math.abs(value)}${count > 1 ? ` (×${count})` : ''}`)
    .join(', ');
}

export function ExoticClasses() {
  const [d, setD] = useState<D>(2);
  const [a, setA] = useState<A>(2);
  const [seed, setSeed] = useState<number | null>(null);
  const [view, setView] = useState<Case>('weil');

  const w = useMemo(() => analyseWeil(d, a, seed), [d, a, seed]);
  const off = offTypeSize(w);
  const hodge = a === 2;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 40;
      const right = 10;
      const top = 22;
      const bottom = 40;
      const plotW = Math.max(1, width - left - right);
      const plotH = Math.max(1, height - top - bottom);
      const y = (v: number) => top + plotH * (1 - v);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const v of [0, 0.25, 0.5, 0.75, 1]) {
        ctx.beginPath();
        ctx.moveTo(left, y(v));
        ctx.lineTo(left + plotW, y(v));
        ctx.stroke();
        label(ctx, `${Math.round(v * 100)}%`, left - 6, y(v), INK.dim, 'right', '10px ui-sans-serif, system-ui');
      }
      const group = plotW / TYPES.length;
      const bar = Math.min(28, group * 0.32);
      TYPES.forEach(([p, q], k) => {
        const cxm = left + group * (k + 0.5);
        const colour = typeColour(p, q);
        [0, 1].forEach((c) => {
          const share = w.shares[c][k];
          const x = cxm + (c === 0 ? -bar - 2 : 2);
          const h = Math.max(0, share) * plotH;
          ctx.globalAlpha = c === 0 ? 1 : 0.55;
          ctx.fillStyle = colour;
          ctx.fillRect(x, y(0) - h, bar, h);
          ctx.globalAlpha = 1;
          if (share < 1e-6) {
            ctx.fillStyle = INK.dim;
            ctx.fillRect(x, y(0) - 1, bar, 1);
          } else label(ctx, `${Math.round(share * 100)}%`, x + bar / 2, y(0) - h - 8, colour, 'center', '10px ui-sans-serif, system-ui');
        });
        label(ctx, `(${p},${q})`, cxm, y(0) + 13, colour, 'center');
        if (p === q) label(ctx, 'Hodge', cxm, y(0) + 28, INK.hodge, 'center', '10px ui-sans-serif, system-ui');
      });
      label(ctx, 'share of each Weil class by type (solid ω_1, pale ω_2)', left, 10, INK.dim, 'left', '10px ui-sans-serif, system-ui');
    },
    [w],
  );

  const lit = view === 'ppav' ? ['θ²'] : ['θ²', 'ω₁', 'ω₂'];

  return (
    <DemoFrame>
      <div className="space-y-3 p-3">
        <p className="text-sm text-muted-foreground">
          An abelian fourfold whose lattice carries an action of K = ℚ(√−d) has a two-dimensional space of classes in H<sup>4</sup>, the Weil
          classes, the real and imaginary parts of the K-linear determinant. When K acts with signature (2, 2) they are of type (2, 2), so
          Hodge classes, and for a general such fourfold they are not built from divisors (Weil, 1977).
        </p>
        <div className="grid gap-3 md:grid-cols-[3fr_2fr]">
          <canvas
            ref={ref}
            className="h-[280px] w-full rounded-md"
            aria-label="Bar chart of the two Weil classes split by type (4,0), (3,1), (2,2), (1,3), (0,4). With signature (2, 2) every bar is in the gold (2,2) column; with (3, 1) the classes split evenly between (3,1) and (1,3); with (4, 0) between (4,0) and (0,4)."
          />
          <div className="rounded-lg border border-border/60 p-3 text-xs">
            <div className="mb-1 text-muted-foreground">
              the H<sup>2,2</sup> cell of an abelian fourfold: h<sup>2,2</sup> = {H22}
            </div>
            <div className="grid grid-cols-6 gap-1" role="img" aria-label={`${H22} squares for the complex dimension of the cell, with ${lit.length} lit in gold for the independent Hodge classes`}>
              {Array.from({ length: H22 }, (_, k) => (
                <div
                  key={k}
                  className="flex aspect-square items-center justify-center rounded-sm font-mono text-[10px]"
                  style={{
                    background: k < lit.length ? INK.hodge : 'rgba(148, 163, 184, 0.12)',
                    color: k < lit.length ? '#1a1300' : 'transparent',
                  }}
                >
                  {k < lit.length ? lit[k] : ''}
                </div>
              ))}
            </div>
            <div className="mt-2">
              <OptionGroup
                options={[
                  { value: 'ppav' as Case, label: 'Very general, principally polarised' },
                  { value: 'weil' as Case, label: 'General of Weil type' },
                ]}
                value={view}
                onValueChange={setView}
                aria-label="Which abelian fourfold"
              />
            </div>
            <p className="mt-2 text-muted-foreground">
              {view === 'ppav'
                ? 'Hodge classes in H⁴: 1, the square θ² of the polarisation. It is a product of divisors.'
                : 'Hodge classes in H⁴: 3, namely θ² and the two Weil classes. The Néron–Severi rank is 1, so products of divisors give only θ²: the Weil classes are new.'}
            </p>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            options={DS.map((x) => ({ value: x, label: `ℚ(√−${x})` }))}
            value={d}
            onValueChange={setD}
            aria-label="The field K"
          />
          <OptionGroup
            options={SIGNATURES.map((x) => ({ value: x, label: `signature (${x}, ${4 - x})`, tone: x === 2 ? ('amber' as const) : undefined }))}
            value={a}
            onValueChange={setA}
            aria-label="Signature of the action of K"
          />
          <ActionButton onClick={() => setSeed((s) => (s ?? 0) + 1)}>Random coordinates</ActionButton>
          {seed !== null && <ActionButton onClick={() => setSeed(null)}>Lattice coordinates</ActionButton>}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={hodge ? 'yes' : 'no'} label="both Weil classes of type (2, 2)?" tone={hodge ? 'amber' : 'rose'} />
          <DemoStat value={tiny(off)} label="largest part outside the expected types (÷ ‖ω‖)" />
          <DemoStat value={tiny(w.jSquaredError)} label="largest entry of J² + 1" />
          <DemoStat value={tiny(w.commutatorError)} label="largest entry of J·√−d − √−d·J" />
        </div>
        <div className="grid gap-1 text-xs sm:grid-cols-2">
          <div>
            <span className="text-muted-foreground">ω₁ coefficients: </span>
            <span className="font-mono">{w.integerCoefficients ? coefficientText(w.forms[0]) : 'real numbers (random coordinates)'}</span>
          </div>
          <div>
            <span className="text-muted-foreground">ω₂ coefficients: </span>
            <span className="font-mono">{w.integerCoefficients ? coefficientText(w.forms[1]) : 'real numbers (random coordinates)'}</span>
          </div>
        </div>
        <DemoCallout tone={hodge ? 'amber' : 'rose'}>
          {hodge
            ? `Signature (2, 2): both Weil classes lie in type (2, 2), so they are rational classes of type (2, 2), Hodge classes${seed !== null ? ', in these random coordinates as in the lattice ones' : ''}. For a general fourfold of this kind no combination of products of divisors reaches them.`
            : `Signature (${a}, ${4 - a}): the Weil classes split evenly between types (${a}, ${4 - a}) and (${4 - a}, ${a}), with nothing in (2, 2). Here they are not Hodge classes at all.`}{' '}
          Markman proved in 2025 that Weil classes on abelian fourfolds are algebraic, and with it the Hodge conjecture for all abelian fourfolds.
        </DemoCallout>
        <Legend>
          <Key colour={INK.hodge}>type (2, 2): where Hodge classes live</Key>
          <Key colour={INK.holomorphic}>types (4,0), (3,1)</Key>
          <Key colour={INK.antiholomorphic}>types (1,3), (0,4)</Key>
        </Legend>
        <DemoNote>
          The lattice basis is e₁, f₁, …, e₄, f₄ with f = √−d·e, so √−d acts by an integer matrix. J is ±√−d/√d on each pair, + on the first
          a pairs. ω = z₁ ∧ z₂ ∧ z₃ ∧ z₄ for the K-linear coordinates z<sub>k</sub> = e<sub>k</sub>* + √−d·f<sub>k</sub>*, and ω = ω₁ + √−d·ω₂.
          Types are found from the action of J on the 70 coordinates of a 4-form, which is i(p − q) on type (p, q); the bars are squared shares
          of the five components. Random coordinates apply a random real change of basis to everything and recompute. The computation is exact
          linear algebra, not an approximation: the off-type parts are rounding error.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
