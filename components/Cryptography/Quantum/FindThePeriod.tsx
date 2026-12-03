'use client';

import React, { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { DEMO_NS, orderFindingReduction, randomCoprime } from '@/lib/crypto/quantum-threat';
import { PeriodPanel } from './PeriodPanel';
import { MeasurePanel } from './MeasurePanel';

/**
 * Demo 1: Shor's algorithm with the quantum step simulated. Choose N and a; the first tab finds the
 * period of aˣ mod N by stepping (the slow classical way) and turns it into factors; the second shows
 * the exact measurement probabilities of the period-finding register, samples them, and recovers the
 * period by continued fractions. Each tab is its own component, keyed on N and a so it starts fresh.
 */

type View = 'classical' | 'quantum';

/** The first a ≥ 2 whose period splits N (7 for 15, the textbook choice). */
function defaultA(N: number): number {
  if (N === 15) return 7;
  for (let a = 2; a < N - 1; a++) if (orderFindingReduction(N, a).failure === null) return a;
  return 2;
}

export function FindThePeriod() {
  const [nIndex, setNIndex] = useState(0);
  const N = DEMO_NS[nIndex];
  const [a, setA] = useState(7);
  const [view, setView] = useState<View>('classical');

  const chooseN = (i: number) => {
    setNIndex(i);
    setA(defaultA(DEMO_NS[i]));
  };
  const randomA = () => {
    const next = randomCoprime(N, seededRng(freshSeed()));
    if (next !== null) setA(next);
  };

  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="Step"
          options={[
            { value: 'classical', label: '1. The period, found slowly' },
            { value: 'quantum', label: '2. The quantum step, simulated' },
          ]}
          value={view}
          onValueChange={setView}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="The number to factor, N"
            value={nIndex}
            displayValue={`N = ${N}`}
            min={0}
            max={DEMO_NS.length - 1}
            onValueChange={chooseN}
          />
          <LabeledSlider label="The base, a" value={a} displayValue={`a = ${a}`} min={2} max={N - 2} onValueChange={setA} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={randomA}>Random a coprime to N</ActionButton>
          <ActionButton onClick={() => setA(defaultA(N))}>An a that works</ActionButton>
        </div>
      </DemoControls>
      {view === 'classical' ? <PeriodPanel key={`c-${N}-${a}`} N={N} a={a} /> : <MeasurePanel key={`q-${N}-${a}`} N={N} a={a} />}
    </DemoFrame>
  );
}
