'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { clashes } from '@/lib/coloring-plane/graph';
import { namedGraph } from '@/lib/coloring-plane/jobs';
import { Board, GraphView, PaintPicker, plural } from '../shared/Kit';
import { paintName } from '../shared/palette';

const KINDS = [
  { colors: [0, 1, 2, 1, 2, 1, 2], name: 'Two triples' },
  { colors: [0, 1, 2, 1, 2, 1, 3], name: 'One triple' },
  { colors: [0, 1, 2, 1, 3, 2, 3], name: 'Pairs, crossed' },
  { colors: [0, 1, 2, 3, 1, 2, 3], name: 'Pairs, opposite' },
] as const;

const triples = (c: readonly number[]) => [[1, 3, 5], [2, 4, 6]].filter((t) => c[t[0]] >= 0 && t.every((v) => c[v] === c[t[0]]));
const sameKind = (a: readonly number[], b: readonly number[]): boolean => {
  for (let r = 0; r < 6; r++)
    for (const f of [1, -1]) {
      const map = new Map<number, number>();
      const back = new Map<number, number>();
      const fits = Array.from({ length: 6 }, (_, i) => i).every((i) => {
        const [x, y] = [a[1 + ((((r + f * i) % 6) + 6) % 6)], b[1 + i]];
        if (!map.has(x) && !back.has(y)) { map.set(x, y); back.set(y, x); }
        return map.get(x) === y && back.get(y) === x;
      });
      if (fits) return true;
    }
  return false;
};

/** Seven points, four colors, and only four kinds of coloring. The question is whether some triple matches. */
export function ColorTheHexagon() {
  const g = namedGraph('H');
  const [colors, setColors] = useState<number[]>([...KINDS[1].colors]);
  const [paint, setPaint] = useState(3);
  const hot = clashes(g, colors);
  const full = colors.every((c) => c >= 0);
  const trios = triples(colors);
  const kind = full && !hot.length ? KINDS.findIndex((k) => sameKind(colors, k.colors)) : -1;
  return (
    <DemoFrame>
      <Board>
        <GraphView g={g} colors={colors} hot={hot} height={300} radius={16} ringed={trios.flat()} label="A hexagon and its center, seven points, in up to four colors" onPick={(v) => setColors((c) => c.map((x, i) => (i === v ? paint : x)))} />
        <PaintPicker count={4} value={paint} onChange={setPaint} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Kind of coloring" value={kind} onValueChange={(i) => { if (i >= 0) setColors([...KINDS[i].colors]); }} options={KINDS.map((k, i) => ({ value: i, label: k.name }))} />
        <DemoStat value={hot.length ? 'broken' : trios.length || 'none'} label="triples: three alternate corners of one color" alarming={hot.length > 0} />
        <DemoCallout tone={hot.length ? 'rose' : trios.length ? 'amber' : undefined}>
          {hot.length
            ? <>{plural(hot.length, 'edge')} with matching ends. Repaint one of the points on the rose lines.</>
            : !full
              ? <>Give every point a color to see which kind it is.</>
              : trios.length
                ? <>The ringed corners are three alternate corners of color {paintName(colors[trios[0][0]])}. They are √3 apart, so the rule allows it. Call this a triple.</>
                : <>No triple here: each color on the rim appears just twice.</>}
          {!hot.length && full && ' However you paint this hexagon with four colors, it is one of the four kinds above, up to turning, flipping and renaming.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
