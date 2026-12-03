'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AddModPPanel } from './AddModPPanel';
import { ClockPanel } from './ClockPanel';
import { FindKPanel } from './FindKPanel';
import { RealCurvePanel } from './RealCurvePanel';
import { DEMO_CURVES, primesFor, type DemoCurve } from './shared';

/**
 * From the real curve to the finite one, in four tabs that share the curve and the prime: the
 * chord-and-tangent rule over the real numbers, the same rule modulo p, the multiples of a point
 * cycling like a clock, and Alice's quick double-and-add against Eve's slow search for k.
 * One panel component per tab, so each canvas mounts fresh.
 */

type Tab = 'real' | 'add' | 'clock' | 'find';

export function FromCurveToClock() {
  const [tab, setTab] = useState<Tab>('add');
  const [curveId, setCurveId] = useState<DemoCurve['id']>('cubic');
  const c = DEMO_CURVES.find((d) => d.id === curveId) ?? DEMO_CURVES[0];
  const primes = useMemo(() => primesFor(c), [c]);
  // Keep the prime when switching curves (both lists hold nearly the same primes).
  const [p, setP] = useState(61);
  const index = Math.max(0, primes.findIndex((q) => q >= p));
  const onPIndex = (i: number) => setP(primes[Math.max(0, Math.min(primes.length - 1, i))]);

  return (
    <DemoFrame>
      <DemoControls className="space-y-3 border-t-0 border-b">
        <OptionGroup<Tab>
          aria-label="View"
          options={[
            { value: 'real', label: 'Real curve' },
            { value: 'add', label: 'Modulo p' },
            { value: 'clock', label: 'The clock' },
            { value: 'find', label: 'Find k' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
        <OptionGroup<DemoCurve['id']>
          aria-label="Curve"
          options={DEMO_CURVES.map((d) => ({ value: d.id, label: d.equation }))}
          value={curveId}
          onValueChange={setCurveId}
        />
      </DemoControls>
      {tab === 'real' && <RealCurvePanel key={c.id} c={c} />}
      {tab === 'add' && <AddModPPanel c={c} primes={primes} pIndex={index} onPIndex={onPIndex} />}
      {tab === 'clock' && <ClockPanel c={c} primes={primes} pIndex={index} onPIndex={onPIndex} />}
      {tab === 'find' && <FindKPanel c={c} primes={primes} pIndex={index} onPIndex={onPIndex} />}
    </DemoFrame>
  );
}
