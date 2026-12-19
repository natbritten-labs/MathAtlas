'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { randomPoints, type Point } from '@/lib/algorithms/core/mst';
import { doubleTreeTour, heldKarp, nearestNeighbourTour, tourLength, twoOpt } from '@/lib/algorithms/core/tsp';
import { INK } from '../shared/palette';
import { PointBoard } from '../shared/PointBoard';

type Method = 'nn' | 'two-opt' | 'tree' | 'exact';
const EXACT_LIMIT = 13;

/**
 * Fast tours for many cities. Nearest neighbour is quick and often 25% too long; 2-opt then removes
 * crossings; the double-tree tour is guaranteed within twice the optimum. The minimum spanning tree
 * is a lower bound on the best tour, so every ratio to it is an upper bound on the true ratio.
 */
export function HeuristicsDemo() {
  const [n, setN] = useState(60);
  const [seed, setSeed] = useState(3);
  const [points, setPoints] = useState<Point[]>(() => randomPoints(60, 3, 0.03));
  const [method, setMethod] = useState<Method>('two-opt');
  const results = useMemo(() => {
    const nn = nearestNeighbourTour(points);
    const opt = twoOpt(points, nn);
    const tree = doubleTreeTour(points);
    const exact = points.length <= EXACT_LIMIT ? heldKarp(points) : null;
    return {
      nn: { tour: nn, length: tourLength(points, nn) },
      twoOpt: { tour: opt.tour, length: tourLength(points, opt.tour), swaps: opt.swaps },
      tree: { tour: tree.tour, length: tourLength(points, tree.tour), treeLength: tree.treeLength, edges: tree.treeEdges },
      exact,
    };
  }, [points]);
  const lower = results.exact ? results.exact.length : results.tree.treeLength;
  const shown = method === 'nn' ? results.nn : method === 'two-opt' ? results.twoOpt : method === 'tree' ? results.tree : results.exact ? { tour: results.exact.tour.slice(0, -1), length: results.exact.length } : results.twoOpt;
  const ratio = (v: number) => `${(v / lower).toFixed(3)}×`;
  const base = results.exact ? 'the optimum' : 'the spanning tree';

  let callout: string;
  if (method === 'nn')
    callout = `Nearest neighbour always drives to the closest city not yet visited. It is fast, but late in the tour it must cross the map to collect cities it skipped: ${ratio(results.nn.length)} ${base}.`;
  else if (method === 'two-opt')
    callout = `2-opt took the nearest-neighbour tour and made ${results.twoOpt.swaps} swaps, each replacing two crossing or wasteful roads with a shorter pair, until none helps: ${ratio(results.twoOpt.length)} ${base}. No guarantee, but usually within a few percent.`;
  else if (method === 'tree')
    callout = `The double-tree tour walks around the minimum spanning tree (dashed) and skips cities already seen. Shortcuts never lengthen a route, so it is at most twice the tree, and the tree is shorter than any tour: a proven factor of 2. Here ${ratio(results.tree.length)} ${base}.`;
  else
    callout = results.exact
      ? `The true shortest tour, found by Held–Karp dynamic programming in ${new Intl.NumberFormat('en-GB').format(results.exact.states)} table entries. For more than about 25 cities the table no longer fits in memory.`
      : `Exact solutions are computed here only up to ${EXACT_LIMIT} cities; showing the 2-opt tour.`;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <PointBoard
          points={points}
          mode="drag"
          onMove={(i, p) => setPoints((ps) => ps.map((q, j) => (j === i ? p : q)))}
          fill={() => INK.item}
          radius={n > 80 ? 3.5 : 5}
          height={(w) => Math.max(260, Math.min(400, w * 0.62))}
          label={`${points.length} cities and a tour of length ${(shown.length * 100).toFixed(0)}`}
          under={(X, Y) => (
            <g>
              {method === 'tree' &&
                results.tree.edges.map(([u, v], k) => (
                  <line key={k} x1={X(points[u])} y1={Y(points[u])} x2={X(points[v])} y2={Y(points[v])} stroke={INK.theory} strokeDasharray="4 3" strokeWidth={1.2} />
                ))}
              <polygon
                points={shown.tour.map((c) => `${X(points[c])},${Y(points[c])}`).join(' ')}
                fill="none"
                stroke={method === 'exact' && results.exact ? INK.done : INK.data}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            </g>
          )}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Tour"
          options={[
            { value: 'nn', label: 'Nearest neighbour' },
            { value: 'two-opt', label: 'Then 2-opt' },
            { value: 'tree', label: 'Double tree' },
            { value: 'exact', label: `Optimal (≤ ${EXACT_LIMIT} cities)` },
          ]}
          value={method}
          onValueChange={setMethod}
        />
        <LabeledSlider
          label="Number of cities"
          value={n}
          min={6}
          max={150}
          onValueChange={(v) => {
            setN(v);
            setPoints(randomPoints(v, seed, v > 60 ? 0.02 : 0.04));
          }}
        />
        <ActionButton
          onClick={() => {
            setSeed((s) => s + 1);
            setPoints(randomPoints(n, seed + 1, n > 60 ? 0.02 : 0.04));
          }}
        >
          New cities
        </ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={ratio(results.nn.length)} label="nearest neighbour" />
          <DemoStat value={ratio(results.twoOpt.length)} label="2-opt" />
          <DemoStat value={ratio(results.tree.length)} label="double tree" />
          <DemoStat value={results.exact ? '1.000×' : ratio(results.tree.treeLength)} label={results.exact ? 'optimum' : 'spanning tree (a lower bound)'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Ratios are to {base}
          {results.exact ? '' : ', which is shorter than the best tour, so the true ratios are smaller still'}. Drag a city to move it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
