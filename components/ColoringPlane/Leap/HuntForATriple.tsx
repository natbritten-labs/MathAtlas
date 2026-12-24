'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { hexagonsOf, namedGraph, noTripleProblem } from '@/lib/coloring-plane/jobs';
import { Board, GraphView, PaintKey, plural } from '../shared/Kit';
import { finished, useSolver } from '../shared/useSolver';
import { Verdict } from '../shared/Verdict';

const LIMIT = 200_000;
const ABOUT = {
  J: 'Thirteen hexagons laid over each other on the triangular grid.',
  K: 'Two copies of J, turned about the center until points two units out are one unit apart.',
  L: 'Two copies of K, turned about a point two units from the center until the points opposite are one unit apart.',
} as const;
type Name = keyof typeof ABOUT;

/** Ask the solver for a four-coloring with no triple in any hexagon. */
export function HuntForATriple() {
  const [name, setName] = useState<Name>('J');
  const g = useMemo(() => namedGraph(name), [name]);
  const hexagons = useMemo(() => hexagonsOf(name), [name]);
  const { run, start, stop, clear } = useSolver();
  const mine = run?.key === name ? run : null;
  const colors = mine?.report?.colors ?? Array<number>(g.n).fill(-1);
  const status = mine?.report?.status;
  return (
    <DemoFrame>
      <Board>
        <GraphView g={g} colors={colors} height={340} dimEdges radius={name === 'J' ? 9 : name === 'K' ? 7 : 5} label={`The graph ${name}: ${plural(g.n, 'point')} and ${plural(g.edges.length, 'edge')}`} />
        {mine?.report?.colors && <PaintKey count={4} shapes={name === 'L'} />}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name} onValueChange={(n) => { setName(n); clear(); }} options={[{ value: 'J', label: 'J, 31 points' }, { value: 'K', label: 'K, 61 points' }, { value: 'L', label: 'L, 121 points' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!!mine && !finished(mine)} onClick={() => start(name, noTripleProblem(name), LIMIT)}>Four colors, no triple: is it possible?</ActionButton>
          <ActionButton disabled={!mine || finished(mine)} onClick={stop}>Stop</ActionButton>
        </div>
        <Verdict run={mine} />
        <DemoCallout tone={status === 'impossible' ? 'amber' : undefined}>
          {!mine
            ? <>{ABOUT[name]} It holds {plural(hexagons.length, 'hexagon')} with {hexagons.length === 1 ? 'its center' : 'their centers'}. Can four colors avoid a triple in every one?</>
            : mine.failed
              ? <>Something went wrong and there is no answer. Try again.</>
              : mine.stopped || status === 'gave-up'
                ? <>No answer. Stopping early proves nothing either way.</>
                : status === 'colorable'
                  ? <>Here is one, and the page has checked every edge. So {name} can dodge all its triples.{name === 'J' ? ' Try K.' : ' Try L.'}</>
                  : status === 'impossible'
                    ? <>There is none. Color these 121 points with four colors in any way you like, and somewhere three alternate corners of a hexagon will match. That is a proof, made just now by your browser.</>
                    : <>Working. Each dead end teaches the solver a combination to avoid.</>}
        </DemoCallout>
        <DemoNote>The solver stops after {LIMIT.toLocaleString('en-US')} dead ends. A coloring is checked again before it is drawn.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
