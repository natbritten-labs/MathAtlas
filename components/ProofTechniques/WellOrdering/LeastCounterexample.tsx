'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CLAIMS, type ClaimId, checkClaim, claimById, descentChain, searchLeast } from '@/lib/proofs/minimalCounterexample';
import { INK } from '../shared/palette';

/**
 * Pick a claim about whole numbers. A search upward from the start finds its least counterexample
 * if it has one; for the true claims it finds none, and the minimal-counterexample proof is run
 * on the number the reader picks, showing the smaller case a least counterexample would produce.
 */

const COLS = 50;
const MAX_CELLS = 1500;

function proofLine(id: ClaimId, n: number): string {
  const check = checkClaim(id, n);
  if (id === 'prime-factor') {
    return check.smaller === null
      ? `If ${n} were the least counterexample, it could not be prime, since a prime is its own prime factor. ${n} is prime, so it is not a counterexample.`
      : `If ${n} were the least counterexample, then ${check.witness} would show ${check.smaller} < ${n} is not one, so ${check.smaller} has a prime factor, and that prime divides ${n} too. Contradiction.`;
  }
  return check.smaller === null
    ? `${n} is one of the base cases 8 = 3 + 5, 9 = 3 + 3 + 3, 10 = 5 + 5, checked directly.`
    : `If ${n} were the least counterexample, then ${check.smaller} = ${n} − 3 ≥ 8 is smaller, so it is a sum of 3s and 5s; adding one more 3 gives ${n}. Contradiction.`;
}

export function LeastCounterexample() {
  const [id, setId] = useState<ClaimId>('goldbach-odd');
  const [index, setIndex] = useState(0);
  const [searched, setSearched] = useState(false);
  const claim = claimById(id);
  const domain = useMemo(() => claim.domain(claim.limit), [claim]);
  const i = Math.min(index, domain.length - 1);
  const n = domain[i];
  const check = checkClaim(id, n);
  const result = useMemo(() => (searched ? searchLeast(id) : null), [id, searched]);
  const chain = claim.isTrue ? descentChain(id, n) : [];

  const choose = (v: ClaimId) => {
    setId(v);
    setIndex(0);
    setSearched(false);
  };

  const cells = result ? result.checked.slice(-MAX_CELLS) : [];
  const offset = result ? result.checked.length - cells.length : 0;
  const rows = Math.max(1, Math.ceil(cells.length / COLS));
  const cell = 400 / COLS;

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="text-center font-serif text-sm">{claim.statement}</p>
        {result ? (
          <svg viewBox={`0 0 400 ${rows * cell + 4}`} width="100%" role="img" aria-label={`${result.checked.length} cases checked; ${result.least === null ? 'no counterexample found' : `least counterexample ${result.least}`}.`}>
            {cells.map((c, k) => (
              <rect key={k} x={(k % COLS) * cell + 0.5} y={Math.floor(k / COLS) * cell + 0.5} width={cell - 1} height={cell - 1} rx={1} fill={c.n === n ? INK.highlight : c.holds ? INK.holds : INK.fails} fillOpacity={c.holds && c.n !== n ? 0.55 : 1} />
            ))}
          </svg>
        ) : (
          <p className="py-6 text-center text-sm" style={{ color: INK.dim }}>
            Press “Search upward” to test every case in order from the start.
          </p>
        )}
        {result && offset > 0 && (
          <p className="text-xs" style={{ color: INK.dim }}>
            Showing the last {cells.length} of {result.checked.length} cases checked.
          </p>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Claim" options={CLAIMS.map((c) => ({ value: c.id, label: c.label }))} value={id} onValueChange={choose} />
        <LabeledSlider label="Your case n" value={i} min={0} max={domain.length - 1} displayValue={String(n)} onValueChange={setIndex} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSearched(true)} disabled={searched}>
            Search upward from {domain[0]}
          </ActionButton>
          {result?.least != null && (
            <ActionButton onClick={() => setIndex(domain.indexOf(result.least!))}>Go to the least counterexample</ActionButton>
          )}
        </div>
        <p className="text-sm [overflow-wrap:anywhere]" style={{ color: check.holds ? INK.holds : INK.fails }}>
          n = {n}: {check.witness}.
        </p>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={result ? result.checked.length : '–'} label="Cases checked" />
          <DemoStat value={result ? (result.least ?? 'none') : '–'} label="Least counterexample" alarming={result?.least != null} />
          <DemoStat value={claim.isTrue ? chain.length - 1 : '–'} label="Reductions to a smaller case, from n" />
        </div>
        <DemoCallout tone={result?.least != null ? 'rose' : result ? 'emerald' : undefined}>
          {claim.isTrue ? (
            <>
              {proofLine(id, n)} {chain.length > 1 ? `Followed down, the reductions go ${chain.join(' → ')}, and must stop, because whole numbers cannot decrease forever. ` : ''}
              {result
                ? `The search found no counterexample among the first ${result.checked.length} cases, but a search can only ever check finitely many. The argument above, applied to a least counterexample, is what covers them all.`
                : ''}
            </>
          ) : result?.least != null ? (
            <>
              The least counterexample is {result.least}. Any false claim about whole numbers has one, by the well-ordering principle, so searching upward from the start is
              guaranteed to find it eventually, though perhaps not in a lifetime. {id === 'goldbach-odd' ? 'Here every odd composite up to 5775 works, and 5777 does not.' : ''}
              {id === 'fermat-primes' ? ' The first five Fermat numbers, 3, 5, 17, 257 and 65537, are prime. Euler found the factor 641 of the sixth in 1732.' : ''}
            </>
          ) : (
            <>
              This claim is false. Search upward from the start to find its least counterexample, or move the slider and test cases yourself; the rose ones are where it fails.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Every case is tested exactly, factoring by trial division in integer arithmetic. Goldbach’s claim is tested on every odd composite up to {claimById('goldbach-odd').limit},
          and the counterexamples it finds, 5777 and 5993, are the odd composites in OEIS A060003.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
