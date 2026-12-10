'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { arcsOf } from '@/lib/knots/arcs';
import { colouringMatrix, colouringMinor, integerDeterminant, listColourings } from '@/lib/knots/colourings';
import { colouringProfile, countFromProfile, essential } from '@/lib/knots/foxgrid';
import { type Vec2, drawDiagram, normalise, strandPieces } from '@/lib/knots/layout';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { cn } from '@/lib/utils';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { KnotPicker } from '../shared/KnotPicker';
import { INK, foxColour } from '../shared/palette';
import { minus } from '../shared/format';

/**
 * Fox n-colourings: label each arc with a number mod n so that at every crossing twice the over-arc
 * equals the sum of the under-arcs. The equations form the colouring matrix; its minors give the
 * determinant of the knot, and its Smith normal form gives the number of colourings for every n.
 */

const LIST_CAP = 64;

const isPrime = (n: number) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, k) => k + 2).every((p) => n % p !== 0);

export function FoxColourings() {
  const [name, setName] = useState('5_2');
  const [n, setN] = useState(7);
  const [which, setWhich] = useState(0);
  const d = useMemo(() => diagramOf(findKnot(name)!), [name]);
  const arcs = useMemo(() => arcsOf(d), [d]);
  const matrix = useMemo(() => colouringMatrix(d), [d]);
  const minorDet = useMemo(() => integerDeterminant(colouringMinor(d)), [d]);
  const profile = useMemo(() => colouringProfile(d), [d]);
  const det = essential(profile).reduce((a, b) => a * b, 1);
  const count = countFromProfile(profile, n);
  const listed = useMemo(() => listColourings(d, n, LIST_CAP).filter((c) => new Set(c).size > 1), [d, n]);
  const colouring = listed.length ? listed[which % listed.length] : null;
  const drawing = useMemo(() => normalise(drawDiagram(d)), [d]);
  const pieces = useMemo(() => strandPieces(drawing, 0.075), [drawing]);
  const pieceArc = (after: number) => (after >= 0 && d.x[after] ? arcs.arcOf.get(d.x[after][2])! : 0);

  const overlay = (toScreen: (p: Vec2) => Vec2) => (
    <g pointerEvents="none">
      {pieces.map((p, k) => {
        const mid = p.points[Math.floor(p.points.length / 2)];
        const [x, y] = toScreen(mid);
        const arc = pieceArc(p.after);
        const value = colouring ? colouring[arc] : null;
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={8.5} fill={INK.background} stroke={value === null ? INK.muted : foxColour(value)} strokeWidth={1.5} />
            <text x={x} y={y + 3.5} textAnchor="middle" fontSize={value !== null && value > 9 ? 8.5 : 10} fontWeight={700} fill={value === null ? INK.dim : foxColour(value)}>
              {value === null ? `a${arc + 1}` : value}
            </text>
          </g>
        );
      })}
    </g>
  );

  const choose = (k: string) => {
    setName(k);
    setWhich(0);
  };

  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-2">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            raw
            height={330}
            strokeWidth={4}
            pieceColour={(p) => (colouring ? foxColour(colouring[pieceArc(p.after)]) : 'rgba(148, 163, 184, 0.6)')}
            overlay={overlay}
            ariaLabel={colouring ? `A ${n}-colouring of ${name}, each arc labelled with its number` : `Diagram of ${name}; it has no ${n}-colouring with more than one colour`}
          />
        </div>
        <div className="space-y-2 overflow-x-auto p-4">
          <div className="text-xs text-muted-foreground">
            Colouring matrix: a row for each crossing, a column for each arc. Each row says 2·(over) − (under) − (under) ≡ 0.
          </div>
          <table className="mx-auto font-mono text-[11px]">
            <thead>
              <tr>
                <th />
                {Array.from({ length: arcs.count }, (_, j) => (
                  <th key={j} className="px-1 font-normal text-muted-foreground">
                    a{j + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, i) => (
                <tr key={i}>
                  <td className="pr-1 text-muted-foreground">c{i + 1}</td>
                  {row.map((v, j) => (
                    <td key={j} className={cn('px-1 text-center', v > 0 ? 'text-cyan-300' : v < 0 ? 'text-rose-300' : 'text-muted-foreground/40', i === matrix.length - 1 || j === row.length - 1 ? 'opacity-50' : '')}>
                      {minus(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-xs text-muted-foreground">
            Cross out the last row and column (faded) and take the determinant: <span className="font-mono text-foreground">{minus(minorDet)}</span>. Its size is
            the knot determinant. Smith normal form: <span className="font-mono text-foreground">{profile.diagonal.join(', ')}, 0</span>.
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 border-t p-4 sm:grid-cols-4">
        <DemoStat value={det} label="Determinant |Δ(−1)|" tone="cyan" />
        <DemoStat value={count} label={`${n}-colourings in all`} />
        <DemoStat value={count - n} label="Not one colour" tone={count > n ? 'emerald' : 'rose'} />
        <DemoStat value={colouring ? `${(which % listed.length) + 1} / ${listed.length}${listed.length >= LIST_CAP - 1 ? '+' : ''}` : '–'} label="Showing (arc 1 fixed at 0)" />
      </div>
      <DemoControls>
        <KnotPicker value={name} onChange={choose} max={10} />
        <LabeledSlider label="Modulus n" value={n} min={2} max={15} onValueChange={(v) => { setN(v); setWhich(0); }} />
        <ActionButton onClick={() => setWhich((w) => w + 1)} disabled={listed.length < 2}>
          Next colouring
        </ActionButton>
        <DemoCallout>
          {count > n ? (
            <>
              <Knot name={name} /> is {n}-colourable: {count - n} of its {count} colourings use more than one number. {isPrime(n) ? <>Since {n} is prime, this happens exactly because {n} divides the determinant, {det}.</> : <>For a modulus that is not prime, what matters is the greatest common divisor of {n} with the Smith entries {essential(profile).join(', ')}.</>}{' '}
              Check any crossing in the picture: twice the number on the over-arc equals the sum of the two under-arcs, mod {n}.
            </>
          ) : (
            <>
              No {n}-colouring of <Knot name={name} /> uses more than one number: only the {n} constant ones exist. {isPrime(n) ? <>That is because {n} does not divide the determinant, {det}.</> : det === 1 ? <>The determinant is 1, so no modulus at all colours this knot with more than one number.</> : <>The modulus {n} shares no factor with the Smith entries {essential(profile).join(', ')}.</>}{' '}
              Try {[...new Set(primeFactors(det))].join(' or ') || 'another knot'}.
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">Up to {LIST_CAP} colourings are listed by search; the total is computed exactly from the Smith normal form.</p>
      </DemoControls>
    </DemoFrame>
  );
}

function primeFactors(m: number): number[] {
  const out: number[] = [];
  let k = m;
  for (let p = 2; p * p <= k; p++) while (k % p === 0) {
    out.push(p);
    k /= p;
  }
  if (k > 1) out.push(k);
  return out.filter((p) => p <= 15);
}
