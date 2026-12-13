'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type AlgebraCase, type Poly, checkCase, evaluate, formatPoly } from '@/lib/proofs/implications';
import { INK } from '../shared/palette';

/**
 * Pick a statement and a route, direct or contrapositive. The page writes the first and last lines
 * the route needs, and for each case of the middle it expands the algebra and checks it
 * coefficient by coefficient; a route that stalls says where.
 */

type RouteId = 'direct' | 'contrapositive' | 'one-case';

interface Route {
  id: RouteId;
  label: string;
  first: string;
  /** The cases the middle splits into; absent when the route stalls. */
  cases?: AlgebraCase[];
  /** What the remainder means, e.g. "odd". */
  meaning?: string;
  stall?: string;
  last: string;
  verdict: 'works' | 'stalls' | 'leans';
}

interface Claim {
  id: string;
  statement: string;
  /** The expression in n the algebra is about. */
  f: Poly;
  routes: Route[];
}

const CLAIMS: Claim[] = [
  {
    id: 'sq-even',
    statement: 'If n² is even, then n is even.',
    f: [0, 0, 1],
    routes: [
      {
        id: 'direct',
        label: 'Direct',
        first: 'Suppose n² is even, so n² = 2m for some integer m.',
        stall: 'To say anything about n we would have to take a square root, n = √(2m), and nothing about √(2m) shows that n is even without already knowing the answer.',
        last: 'Therefore n is even.',
        verdict: 'stalls',
      },
      {
        id: 'contrapositive',
        label: 'Contrapositive',
        first: 'Suppose n is not even, so n = 2k + 1 for some integer k.',
        cases: [{ mul: 2, add: 1, modulus: 2, residue: 1 }],
        meaning: 'odd',
        last: 'So n² is odd. We have shown: if n is odd then n² is odd, which is the contrapositive of the statement.',
        verdict: 'works',
      },
    ],
  },
  {
    id: 'sq-div3',
    statement: 'If 3 divides n², then 3 divides n.',
    f: [0, 0, 1],
    routes: [
      {
        id: 'direct',
        label: 'Direct',
        first: 'Suppose 3 divides n², so n² = 3m.',
        stall: 'Again the hypothesis is about n², and getting from n² back to n needs a square root. The direct route has nothing to compute with.',
        last: 'Therefore 3 divides n.',
        verdict: 'stalls',
      },
      {
        id: 'contrapositive',
        label: 'Contrapositive',
        first: 'Suppose 3 does not divide n, so n = 3k + 1 or n = 3k + 2.',
        cases: [
          { mul: 3, add: 1, modulus: 3, residue: 1 },
          { mul: 3, add: 2, modulus: 3, residue: 1 },
        ],
        meaning: 'not divisible by 3',
        last: 'In both cases n² leaves remainder 1, so 3 does not divide n². That is the contrapositive.',
        verdict: 'works',
      },
    ],
  },
  {
    id: 'cube',
    statement: 'If n³ + 5 is odd, then n is even.',
    f: [5, 0, 0, 1],
    routes: [
      {
        id: 'direct',
        label: 'Direct',
        first: 'Suppose n³ + 5 is odd, so n³ + 5 = 2m + 1.',
        stall: 'Then n³ = 2(m − 2) is even. Getting from “n³ is even” to “n is even” needs its own lemma, and that lemma is proved by contrapositive.',
        last: 'Therefore n is even.',
        verdict: 'stalls',
      },
      {
        id: 'contrapositive',
        label: 'Contrapositive',
        first: 'Suppose n is not even, so n = 2k + 1.',
        cases: [{ mul: 2, add: 1, modulus: 2, residue: 0 }],
        meaning: 'even',
        last: 'So n³ + 5 is even, not odd. That is the contrapositive.',
        verdict: 'works',
      },
    ],
  },
  {
    id: 'linear',
    statement: 'If 5n + 3 is even, then n is odd.',
    f: [3, 5],
    routes: [
      {
        id: 'direct',
        label: 'Direct',
        first: 'Suppose 5n + 3 is even, so 5n + 3 = 2m.',
        stall: 'Then 5n = 2m − 3 is odd. To finish we need “if 5n is odd then n is odd”, and the natural proof of that is: if n were even, 5n would be even. A contrapositive is hiding inside the direct proof.',
        last: 'Therefore n is odd.',
        verdict: 'leans',
      },
      {
        id: 'contrapositive',
        label: 'Contrapositive',
        first: 'Suppose n is not odd, so n = 2k.',
        cases: [{ mul: 2, add: 0, modulus: 2, residue: 1 }],
        meaning: 'odd',
        last: 'So 5n + 3 is odd, not even. That is the contrapositive.',
        verdict: 'works',
      },
    ],
  },
  {
    id: 'eight',
    statement: 'If n is odd, then 8 divides n² − 1.',
    f: [-1, 0, 1],
    routes: [
      {
        id: 'one-case',
        label: 'Direct, n = 2k + 1',
        first: 'Suppose n is odd, so n = 2k + 1.',
        cases: [{ mul: 2, add: 1, modulus: 8, residue: 0 }],
        meaning: 'divisible by 8',
        last: 'Therefore 8 divides n² − 1.',
        verdict: 'stalls',
      },
      {
        id: 'direct',
        label: 'Direct, two cases',
        first: 'Suppose n is odd, so n = 4j + 1 or n = 4j + 3.',
        cases: [
          { mul: 4, add: 1, modulus: 8, residue: 0 },
          { mul: 4, add: 3, modulus: 8, residue: 0 },
        ],
        meaning: 'divisible by 8',
        last: 'In both cases 8 divides n² − 1.',
        verdict: 'works',
      },
      {
        id: 'contrapositive',
        label: 'Contrapositive',
        first: 'Suppose 8 does not divide n² − 1.',
        stall: 'This says what n² − 1 is not, and gives no formula for n to compute with. Here the hypothesis “n is odd” is the concrete one, so the direct route is the easy road.',
        last: 'Therefore n is even.',
        verdict: 'stalls',
      },
    ],
  },
];

const formatSubstitution = (c: AlgebraCase, v: string) => `${c.mul}${v}${c.add ? ` + ${c.add}` : ''}`;

export function ChooseTheRoute() {
  const [claimId, setClaimId] = useState('sq-even');
  const claim = CLAIMS.find((c) => c.id === claimId)!;
  const [routeId, setRouteId] = useState<RouteId>('contrapositive');
  const route = claim.routes.find((r) => r.id === routeId) ?? claim.routes[0];
  const [k, setK] = useState(3);
  const variable = route.cases && route.cases[0].mul === 4 ? 'j' : 'k';
  const checked = route.cases?.map((c) => checkCase(claim.f, c)) ?? [];
  const failed = checked.find((c) => !c.quotient);
  const fName = formatPoly(claim.f, 'n');

  const steps: { text: string; tone: 'object' | 'holds' | 'fails' | 'step' }[] = [{ text: route.first, tone: 'object' }];
  if (route.stall) steps.push({ text: route.stall, tone: 'fails' });
  for (const c of checked) {
    const sub = formatSubstitution(c, variable);
    const expanded = formatPoly(c.expanded, variable);
    if (c.quotient) {
      const q = formatPoly(c.quotient, variable);
      steps.push({
        text: `n = ${sub}: ${fName} = ${expanded} = ${c.modulus}(${q})${c.residue ? ` + ${c.residue}` : ''}, which is ${route.meaning}.`,
        tone: 'holds',
      });
    } else {
      steps.push({
        text: `n = ${sub}: ${fName} = ${expanded}. Not every coefficient of this${c.residue ? ` minus ${c.residue}` : ''} is divisible by ${c.modulus}, so the algebra alone does not show it is ${route.meaning}.`,
        tone: 'fails',
      });
    }
  }
  if (!route.stall && !failed) steps.push({ text: route.last, tone: 'object' });

  const colour = { object: INK.object, holds: INK.holds, fails: INK.fails, step: INK.step };

  return (
    <DemoFrame>
      <div className="space-y-3 p-4" style={{ background: INK.background, color: INK.text }}>
        <p className="text-sm">
          <span style={{ color: INK.dim }}>To prove: </span>
          {claim.statement}
        </p>
        <ol className="space-y-2 text-sm">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-2">
              <span className="font-mono text-xs" style={{ color: INK.muted, minWidth: '1.5rem' }}>
                {i === 0 ? 'first' : !route.stall && !failed && i === steps.length - 1 ? 'last' : `${i}.`}
              </span>
              <span style={{ color: colour[s.tone] }} className="[overflow-wrap:anywhere]">
                {s.text}
              </span>
            </li>
          ))}
          {(route.stall || failed) && (
            <li className="flex gap-2">
              <span className="font-mono text-xs" style={{ color: INK.muted, minWidth: '1.5rem' }}>
                last
              </span>
              <span style={{ color: INK.dim }}>{route.last} (not reached)</span>
            </li>
          )}
        </ol>
        {checked.length > 0 && (
          <div className="space-y-1 rounded-md p-2 font-mono text-xs" style={{ background: INK.panel }}>
            {checked.map((c, i) => {
              const nValue = c.mul * k + c.add;
              const value = evaluate(c.expanded, k);
              return (
                <p key={i} className="[overflow-wrap:anywhere]">
                  <span style={{ color: INK.highlight }}>
                    {variable} = {k}
                  </span>
                  : n = {nValue}, {fName} = {value} = {c.modulus}·({Math.floor(value / c.modulus)}) + {value - c.modulus * Math.floor(value / c.modulus)}
                </p>
              );
            })}
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Statement" options={CLAIMS.map((c) => ({ value: c.id, label: c.statement }))} value={claimId} onValueChange={setClaimId} />
        <OptionGroup aria-label="Route" options={claim.routes.map((r) => ({ value: r.id, label: r.label }))} value={route.id} onValueChange={setRouteId} />
        <LabeledSlider label={`Try the algebra on one value of ${variable} (yellow)`} value={k} min={-20} max={20} onValueChange={setK} />
        <DemoCallout tone={route.verdict === 'works' && !failed ? 'emerald' : route.verdict === 'leans' ? 'amber' : 'rose'}>
          {route.verdict === 'works' && !failed ? (
            <>
              This route goes through. Each case was expanded symbolically and every coefficient checked, so the identity holds for every integer {variable}, not only the yellow one.
              {route.id === 'contrapositive' ? ' The contrapositive turned a hypothesis about n² or n³ into a formula for n itself, which is what made the algebra possible.' : ''}
            </>
          ) : route.verdict === 'leans' ? (
            <>
              This route can be finished, but only by borrowing a fact whose proof is itself a contrapositive. Switch to the contrapositive to see the one-line version.
            </>
          ) : failed ? (
            <>
              The check fails: with n = {formatSubstitution(failed, variable)} the expression is only shown to be a multiple of 4, not 8. Try {variable} = 1: n = 3 and n² − 1 = 8 works, but the
              algebra needs k(k + 1) to be even, which is a second split into cases. Pick “Direct, two cases”.
            </>
          ) : (
            <>
              This route stalls at line 1. {route.id === 'direct' ? 'The hypothesis is about a power of n and gives no formula for n; try the contrapositive.' : 'The negated conclusion gives nothing concrete; try the direct route.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The checks are symbolic: the page expands f(mk + a) as a polynomial in {variable} and tests whether every coefficient, after taking off the remainder, is divisible by the
          modulus. That proves the identity for all integers at once. The yellow line only illustrates it on one value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
