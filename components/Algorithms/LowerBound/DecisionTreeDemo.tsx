'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, FONT } from '@/components/CollatzConjecture/shared/chart';
import { buildDecisionTree, comparisonLowerBound, treeStats, type DecisionNode } from '@/lib/algorithms/core/lower-bound';
import { SORT_NAMES, type SortAlgorithm } from '@/lib/algorithms/core/sorting';
import { INK } from '../shared/palette';

const ALGS: SortAlgorithm[] = ['insertion', 'merge', 'selection', 'bubble'];
const NAMES = 'ABCDEFGH';

interface Placed {
  node: DecisionNode;
  x: number;
  depth: number;
  parent: number;
  /** Was this the "less" branch of its parent? */
  less: boolean;
}

/** Lay the tree out: leaves (and dead ends) evenly from left to right, parents centred over children. */
function layout(root: DecisionNode): Placed[] {
  const out: Placed[] = [];
  let leafX = 0;
  const walk = (node: DecisionNode, depth: number, parent: number, less: boolean): number => {
    const me = out.length;
    out.push({ node, x: 0, depth, parent, less });
    if (node.kind === 'leaf') out[me].x = leafX++;
    else {
      const a = walk(node.less, depth + 1, me, true);
      const b = walk(node.notLess, depth + 1, me, false);
      out[me].x = (out[a].x + out[b].x) / 2;
    }
    return me;
  };
  walk(root, 0, -1, true);
  return out;
}

/** The ordering an input permutation describes, smallest first, as item names. */
const orderText = (input: number[]) =>
  input
    .map((v, p) => [v, p] as const)
    .sort((x, y) => x[0] - y[0])
    .map(([, p]) => NAMES[p])
    .join(' < ');

/**
 * The decision tree of a real sort, built by running it on every ordering of n items. Each
 * internal node is a comparison “is A smaller than B?”; each leaf is one ordering. Tap a leaf to
 * follow the questions that identify it.
 */
export function DecisionTreeDemo() {
  const [alg, setAlg] = useState<SortAlgorithm>('insertion');
  const [n, setN] = useState(3);
  const [picked, setPicked] = useState(0);
  const tree = useMemo(() => buildDecisionTree(alg, n), [alg, n]);
  const stats = useMemo(() => treeStats(tree), [tree]);
  const placed = useMemo(() => (n <= 4 ? layout(tree) : []), [tree, n]);
  const leaves = placed.map((p, i) => [p, i] as const).filter(([p]) => p.node.kind === 'leaf' && p.node.input.length > 0);
  const pick = leaves.length ? leaves[Math.min(picked, leaves.length - 1)][1] : -1;
  const onPath = new Set<number>();
  for (let i = pick; i >= 0; i = placed[i].parent) onPath.add(i);
  const pathQuestions: string[] = [];
  if (pick >= 0) {
    const chain = [...onPath].sort((x, y) => placed[x].depth - placed[y].depth);
    for (let k = 0; k + 1 < chain.length; k++) {
      const node = placed[chain[k]].node;
      if (node.kind === 'compare') pathQuestions.push(`${NAMES[node.i]} < ${NAMES[node.j]}? ${placed[chain[k + 1]].less ? 'yes' : 'no'}`);
    }
  }
  const pickedLeaf = pick >= 0 ? placed[pick].node : null;
  const bound = comparisonLowerBound(n);
  const factorial = stats.leaves;
  const maxX = Math.max(1, ...placed.map((p) => p.x));
  const maxDepth = Math.max(1, ...placed.map((p) => p.depth));

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        {n <= 4 ? (
          <PixelSvg
            height={Math.max(220, 44 * maxDepth + 60)}
            label={`Decision tree of ${SORT_NAMES[alg]} on ${n} items`}
          >
            {(w, h) => {
              const X = (x: number) => 16 + (x / maxX) * (w - 32);
              const Y = (d: number) => 18 + (d / maxDepth) * (h - 60);
              const label = n <= 3 || w / (maxX + 1) > 34;
              return (
                <g>
                  {placed.map((p, i) =>
                    p.parent >= 0 ? (
                      <line
                        key={`e${i}`}
                        x1={X(placed[p.parent].x)}
                        y1={Y(placed[p.parent].depth)}
                        x2={X(p.x)}
                        y2={Y(p.depth)}
                        stroke={onPath.has(i) ? INK.current : p.less ? INK.itemDim : 'rgba(148,163,184,0.3)'}
                        strokeWidth={onPath.has(i) ? 2.5 : 1.2}
                      />
                    ) : null,
                  )}
                  {placed.map((p, i) => {
                    const x = X(p.x);
                    const y = Y(p.depth);
                    if (p.node.kind === 'compare')
                      return (
                        <g key={i}>
                          <rect x={x - (label ? 19 : 5)} y={y - 9} width={label ? 38 : 10} height={18} rx={5} fill={onPath.has(i) ? 'rgba(253,224,71,0.25)' : INK.panelLight} stroke={onPath.has(i) ? INK.current : INK.itemDim} />
                          {label && (
                            <text x={x} y={y + 4} textAnchor="middle" fontSize={FONT.tick} fill={INK.text}>
                              {NAMES[p.node.i]}&lt;{NAMES[p.node.j]}
                            </text>
                          )}
                        </g>
                      );
                    const dead = p.node.input.length === 0;
                    const leafIndex = leaves.findIndex(([, j]) => j === i);
                    return (
                      <g key={i} onClick={() => leafIndex >= 0 && setPicked(leafIndex)} style={{ cursor: dead ? undefined : 'pointer' }} role={dead ? undefined : 'button'} aria-label={dead || p.node.kind !== 'leaf' ? undefined : `Follow ${orderText(p.node.input)}`}>
                        <circle cx={x} cy={y} r={14} fill="transparent" />
                        <circle cx={x} cy={y} r={dead ? 3 : 6} fill={dead ? INK.wrong : i === pick ? INK.done : INK.item} />
                      </g>
                    );
                  })}
                </g>
              );
            }}
          </PixelSvg>
        ) : (
          <div className="flex h-40 items-center justify-center px-4 text-center text-sm" style={{ color: INK.dim }}>
            With {n} items the tree has {factorial.toLocaleString('en-GB')} leaves, too many to draw. The counts below are computed from the full tree.
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Sort" options={ALGS.map((a) => ({ value: a, label: SORT_NAMES[a] }))} value={alg} onValueChange={setAlg} />
        <LabeledSlider label="Number of items n (trees drawn up to 4)" value={n} min={2} max={7} onValueChange={(v) => {
            setN(v);
            setPicked(0);
          }} />
        {n <= 4 && leaves.length > 0 && (
          <LabeledSlider label="Follow the ordering" value={Math.min(picked, leaves.length - 1)} min={0} max={leaves.length - 1} displayValue={pickedLeaf && pickedLeaf.kind === 'leaf' ? orderText(pickedLeaf.input) : ''} onValueChange={setPicked} />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={factorial.toLocaleString('en-GB')} label={`leaves = ${n}! orderings`} />
          <DemoStat value={stats.height} label="height: worst-case comparisons" />
          <DemoStat value={bound} label="⌈log₂ n!⌉, the least possible" />
          <DemoStat value={stats.averageDepth.toFixed(2)} label={`average depth (log₂ n! = ${Math.log2(factorial).toFixed(2)})`} />
        </div>
        <DemoCallout>
          {n <= 4 && pathQuestions.length > 0 && pickedLeaf?.kind === 'leaf' ? (
            <>
              {pathQuestions.join(', ')}: {pathQuestions.length} {pathQuestions.length === 1 ? 'question pins' : 'questions pin'} down {orderText(pickedLeaf.input)}.{' '}
            </>
          ) : null}
          {stats.height === bound
            ? `${SORT_NAMES[alg]} meets the lower bound for n = ${n}: no comparison sort can do better in the worst case.`
            : `${SORT_NAMES[alg]} needs ${stats.height} comparisons in the worst case, ${stats.height - bound} more than the ${bound} that ${factorial} leaves force on any binary tree.`}
          {stats.deadEnds > 0 ? ` The ${stats.deadEnds} rose dots are answers that can never happen: the sort asked a question it already knew the answer to.` : ''}
        </DemoCallout>
        <DemoNote>Built by running the real sort on all n! orderings and recording each comparison. Tap a leaf, or use the slider, to trace its path.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
