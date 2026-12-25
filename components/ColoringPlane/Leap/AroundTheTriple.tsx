'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { middleProblem, namedGraph } from '@/lib/coloring-plane/jobs';
import { Board, GraphView, PaintKey } from '../shared/Kit';
import { finished, useSolver } from '../shared/useSolver';
import { Verdict } from '../shared/Verdict';

const LIMIT = 200_000;
const MIDDLES = [
  { name: 'Two triples', colors: [0, 1, 2, 1, 2, 1, 2], triple: true },
  { name: 'One triple', colors: [0, 1, 2, 1, 2, 1, 3], triple: true },
  { name: 'Pairs, crossed', colors: [0, 1, 2, 1, 3, 2, 3], triple: false },
  { name: 'Pairs, opposite', colors: [0, 1, 2, 3, 1, 2, 3], triple: false },
];

/** Fix the colors of the middle hexagon of a dense graph and ask whether four colors can finish the rest. */
export function AroundTheTriple() {
  const [at, setAt] = useState(0);
  const [asked, setAsked] = useState(false);
  const { run, start, stop, clear } = useSolver();
  const middle = MIDDLES[at];
  const mine = run?.key === middle.name ? run : null;
  // The large graph takes a moment to build, so it waits for the first question.
  const g = useMemo(() => namedGraph(asked ? 'M' : 'H'), [asked]);
  const status = mine?.report?.status;
  const colors = mine?.report?.colors ?? Array.from({ length: g.n }, (_, i) => (i < 7 ? middle.colors[i] : -1));
  return (
    <DemoFrame>
      <Board>
        <GraphView g={g} colors={colors} height={asked ? 380 : 260} ringed={asked ? [0, 1, 2, 3, 4, 5, 6] : []} radius={asked ? 2.4 : 14} label={asked ? 'The graph M: 1,345 points and 8,268 edges, with a hexagon of fixed colors in the middle' : 'The hexagon whose colors are fixed'} />
        <PaintKey count={4} shapes={asked} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Colors of the middle hexagon" value={at} onValueChange={(i) => { setAt(i); clear(); }} options={MIDDLES.map((m, i) => ({ value: i, label: m.name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!!mine && !finished(mine)} onClick={() => { setAsked(true); start(middle.name, middleProblem(middle.colors), LIMIT); }}>Put it in M and finish with four colors</ActionButton>
          <ActionButton disabled={!mine || finished(mine)} onClick={stop}>Stop</ActionButton>
        </div>
        <Verdict run={mine} />
        <DemoCallout tone={status === 'impossible' ? 'amber' : undefined}>
          {!mine
            ? <>M surrounds this hexagon with 1,338 more points, chosen so that the whole is packed with spindles. {middle.triple ? 'The hexagon has a triple. Can the rest be finished?' : 'This hexagon has no triple. Compare it with one that has.'}</>
            : mine.failed
              ? <>Something went wrong and there is no answer. Try again.</>
              : mine.stopped || status === 'gave-up'
                ? <>No answer. That proves nothing either way.</>
                : status === 'colorable'
                  ? <>Finished, and every edge checked. With no triple in the middle, M is no obstacle.</>
                  : status === 'impossible'
                    ? <>Impossible. A hexagon colored like this cannot sit in the middle of M. {!middle.triple ? '' : at === 0 ? 'Now try the other kind, with one triple.' : 'If the kind with two triples fails as well, no triple can ever appear in a four-coloring of the plane.'}</>
                    : <>Working on 1,345 points.</>}
        </DemoCallout>
        <DemoNote>The graph is built here from de Grey’s description, in exact coordinates, and has the 1,345 points he reports. The solver stops after {LIMIT.toLocaleString('en-US')} dead ends.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
