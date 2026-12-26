'use client';

import { useMemo } from 'react';
import { CREDIT, STEP_US, wire } from '../Data/signals';
import { fmt, INK } from '../shared/kit';
import { Learner, type Lesson } from './Learner';

/** The same network, given the voltages of a real circuit. */
export function LearnCircuitDemo() {
  const lesson = useMemo<Lesson>(() => {
    const v = [0, 1, 2].map(wire);
    return {
      data: Float64Array.from({ length: 3 * v[0].length }, (_, i) => v[i % 3][Math.floor(i / 3)]),
      rows: 4000,
      steps: 400,
      step: STEP_US,
      xTicks: [0, 2, 4, 6],
      xName: 'microseconds',
      unit: 'microseconds',
      colour: INK.real,
      truthName: 'the real circuit',
      plane: [0, 1],
      planeNames: ['first voltage', 'second voltage'],
      say: (_typical, good, nodes) =>
        nodes < 50
          ? 'With so few nodes the network has hardly any room to remember, and its circuit is a poor copy of the real one.'
          : `Nobody told the network what a transistor is. It has heard ${fmt(4000 * STEP_US, 0)} microseconds of the circuit, and it ${good === null ? 'keeps up for the whole stretch' : `keeps up for ${fmt(good * STEP_US, 2)} microseconds more`}. Real wires bring noise, and three signals do not say everything about the circuit, so it does less well than with Lorenz’s equations.`,
      note: CREDIT,
    };
  }, []);
  return <Learner id="circuit" lesson={lesson} />;
}
