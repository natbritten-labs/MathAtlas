'use client';

import { useMemo } from 'react';
import { recordSource, SOURCES } from '@/lib/chaos/learning';
import { fmt, INK } from '../shared/kit';
import { Learner, type Lesson } from './Learner';

const { every, exponent, start } = SOURCES.lorenz;
/** A reservoir learns Lorenz's equations from a recording, without being told that there are any. */
export function LearnStormDemo() {
  const lesson = useMemo<Lesson>(() => ({
    data: recordSource(SOURCES.lorenz, start, 7000),
    rows: 4000,
    steps: 600,
    step: every * exponent,
    xTicks: [0, 2, 4, 6, 8, 10],
    xName: 'Lyapunov times: each one multiplies an error by 2.7',
    unit: 'Lyapunov times',
    colour: INK.two,
    truthName: 'Lorenz’s equations',
    plane: [0, 2],
    planeNames: ['x', 'z'],
    say: (typical, good, nodes) =>
      typical < 1.2
        ? `${nodes} nodes are not enough. The network loses the thread almost at once, and the shape that it dreams is not the right one.`
        : `This time the network follows the truth for ${good === null ? 'the whole stretch' : `${fmt(good * every * exponent, 1)} Lyapunov times`}. Then chaos wins, as it must. But compare the two shapes: long after the forecast has failed, the network still dreams the right kind of storm.`,
    note: 'A reservoir: the links between the nodes are drawn by lot and never changed. Only the weights that read the answer off the nodes are fitted.',
  }), []);
  return <Learner id="lorenz" lesson={lesson} />;
}
