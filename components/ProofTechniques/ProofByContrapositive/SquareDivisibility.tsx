'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { isSquarefree, mod, nonzeroSquareRootsOfZero, powerTable } from '@/lib/proofs/residues';
import { INK } from '../shared/palette';

/**
 * "If m divides n², then m divides n", proved (or refuted) through its contrapositive: "if m does
 * not divide n, then m does not divide n²". The contrapositive starts from a remainder r ≠ 0, and
 * n² leaves the remainder r² mod m, so checking the m − 1 nonzero remainders settles it.
 */

const PER_ROW = 12;
const CELL = 32;
const GAP = 1;
const LEFT = 8;

export function SquareDivisibility() {
  const [m, setM] = useState(2);
  const [n, setN] = useState(14);
  const squares = powerTable(m, 2);
  const bad = nonzeroSquareRootsOfZero(m);
  const r = mod(n, m);
  const dividesSquare = squares[r] === 0;
  const divides = r === 0;
  const rows = Math.ceil(m / PER_ROW);
  const height = 34 + rows * 64;
  const fill = (res: number) => (res === 0 ? INK.object : bad.includes(res) ? INK.fails : INK.holds);
  const statement = m === 2 ? 'If n² is even, then n is even.' : `If ${m} divides n², then ${m} divides n.`;
  const contrapositive = m === 2 ? 'If n is odd, then n² is odd.' : `If ${m} does not divide n, then ${m} does not divide n².`;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${LEFT * 2 + PER_ROW * CELL} ${height}`}
          width="100%"
          role="img"
          aria-label={`The remainders 0 to ${m - 1} on division by ${m}, each with the remainder of its square. ${bad.length ? `Nonzero remainders whose square is divisible by ${m}: ${bad.join(', ')}.` : `No nonzero remainder has a square divisible by ${m}.`}`}
        >
          <text x={LEFT} y={16} fontSize={10} fill={INK.dim}>
            remainder r of n on division by {m} (top) and of n² (bottom)
          </text>
          {squares.map((sq, res) => {
            const x = LEFT + (res % PER_ROW) * CELL;
            const y = 26 + Math.floor(res / PER_ROW) * 64;
            const mine = res === r;
            return (
              <g key={res}>
                <rect x={x + GAP} y={y} width={CELL - 2 * GAP} height={54} rx={4} fill={INK.panel} stroke={mine ? INK.highlight : 'transparent'} strokeWidth={2} />
                <text x={x + CELL / 2} y={y + 20} fontSize={12} fill={res === 0 ? INK.object : INK.text} textAnchor="middle" fontFamily="monospace">
                  {res}
                </text>
                <text x={x + CELL / 2} y={y + 33} fontSize={8} fill={INK.muted} textAnchor="middle">
                  ↓ square
                </text>
                <text x={x + CELL / 2} y={y + 48} fontSize={12} fill={fill(res)} textAnchor="middle" fontFamily="monospace" fontWeight={sq === 0 ? 700 : 400}>
                  {sq}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <div className="space-y-1 text-sm">
          <p>
            <span className="text-muted-foreground">Statement: </span>
            {statement}
          </p>
          <p>
            <span className="text-muted-foreground">Contrapositive: </span>
            {contrapositive}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="The divisor m" value={m} min={2} max={36} onValueChange={setM} />
          <LabeledSlider label="Your number n (yellow outline)" value={n} min={1} max={200} onValueChange={setN} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={m - 1} label="Cases in the contrapositive (nonzero remainders)" />
          <DemoStat value={bad.length === 0 ? 'none' : bad.join(', ')} label="Nonzero r with r² ≡ 0 (rose)" alarming={bad.length > 0} />
          <DemoStat value={`${n} = ${Math.floor(n / m)}·${m} + ${r}`} label="Your n divided by m" />
          <DemoStat value={`${(n * n) % m}`} label={`Remainder of n² = ${n * n}`} tone={dividesSquare ? 'teal' : undefined} />
        </div>
        <DemoCallout tone={bad.length ? 'rose' : 'emerald'}>
          {bad.length === 0 ? (
            <>
              Every nonzero remainder squares to a nonzero remainder (emerald), so the contrapositive holds in all {m - 1} case{m === 2 ? '' : 's'}: if {m} does not divide n, it
              does not divide n². That proves the statement.{' '}
              {m === 2
                ? 'For m = 2 there is one case, n = 2k + 1, and n² = 2(2k² + 2k) + 1 is odd.'
                : isSquarefree(m)
                  ? `${m} has no square factor, which is exactly when this works.`
                  : ''}{' '}
              {divides ? `Your n = ${n} is divisible by ${m}, so it is not one of the cases; try an n that is not.` : `Your n = ${n} leaves remainder ${r}, and n² leaves ${(n * n) % m}.`}
            </>
          ) : (
            <>
              The remainder {bad[0]} is not 0, yet {bad[0]}² = {bad[0] * bad[0]} is divisible by {m}. So n = {bad[0]} is a counterexample: {m} divides n² = {bad[0] * bad[0]} but not n.
              The contrapositive fails in that case, and the statement is false, because {m} has a square factor.{' '}
              {dividesSquare && !divides ? `Your n = ${n} is another counterexample.` : 'Move n onto one of the rose remainders to find more.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The squares are computed live: for each remainder r the page reduces r² modulo m. Since n = qm + r gives n² = m(q²m + 2qr) + r², the remainder of n² depends only on r, so
          the {m} boxes cover every integer.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
