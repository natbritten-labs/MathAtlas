'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { MaxSatPanel } from './MaxSatPanel';
import { SetCoverPanel } from './SetCoverPanel';
import { TspPanel } from './TspPanel';
import { VertexCoverPanel } from './VertexCoverPanel';

/**
 * Four NP-hard optimisation problems, each with a polynomial-time algorithm
 * that comes with a guarantee, raced against the true optimum on instances
 * small enough to solve exactly.
 */

type Problem = 'tsp' | 'cover' | 'sat' | 'sets';

const PROBLEMS: Array<{ value: Problem; label: string }> = [
  { value: 'tsp', label: 'Travelling salesman' },
  { value: 'cover', label: 'Vertex cover' },
  { value: 'sat', label: 'MAX-3SAT' },
  { value: 'sets', label: 'Set cover' },
];

export function GoodEnough() {
  const [problem, setProblem] = useState<Problem>('tsp');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup aria-label="Problem" options={PROBLEMS} value={problem} onValueChange={setProblem} />
      </div>
      {problem === 'tsp' ? <TspPanel /> : problem === 'cover' ? <VertexCoverPanel /> : problem === 'sat' ? <MaxSatPanel /> : <SetCoverPanel />}
    </DemoFrame>
  );
}
