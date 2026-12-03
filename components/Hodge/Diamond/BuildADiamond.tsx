'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { buildVariety, noetherCheck } from '@/lib/hodge/diamond-extras';
import { bettiNumbers, eulerCharacteristicOf, signature } from '@/lib/hodge/hodge-numbers';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { DiamondView, useCellFocus } from './DiamondView';
import { type Cell, describeCell, hpq, inDiamond, num, sameCell } from './format';
import { DEFAULT_PICKER, type PickerState, VarietyPicker, specOf } from './VarietyPicker';

/**
 * Build a diamond: choose a variety, read its Hodge numbers, and check them two ways. The Euler
 * characteristic from the diamond is compared with a closed form that never looks at it, and for
 * surfaces χ(𝒪) from the top row is compared with Noether's (K² + e)/12. Hovering or tapping a cell
 * marks its mirror images under conjugation and Serre duality.
 */

export function BuildADiamond() {
  const [picker, setPicker] = useState<PickerState>(DEFAULT_PICKER);
  const variety = useMemo(() => buildVariety(specOf(picker)), [picker]);
  const h = variety.diamond;
  const n = h.length - 1;
  const focus = useCellFocus({ p: 1, q: 1 });
  const active = inDiamond(focus.active, n);

  const betti = bettiNumbers(h);
  const chi = eulerCharacteristicOf(h);
  const sigma = signature(h);
  const noether = noetherCheck(h, variety.kSquared);
  const chiAgrees = chi === variety.eulerClosedForm;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <VarietyPicker state={picker} onChange={setPicker} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="rounded-lg" style={{ background: INK.background }}>
          <DiamondView
            h={h}
            active={active}
            onHover={focus.setHover}
            onPick={(cell) => focus.setPinned((old) => (sameCell(old, cell) ? null : cell))}
            ariaLabel={`The Hodge diamond of the ${variety.name.replace(/\^/g, ' ')}, dimension ${n}. Hover over or tap a cell to see what it counts and its mirror cells.`}
          />
        </div>
        <div className="space-y-3 text-sm">
          <div>
            <div className="font-semibold text-foreground">
              <MathText>{variety.name}</MathText>
              <span className="ml-2 text-xs font-normal text-muted-foreground">complex dimension {n}</span>
            </div>
            <p className="mt-1 text-muted-foreground">
              <MathText>{variety.description}</MathText>
            </p>
          </div>
          <CellPanel active={active} n={n} value={active ? h[active.p][active.q] : 0} />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.holomorphic}>holomorphic edge, type (p, 0)</Key>
          <Key colour={INK.antiholomorphic}>its conjugate, type (0, q)</Key>
          <Key colour={INK.hodge}>middle column, type (p, p)</Key>
          <Key colour={INK.accent} dashed>
            mirror cells of the chosen one
          </Key>
        </Legend>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[320px] text-center font-mono text-xs tabular-nums">
            <caption className="mb-1 text-left font-sans text-xs text-muted-foreground">Betti numbers: each is the sum of one row of the diamond</caption>
            <thead>
              <tr className="text-muted-foreground">
                <th className="px-1 py-1 text-left font-sans font-normal">degree k</th>
                {betti.map((_, k) => (
                  <th key={k} className="px-1 py-1 font-normal">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-1 py-1 text-left font-sans text-muted-foreground">
                  b<sub>k</sub>
                </td>
                {betti.map((b, k) => (
                  <td key={k} className="px-1 py-1 font-bold" style={{ color: k % 2 === 0 ? INK.text : INK.dim }}>
                    {b}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(chi)} label="χ = Σ (−1)^k b_k, from the diamond" />
          <DemoStat value={num(variety.eulerClosedForm)} label="χ from the closed form" alarming={!chiAgrees} />
          <DemoStat
            value={sigma === null ? '—' : num(sigma)}
            label={sigma === null ? 'signature: only in even dimension' : 'signature Σ (−1)^q h^{p,q}'}
          />
          <DemoStat value={b2Room(h)} label="room for Hodge classes in H^2: h^{1,1}" tone="amber" />
        </div>
        {noether ? (
          <DemoCallout tone={noether.fromDiamond === noether.fromFormula ? 'emerald' : 'rose'}>
            <strong>Noether’s formula, two routes.</strong> From the top row, χ(𝒪) = 1 − {hpqText(h, 0, 1)} + {hpqText(h, 0, 2)} ={' '}
            <strong>{num(noether.fromDiamond)}</strong>. From geometry, K² = {num(variety.kSquared)} and e = {num(noether.e)}, so (K² + e)/12 ={' '}
            <strong>{num(noether.fromFormula)}</strong>.
          </DemoCallout>
        ) : (
          <DemoCallout>
            {chiAgrees ? 'The Euler characteristic agrees both ways: ' : 'The two routes disagree: '}
            {num(chi)} from adding the Betti numbers with signs, {num(variety.eulerClosedForm)} from {closedFormName(picker)}.
            {n !== 2 && ' Noether’s formula is for surfaces: choose a surface to see it checked.'}
            {n === 2 && variety.kSquared === null && ' Noether’s formula needs K², which this picker does not supply for this surface.'}
          </DemoCallout>
        )}
        <DemoNote>
          {`Rows run by total degree p + q, from h^{0,0} at the top to h^{${n},${n}} at the bottom; each row adds up to a Betti number. The dashed rings mark the conjugate cell h^{q,p} and the Serre-dual cell h^{n−p,n−q}; the dotted ring is both at once. The numbers come from formulas (Griffiths’ monomial count for hypersurfaces), and the closed forms beside them are computed separately.`}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function b2Room(h: number[][]) {
  return h.length > 1 ? num(h[1][1]) : '—';
}

function hpqText(h: number[][], p: number, q: number) {
  return <MathText>{`${hpq(p, q)} (${h[p][q]})`}</MathText>;
}

function closedFormName(picker: PickerState): string {
  switch (picker.family) {
    case 'curve':
      return '2 − 2g';
    case 'abelian':
      return 'the fact that a torus has χ = 0';
    case 'projective':
      return 'n + 1, one class in each even degree';
    default:
      return 'the closed form ((1 − d)^(n+2) − 1)/d + n + 2 for a hypersurface';
  }
}

function CellPanel({ active, n, value }: { active: Cell | null; n: number; value: number }) {
  if (!active) {
    return <DemoCallout>Hover over or tap a cell of the diamond to see what it counts and where its mirror images are.</DemoCallout>;
  }
  const { p, q } = active;
  const conj = { p: q, q: p };
  const dual = { p: n - p, q: n - q };
  const selfConj = p === q;
  const selfDual = 2 * p === n && 2 * q === n;
  return (
    <DemoCallout tone={p === q ? 'amber' : q === 0 ? 'teal' : p === 0 ? 'orange' : 'cyan'}>
      <p>
        <MathText>{describeCell(p, q, n, value)}</MathText>
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        {selfConj ? (
          'On the middle column, conjugation fixes this cell. '
        ) : (
          <>
            Conjugation: <MathText>{`${hpq(p, q)} = ${hpq(conj.p, conj.q)}`}</MathText>.{' '}
          </>
        )}
        {selfDual ? (
          'It is the centre of the diamond, so Serre duality fixes it too.'
        ) : (
          <>
            Serre duality: <MathText>{`${hpq(p, q)} = ${hpq(dual.p, dual.q)}`}</MathText>.
          </>
        )}
      </p>
    </DemoCallout>
  );
}
