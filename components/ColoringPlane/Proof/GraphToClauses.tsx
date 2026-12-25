'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { neighbors } from '@/lib/coloring-plane/graph';
import { namedGraph } from '@/lib/coloring-plane/jobs';
import { clausesOf } from '@/lib/coloring-plane/solver';
import { Board, Caption, GraphView, Panels, whole } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

/** One yes-or-no question for each point and color. The coloring rule becomes a list of short demands. */
export function GraphToClauses() {
  const [name, setName] = useState<'H' | 'spindle' | 'golomb'>('spindle');
  const [k, setK] = useState(3);
  const [v, setV] = useState(0);
  const g = namedGraph(name);
  const at = Math.min(v, g.n - 1);
  const near = useMemo(() => neighbors(g)[at], [g, at]);
  const size = clausesOf({ n: g.n, edges: g.edges, k }).length;
  const big = namedGraph('L');
  const Fact = ({ p, c, not }: { p: number; c: number; not?: boolean }) => (
    <span className="whitespace-nowrap font-mono text-[13px]">{not && <span style={{ color: INK.bad }}>not </span>}{p + 1}<span style={{ color: PAINTS[c] }}>{' is '}{c + 1}</span></span>
  );
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <GraphView g={g} colors={Array<number>(g.n).fill(-1)} height={290} ringed={[at]} bold={near.map((w) => [at, w] as [number, number])} label={`A graph with point ${at + 1} selected`} onPick={setV} />
          <div className="space-y-2">
            <Caption>Point {at + 1} has some color:</Caption>
            <p>{Array.from({ length: k }, (_, c) => <React.Fragment key={c}>{c > 0 && ' or '}<Fact p={at} c={c} /></React.Fragment>)}</p>
            <Caption>It never matches a neighbor:</Caption>
            <ul className="space-y-1">
              {near.slice(0, 3).flatMap((w) => Array.from({ length: k }, (_, c) => <li key={`${w}-${c}`}><Fact p={at} c={c} not /> or <Fact p={w} c={c} not /></li>))}
            </ul>
            {near.length > 3 && <Caption>and {k * (near.length - 3)} more like these for its other neighbors.</Caption>}
          </div>
        </Panels>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name} onValueChange={(n) => { setName(n); setV(0); }} options={[{ value: 'spindle', label: 'Spindle' }, { value: 'golomb', label: 'Golomb' }, { value: 'H', label: 'Hexagon' }]} />
        <LabeledSlider label="Point" value={at + 1} min={1} max={g.n} onValueChange={(n) => setV(n - 1)} />
        <LabeledSlider label="Colors" value={k} min={2} max={5} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={g.n * k} label="yes-or-no questions" />
          <DemoStat value={size} label="demands to meet, all at once" />
        </div>
        <DemoCallout>A solver never sees the plane. It sees {g.n * k} switches and {size} demands, each a list of facts joined by “or”. A setting of the switches that meets every demand is a coloring. If there is none, the graph needs more than {k} colors. The graph L in de Grey’s proof turns into {whole(big.n * 4)} switches and {whole(clausesOf({ n: big.n, edges: big.edges, k: 4 }).length)} demands with four colors.</DemoCallout>
        <DemoNote>Nothing says that a point has only one color. It need not: if two switches for a point are on, either color will do.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
