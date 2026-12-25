'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { traceSearch, tryEverything } from '@/lib/coloring-plane/exhaustive';
import { clashes } from '@/lib/coloring-plane/graph';
import { namedGraph } from '@/lib/coloring-plane/jobs';
import { Board, GraphView, PaintPicker, plural } from '../shared/Kit';

const BLANK = Array<number>(7).fill(-1);

/** Color the seven points by hand, with three colors or with four. */
export function ColorTheSpindle() {
  const g = namedGraph('spindle');
  const [k, setK] = useState(3);
  const [colors, setColors] = useState<number[]>([0, 1, 2, 0, 1, 2, -1]);
  const [paint, setPaint] = useState(0);
  const hot = clashes(g, colors);
  const left = colors.filter((c) => c < 0).length;
  const all = useMemo(() => tryEverything(g, k), [g, k]);
  const canFinish = useMemo(() => {
    if (hot.length) return false;
    const start = colors.flatMap((c, v): [number, number][] => (c >= 0 ? [[v, c]] : []));
    return !!traceSearch(g, k, start).answer;
  }, [g, k, colors, hot.length]);
  return (
    <DemoFrame>
      <Board>
        <GraphView g={g} colors={colors} hot={hot} height={320} label="The Moser spindle: seven points joined by eleven edges of length one" onPick={(v) => setColors((c) => c.map((x, i) => (i === v ? paint : x)))} />
        <PaintPicker count={k} value={Math.min(paint, k - 1)} onChange={setPaint} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Colors allowed" value={k} onValueChange={(n) => { setK(n); setPaint(0); setColors((c) => c.map((x) => (x < n ? x : -1))); }} options={[{ value: 3, label: 'Three colors' }, { value: 4, label: 'Four colors' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setColors(BLANK)}>Clear</ActionButton>
          <ActionButton disabled={!canFinish || !left} onClick={() => {
            const start = colors.flatMap((c, v): [number, number][] => (c >= 0 ? [[v, c]] : []));
            const answer = traceSearch(g, k, start).answer;
            if (answer) setColors(answer);
          }}>Finish it for me</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={hot.length} label="edges with matching ends" alarming={hot.length > 0} />
          <DemoStat value={all.count} label={`colorings with at most ${k} colors, not counting renamed ones`} />
        </div>
        <DemoCallout tone={hot.length ? 'rose' : undefined}>
          {hot.length
            ? <>{plural(hot.length, 'edge')} {hot.length === 1 ? 'has' : 'have'} the same color at both ends. Those points are exactly one unit apart.</>
            : left === 0
              ? <>A proper coloring with four colors. So this graph alone cannot rule out four, and says nothing about whether four are enough for the plane.</>
              : canFinish
                ? <>{plural(left, 'point')} to go, and it can still be finished.</>
                : k === 3
                  ? <>{left === 7 ? 'Try it. ' : 'No clash yet, but there is no way to finish. '}The page tried every coloring with three colors, {plural(all.steps, 'placement')} in all, and none survives.</>
                  : <>No clash yet, but the colors already placed leave no way to finish. Change one of them.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
