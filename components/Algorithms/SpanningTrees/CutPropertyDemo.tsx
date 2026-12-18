'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { kruskal, lightestCrossing, neighbourGraph, randomPoints } from '@/lib/algorithms/core/mst';
import { seededRng } from '@/lib/algorithms/core/random';
import { INK } from '../shared/palette';
import { PointBoard } from '../shared/PointBoard';

const N = 14;
const POINTS = randomPoints(N, 5, 0.15);
const EDGES = neighbourGraph(POINTS, 4);
const TREE = new Set(kruskal(N, EDGES).tree);
const START = new Set([0, 1, 2, 3]);

/**
 * The cut property. Tap points to split them into two groups (sky blue and indigo). Every edge
 * between the groups is orange; the lightest of them is always an edge of the minimum spanning
 * tree, which can be shown dashed for comparison.
 */
export function CutPropertyDemo() {
  const [side, setSide] = useState<Set<number>>(START);
  const [showTree, setShowTree] = useState(false);
  const [seed, setSeed] = useState(1);
  const crossing = useMemo(() => EDGES.map((e, k) => (side.has(e.u) !== side.has(e.v) ? k : -1)).filter((k) => k >= 0), [side]);
  const best = useMemo(() => lightestCrossing(EDGES, side), [side]);
  const treeCrossings = crossing.filter((k) => TREE.has(k)).length;

  const toggle = (i: number) =>
    setSide((s) => {
      const t = new Set(s);
      if (t.has(i)) t.delete(i);
      else t.add(i);
      return t;
    });
  const randomCut = () => {
    const rng = seededRng(seed);
    setSeed((s) => s + 1);
    const t = new Set<number>();
    for (let i = 0; i < N; i++) if (rng() < 0.5) t.add(i);
    if (t.size === 0) t.add(0);
    if (t.size === N) t.delete(0);
    setSide(t);
  };

  let callout: string;
  if (side.size === 0 || side.size === N) callout = 'All points are on one side, so nothing crosses. Tap some points to move them to the other group.';
  else if (best < 0) callout = 'No candidate edge crosses this split.';
  else
    callout = `${crossing.length} edges cross the split (orange). The shortest, length ${EDGES[best].w} (emerald), ${TREE.has(best) ? 'is' : 'is not'} in the minimum spanning tree${TREE.has(best) ? ', as the cut property promises, whichever split you choose' : ''}. ${treeCrossings > 1 ? `The tree crosses this split ${treeCrossings} times: the other crossings are needed to join points within the groups.` : 'The tree crosses this split exactly once.'}`;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <PointBoard
          points={POINTS}
          mode="tap"
          onActivate={toggle}
          fill={(i) => (side.has(i) ? INK.frontier : INK.item)}
          height={(w) => Math.max(240, Math.min(360, w * 0.58))}
          radius={9}
          label={`Cut of ${N} points into groups of ${side.size} and ${N - side.size}`}
          under={(X, Y) =>
            EDGES.map((e, k) => {
              const cross = side.has(e.u) !== side.has(e.v);
              const isBest = k === best;
              const inTree = showTree && TREE.has(k);
              if (!cross && !inTree) return <line key={k} x1={X(POINTS[e.u])} y1={Y(POINTS[e.u])} x2={X(POINTS[e.v])} y2={Y(POINTS[e.v])} stroke={INK.axis} strokeOpacity={0.25} />;
              return (
                <g key={k}>
                  {cross && (
                    <line x1={X(POINTS[e.u])} y1={Y(POINTS[e.u])} x2={X(POINTS[e.v])} y2={Y(POINTS[e.v])} stroke={isBest ? INK.done : INK.moving} strokeWidth={isBest ? 4 : 1.8} strokeOpacity={isBest ? 1 : 0.8} />
                  )}
                  {inTree && <line x1={X(POINTS[e.u])} y1={Y(POINTS[e.u])} x2={X(POINTS[e.v])} y2={Y(POINTS[e.v])} stroke={INK.theory} strokeWidth={1.5} strokeDasharray="5 4" />}
                </g>
              );
            })
          }
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={randomCut}>Random split</ActionButton>
          <ActionButton onClick={() => setSide(START)}>Reset</ActionButton>
          <ToggleButton pressed={showTree} onPressedChange={setShowTree}>
            Show the minimum spanning tree
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={crossing.length} label="edges crossing" />
          <DemoStat value={best >= 0 ? EDGES[best].w : '–'} label="shortest crossing" />
          <DemoStat value={treeCrossings} label="tree edges crossing" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Tap a point to move it to the other group, or focus the map and use the arrow keys to choose a point and Space to move it. The dashed slate lines are the tree.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
