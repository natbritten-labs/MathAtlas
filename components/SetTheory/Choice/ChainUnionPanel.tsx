'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { firstMembers, parseNatSet } from '@/lib/set-theory/choice';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Demo 2, fourth tab: the infinite statement as a picture. Inside ℝ, seen as a vector space over ℚ, the
 * sets I₁ = {1}, I₂ = {1, √2}, I₃ = {1, √2, √3}, … (1 and the square roots of the primes) are linearly
 * independent and form a chain, each inside the next. Their union is an upper bound for the chain, and
 * still independent; but it is not maximal, since π can still be added. Zorn's lemma: if every chain
 * has an upper bound, some independent set is maximal, a basis.
 */

const SHOWN = 6;
const PRIMES = (() => {
  const r = parseNatSet('primes');
  return 'set' in r ? firstMembers(r.set, SHOWN - 1) : [];
})();
const ELEMENTS = ['1', ...PRIMES.map((p) => `√${p}`)];

const W = 440;
const H = 230;
const EX = (j: number) => 74 + j * 52;
const EY = 84;

export function ChainUnionPanel() {
  const [stage, setStage] = useState(SHOWN + 1); // 1..SHOWN sets, then SHOWN + 1 adds the union
  const [running, setRunning] = useState(false);
  const carry = useRef(0);

  useAnimationLoop((dt) => {
    carry.current += Math.min(dt, 0.1) * 1.2;
    if (carry.current < 1) return;
    carry.current -= 1;
    const next = Math.min(SHOWN + 1, stage + 1);
    setStage(next);
    if (next >= SHOWN + 1) setRunning(false);
  }, running);

  const sets = Math.min(stage, SHOWN);
  const union = stage > SHOWN;
  const margin = (k: number) => 5 + 5 * k; // rectangle k (1-based) holds elements 0 … k − 1
  const outer = margin(SHOWN) + 16; // the union's rectangle

  const current = `I_${sets} = {${ELEMENTS.slice(0, sets).join(', ')}}`;

  return (
    <>
      <div style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full max-w-[640px]" role="img" aria-label={`A chain of independent sets, each inside the next${union ? ', with their union around them all' : ''}`}>
          {union && (
            <g>
              <rect
                x={EX(0) - 18 - outer}
                y={EY - 14 - outer}
                width={EX(SHOWN - 1) - EX(0) + 36 + 2 * outer + 30}
                height={28 + 2 * outer}
                rx={14}
                fill="none"
                stroke={INK.ordinal}
                strokeWidth={2}
                strokeDasharray="6 4"
              />
              <text x={EX(0) - 18 - outer + 6} y={EY + 14 + outer + 14} fontSize={11} fill={INK.ordinal}>
                the union of the whole chain: an upper bound, still independent
              </text>
              <text x={EX(SHOWN - 1) + 40} y={EY + 5} fontSize={14} fill={INK.ordinal}>
                …
              </text>
            </g>
          )}
          {Array.from({ length: sets }, (_, idx) => sets - idx).map((k) => (
            <g key={k}>
              <rect
                x={EX(0) - 18 - margin(k)}
                y={EY - 14 - margin(k)}
                width={EX(k - 1) - EX(0) + 36 + 2 * margin(k)}
                height={28 + 2 * margin(k)}
                rx={12}
                fill={k === sets && !union ? INK.goodSoft : 'rgba(52, 211, 153, 0.06)'}
                stroke={INK.good}
                strokeWidth={k === sets ? 2 : 1}
                opacity={0.4 + (0.6 * k) / sets}
              />
              <text x={EX(k - 1) + 18 + margin(k) - 4} y={EY - 14 - margin(k) - 4} textAnchor="end" fontSize={10} fill={INK.good}>
                I{String.fromCharCode(0x2080 + k)}
              </text>
            </g>
          ))}
          {ELEMENTS.slice(0, sets).map((e, j) => (
            <g key={e}>
              <rect x={EX(j) - 17} y={EY - 11} width={34} height={22} rx={11} fill={INK.background} stroke={INK.a} strokeWidth={1.5} />
              <text x={EX(j)} y={EY + 4} textAnchor="middle" fontSize={12} fill={INK.text}>
                {e}
              </text>
            </g>
          ))}
          {union && (
            <g>
              <rect x={W - 70} y={H - 36} width={34} height={22} rx={11} fill={INK.background} stroke={INK.missed} strokeWidth={1.5} />
              <text x={W - 53} y={H - 21} textAnchor="middle" fontSize={13} fill={INK.text}>
                π
              </text>
              <text x={W - 78} y={H - 21} textAnchor="end" fontSize={10} fill={INK.missed}>
                outside the span: can still be added
              </text>
            </g>
          )}
        </svg>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            carry.current = 0;
            if (stage >= SHOWN + 1) setStage(1);
            setRunning((r) => !r);
          }}
          onStep={() => setStage((s) => (s >= SHOWN + 1 ? 1 : s + 1))}
          onReset={() => {
            setRunning(false);
            setStage(1);
          }}
        />
        <DemoCallout tone={union ? 'teal' : 'emerald'}>
          {union
            ? 'Every set in the chain is independent over ℚ, and so is their union: any failure of independence would use finitely many numbers, all already in one set of the chain. So the chain has an upper bound. Zorn’s lemma says: when every chain has an upper bound, some element is maximal. Here that is a maximal independent set of real numbers, a basis of ℝ over ℚ. Zorn proves it exists; no one can write one down.'
            : `${current}. Each set is linearly independent over ℚ: no rational combination of these numbers is 0 unless every coefficient is 0. Each set is inside the next, so they form a chain.`}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={sets} label="sets of the chain drawn" />
          <DemoStat value={union ? 'not maximal' : `${sets} numbers`} label={union ? 'the union, since π can still join' : 'in the largest set so far'} />
        </div>
        <Legend>
          <Key colour={INK.good}>the chain I₁ ⊂ I₂ ⊂ I₃ ⊂ …</Key>
          <Key colour={INK.ordinal} dashed>
            their union, an upper bound
          </Key>
          <Key colour={INK.missed}>a number outside the span</Key>
        </Legend>
        <DemoNote>
          The square roots of distinct primes, together with 1, are linearly independent over ℚ, and the span of any set of algebraic numbers contains only algebraic
          numbers, so the transcendental number π lies outside it. The finite tabs above find a maximal object by adding one element at a time; in an infinite
          setting the steps never end, and Zorn’s lemma takes their place.
        </DemoNote>
      </DemoControls>
    </>
  );
}
