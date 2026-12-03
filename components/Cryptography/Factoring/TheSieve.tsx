'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { makeSemiprime, quadraticSieve, runFactorer, type QuadraticSieve } from '@/lib/crypto/factoring';
import { IdeaPanel } from './IdeaPanel';
import { MatrixPanel } from './MatrixPanel';
import { RootPanel } from './RootPanel';
import { SievePanel } from './SievePanel';

/**
 * Demo 2: the quadratic sieve, one stage at a time, on a 12-digit semiprime. The whole sieve runs
 * at once (a few milliseconds at this size, with a fixed seed so the server and the browser agree);
 * the stages then show its pieces: the idea on 1649, the sieving, the matrix and the square root.
 */

type Stage = 'idea' | 'sieve' | 'matrix' | 'root';

const STAGES: { value: Stage; label: string }[] = [
  { value: 'idea', label: '1 · The idea' },
  { value: 'sieve', label: '2 · Sieving' },
  { value: 'matrix', label: '3 · The matrix' },
  { value: 'root', label: '4 · Square root and gcd' },
];

/** Digits of the demo number, and the sieve settings that keep the matrix small enough to draw. */
const SIEVE_DIGITS = 12;
const OPTIONS = { baseSize: 20, largePrimes: false, extra: 4 };

export interface SieveRun {
  n: bigint;
  p: bigint;
  q: bigint;
  qs: QuadraticSieve;
}

export function TheSieve() {
  const [stage, setStage] = useState<Stage>('idea');
  const [seed, setSeed] = useState(3);
  const run: SieveRun = useMemo(() => {
    const { n, p, q } = makeSemiprime(seededRng(seed), SIEVE_DIGITS);
    const qs = quadraticSieve(n, OPTIONS);
    runFactorer(qs, 2e8, 1e6);
    return { n, p, q, qs };
  }, [seed]);
  const st = run.qs.state;

  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Stage> aria-label="Stage" options={STAGES} value={stage} onValueChange={setStage} />
          {stage !== 'idea' && <ActionButton onClick={() => setSeed(freshSeed())}>New number</ActionButton>}
        </div>
      </DemoControls>
      {stage === 'idea' && <IdeaPanel />}
      {stage === 'sieve' && <SievePanel key={seed} run={run} />}
      {stage === 'matrix' && <MatrixPanel key={seed} run={run} />}
      {stage === 'root' && <RootPanel key={seed} run={run} />}
      {stage !== 'idea' && (
        <DemoControls>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={st.base.length} label="primes in the factor base" />
            <DemoStat value={`${st.relations.length}`} label={`relations found (from ${st.sieved.toLocaleString('en-GB')} x values sieved)`} />
            <DemoStat value={`${st.tried} of ${st.dependencies.length}`} label="dependencies tried by the sieve" />
            <DemoStat value={run.qs.factor !== null ? run.qs.factor.toString() : '—'} label="factor found" tone="rose" />
          </div>
        </DemoControls>
      )}
    </DemoFrame>
  );
}
