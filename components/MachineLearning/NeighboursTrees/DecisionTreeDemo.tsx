'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeDataset, VIEW, type LabeledPoint } from '@/lib/machine-learning/datasets';
import { growTree, treePredict, treeStats, type TreeNode } from '@/lib/machine-learning/neighbours';
import { PlaneView, Legend, shade, type Scales } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { CLASS_HEX, CLASS_RGB, INK } from '../shared/palette';

/**
 * A CART tree grown greedily on Gini impurity, limited to a chosen depth. The plane shows the
 * rectangles the splits cut out; the outline beside it is the same tree as a list of questions.
 */

const DOMAIN = { x0: -VIEW, x1: VIEW, y0: -VIEW, y1: VIEW };
const MAX_DEPTH = 12;
const COLOUR_NAME = ['blue', 'orange'];
type Kind = 'moons' | 'xor' | 'rings';

function data(kind: Kind, seed: number, n: number): LabeledPoint[] {
  return makeDataset(kind, n, kind === 'rings' ? 0.12 : 0.25, seed);
}

const errorOf = (tree: TreeNode, pts: readonly LabeledPoint[]) => pts.filter((p) => treePredict(tree, p.x, p.y) !== p.label).length / Math.max(1, pts.length);

/** Every split as a segment clipped to the rectangle of its node. */
function splitLines(node: TreeNode, box: [number, number, number, number], depth: number, out: { x1: number; y1: number; x2: number; y2: number; depth: number }[]) {
  if (node.leaf) return;
  const [xa, xb, ya, yb] = box;
  if (node.axis === 0) {
    out.push({ x1: node.threshold, y1: ya, x2: node.threshold, y2: yb, depth });
    splitLines(node.left, [xa, node.threshold, ya, yb], depth + 1, out);
    splitLines(node.right, [node.threshold, xb, ya, yb], depth + 1, out);
  } else {
    out.push({ x1: xa, y1: node.threshold, x2: xb, y2: node.threshold, depth });
    splitLines(node.left, [xa, xb, ya, node.threshold], depth + 1, out);
    splitLines(node.right, [xa, xb, node.threshold, yb], depth + 1, out);
  }
}

/** The tree as indented questions, cut off after `limit` lines. */
function outline(node: TreeNode, depth: number, lines: { depth: number; text: string; colour?: string }[], limit: number) {
  if (lines.length >= limit) return;
  if (node.leaf) {
    lines.push({ depth, text: `→ ${COLOUR_NAME[node.label]} (${node.counts.join(' : ')})`, colour: CLASS_HEX[node.label] });
    return;
  }
  const v = node.axis === 0 ? 'x' : 'y';
  lines.push({ depth, text: `${v} < ${node.threshold.toFixed(2)}?  Gini ${node.gini.toFixed(2)}, ${node.counts.join(' : ')}` });
  outline(node.left, depth + 1, lines, limit);
  if (lines.length < limit) lines.push({ depth, text: 'otherwise' });
  outline(node.right, depth + 1, lines, limit);
}

export function DecisionTreeDemo() {
  const [kind, setKind] = useState<Kind>('moons');
  const [depth, setDepth] = useState(3);
  const train = useMemo(() => data(kind, 21, 160), [kind]);
  const test = useMemo(() => data(kind, 22, 600), [kind]);
  const trees = useMemo(() => Array.from({ length: MAX_DEPTH + 1 }, (_, d) => growTree(train, 2, { maxDepth: d })), [train]);
  const tree = trees[depth];
  const curve = trees.map((t, d) => ({ d, train: errorOf(t, train), test: errorOf(t, test) }));
  const best = curve.reduce((b, r) => (r.test < b.test ? r : b), curve[0]);
  const stats = treeStats(tree);
  const here = curve[depth];
  const lines = useMemo(() => {
    const out: { x1: number; y1: number; x2: number; y2: number; depth: number }[] = [];
    splitLines(tree, [-VIEW, VIEW, -VIEW, VIEW], 0, out);
    return out;
  }, [tree]);
  const text = useMemo(() => {
    const out: { depth: number; text: string; colour?: string }[] = [];
    outline(tree, 0, out, 40);
    return out;
  }, [tree]);
  const heat = useMemo(() => (x: number, y: number) => shade(CLASS_RGB[treePredict(tree, x, y)], 0.3), [tree]);
  const pct = (v: number) => `${(100 * v).toFixed(1)}%`;

  let callout: React.ReactNode;
  if (depth === 0) callout = <>Depth 0 is a single leaf: predict the majority class everywhere. Error {pct(here.test)}, the score to beat.</>;
  else if (here.train === 0 && depth > best.d)
    callout = (
      <>
        Every training point is now in a pure leaf ({stats.leaves} leaves), so training error is zero.{' '}
        {here.test > best.test + 0.004 ? `Test error, though, is ${pct(here.test)}, against ${pct(best.test)} at depth ${best.d}.` : `Test error has stopped improving at ${pct(here.test)}.`} The thin
        slivers cut out around single noisy points are the tree memorising its data, not learning anything that carries over.
      </>
    );
  else if (kind === 'xor' && depth === 1)
    callout = (
      <>
        On the checkerboard no single split helps much: each half of the plane holds both classes equally, so the greedy first cut barely lowers the impurity. Greedy growth can
        be short-sighted; a second level fixes it here.
      </>
    );
  else
    callout = (
      <>
        Depth {depth}: {stats.leaves} leaves, training error {pct(here.train)}, test error {pct(here.test)}. Every boundary is made of horizontal and vertical pieces, because every
        question compares one coordinate with a threshold. {depth < best.d ? `Test error keeps falling until depth ${best.d}.` : ''}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={DOMAIN}
          label="Training points and the rectangles cut out by the decision tree's splits"
          heat={heat}
          heatVersion={`${kind}-${depth}`}
          heatCells={96}
          points={train.map((p) => ({ x: p.x, y: p.y, fill: CLASS_HEX[p.label], r: 3.5 }))}
        >
          {({ sx, sy }: Scales) => (
            <g>
              {lines.map((l, i) => (
                <line
                  key={i}
                  x1={sx(l.x1)}
                  y1={sy(l.y1)}
                  x2={sx(l.x2)}
                  y2={sy(l.y2)}
                  stroke={INK.model}
                  strokeOpacity={Math.max(0.25, 1 - l.depth * 0.18)}
                  strokeWidth={Math.max(1, 3 - l.depth * 0.5)}
                />
              ))}
            </g>
          )}
        </PlaneView>
        <Legend
          items={[
            { colour: CLASS_HEX[0], label: 'class 0 (blue)' },
            { colour: CLASS_HEX[1], label: 'class 1 (orange)' },
            { colour: INK.model, label: 'splits, thicker nearer the root', line: true },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<Kind>
          aria-label="Dataset"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: 'moons', label: 'Moons' },
            { value: 'xor', label: 'Checkerboard' },
            { value: 'rings', label: 'Rings' },
          ]}
        />
        <LabeledSlider label="Maximum depth" value={depth} displayValue={String(depth)} min={0} max={MAX_DEPTH} step={1} onValueChange={(v) => setDepth(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={String(stats.leaves)} label="leaves" />
          <DemoStat value={pct(here.train)} label="training error" />
          <DemoStat value={pct(here.test)} label="test error (600 fresh points)" />
        </div>
        <LineChart
          label="Training and test error of the tree against its maximum depth"
          xLabel="maximum depth"
          yLabel="error"
          xDomain={[0, MAX_DEPTH]}
          yDomain={[0, 0.55]}
          vLines={[{ x: depth, colour: INK.pick }]}
          formatY={(v) => `${Math.round(v * 100)}%`}
          series={[
            { points: curve.map((r) => [r.d, r.train] as const), colour: INK.model, dots: true },
            { points: curve.map((r) => [r.d, r.test] as const), colour: INK.test, dots: true },
          ]}
        />
        <Legend
          items={[
            { colour: INK.model, label: 'training error', line: true },
            { colour: INK.test, label: 'test error', line: true },
          ]}
        />
        <div className="max-h-56 overflow-auto rounded border border-border/60 p-2 font-mono text-xs leading-relaxed" style={{ background: INK.panel }} aria-label="The tree as a list of questions">
          {text.map((l, i) => (
            <div key={i} style={{ paddingLeft: `${l.depth * 0.9}rem`, color: l.colour ?? INK.text }} className="whitespace-nowrap">
              {l.text}
            </div>
          ))}
          {text.length >= 40 && <div style={{ color: INK.dim }}>… {stats.leaves} leaves in all</div>}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each node asks whether one coordinate is below a threshold, chosen to make the two halves as pure as possible by Gini impurity; the counts are blue : orange training
          points reaching that node.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
