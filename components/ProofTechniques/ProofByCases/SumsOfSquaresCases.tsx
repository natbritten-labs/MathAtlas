'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { mod, representAsSquares, sumOfSquaresCases } from '@/lib/proofs/residues';
import { INK } from '../shared/palette';

/**
 * Which remainders can a sum of t squares leave modulo m? Every choice of remainders for the t
 * squares is a case, m^t of them; the bars count how many cases land on each remainder. A
 * remainder no case reaches rules out every integer that leaves it, which the page confirms by
 * searching for a representation of the reader's n.
 */

const X0 = 26;
const X1 = 392;
const TOP = 26;
const BASE = 150;
const SUP = ['⁰', '¹', '²', '³', '⁴'];

export function SumsOfSquaresCases() {
  const [m, setM] = useState(4);
  const [t, setT] = useState(2);
  const [n, setN] = useState(23);
  const { counts, cases } = useMemo(() => sumOfSquaresCases(m, t), [m, t]);
  const max = Math.max(...counts);
  const missed = counts.map((c, i) => (c === 0 ? i : -1)).filter((i) => i >= 0);
  const r = mod(n, m);
  const ruledOut = counts[r] === 0;
  const rep = useMemo(() => representAsSquares(n, t), [n, t]);
  const bw = (X1 - X0) / m;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox="0 0 400 190" width="100%" role="img" aria-label={`How many of the ${cases} cases land on each remainder modulo ${m}. Missed remainders: ${missed.join(', ') || 'none'}.`}>
          <text x={8} y={14} fontSize={10} fill={INK.dim}>
            cases landing on each remainder of x₁² + … + x{['', '₁', '₂', '₃', '₄'][t]}² mod {m}
          </text>
          <line x1={X0} x2={X1} y1={BASE} y2={BASE} stroke={INK.grid} />
          {counts.map((c, i) => {
            const h = max ? (c / max) * (BASE - TOP) : 0;
            const x = X0 + i * bw;
            return (
              <g key={i}>
                {c > 0 ? (
                  <rect x={x + 1} y={BASE - h} width={Math.max(1, bw - 2)} height={h} fill={INK.object} opacity={0.85} stroke={i === r ? INK.highlight : 'none'} strokeWidth={2} />
                ) : (
                  <rect x={x + 1} y={BASE - 6} width={Math.max(1, bw - 2)} height={6} fill="none" stroke={i === r ? INK.highlight : INK.fails} strokeWidth={1.5} />
                )}
                {(m <= 16 || i % 2 === 0) && (
                  <text x={x + bw / 2} y={BASE + 13} fontSize={m > 16 ? 7 : 9} fill={c ? INK.dim : INK.fails} textAnchor="middle" fontFamily="monospace">
                    {i}
                  </text>
                )}
              </g>
            );
          })}
          <text x={8} y={182} fontSize={9} fill={INK.dim}>
            teal: reached · rose outline: no case lands here · yellow: your n
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Modulus m" value={m} min={2} max={24} onValueChange={setM} />
          <LabeledSlider label="Number of squares t" value={t} min={1} max={4} onValueChange={setT} />
          <LabeledSlider label="Your number n" value={n} min={1} max={2000} onValueChange={setN} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={cases.toLocaleString('en-US')} label={`Cases: m${SUP[t]} choices of remainders`} />
          <DemoStat value={missed.length ? missed.join(', ') : 'none'} label="Remainders no case reaches" />
          <DemoStat value={`${n} ≡ ${r}`} label={`Your n mod ${m}`} alarming={ruledOut} />
          <DemoStat value={rep ? rep.map((x) => `${x}²`).join(' + ') : 'none exists'} label={`${n} as a sum of ${t} square${t > 1 ? 's' : ''} (search)`} tone={rep ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={ruledOut ? 'rose' : rep ? 'emerald' : 'amber'}>
          {ruledOut ? (
            <>
              {n} leaves remainder {r}, which none of the {cases.toLocaleString('en-US')} cases reaches, so {n} is not a sum of {t} square{t > 1 ? 's' : ''}. The search agrees, but it was not
              needed: the cases settle every number leaving {r} at once.
            </>
          ) : rep ? (
            <>
              {n} = {rep.map((x) => `${x}²`).join(' + ')}. Remainder {r} is reached, so the cases could not have ruled {n} out. {missed.length ? `Try an n leaving ${missed[0]}.` : t === 4 ? 'With four squares nothing is ever ruled out: Lagrange proved in 1770 that every positive integer is a sum of four squares.' : `Modulo ${m} nothing is ruled out; try m = 4 or m = 8.`}
            </>
          ) : (
            <>
              No representation of {n} exists, yet its remainder {r} is reached by some case. The cases can only rule numbers out, never in: {t === 1
                ? `${n} is simply not a square, although some squares share its remainder.`
                : t === 2
                  ? `${n} has a prime factor leaving remainder 3 on division by 4 to an odd power, and the two-squares theorem (stated by Fermat, first proved by Euler) excludes exactly those numbers.`
                  : `${n} has the form 4^a(8b + 7), which Legendre’s three-square theorem excludes; remainders mod 8 catch only the numbers with a = 0.`}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The cases are counted by repeated convolution: the remainders of t squares are built one square at a time, so all m<sup>t</sup> cases are covered without listing them. The search for n tries
          x₁ ≥ x₂ ≥ … ≥ 0 directly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
