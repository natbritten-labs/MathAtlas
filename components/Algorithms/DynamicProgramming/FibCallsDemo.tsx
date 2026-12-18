'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { countCalls, fibCallTree, fibonacci, naiveFibCalls, type CallNode } from '@/lib/algorithms/core/dp';
import { CountChart } from '../shared/CountChart';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const nf = new Intl.NumberFormat('en-GB');

interface Placed {
  node: CallNode;
  x: number;
  depth: number;
  parent: number;
  order: number;
}

/** Lay the call tree out: leaves left to right, parents centred, numbered in the order the calls happen. */
function layout(root: CallNode): { placed: Placed[]; leaves: number; depth: number } {
  const placed: Placed[] = [];
  let leaves = 0;
  let maxDepth = 0;
  const visit = (node: CallNode, depth: number, parent: number): number => {
    const me = placed.length;
    placed.push({ node, x: 0, depth, parent, order: me });
    maxDepth = Math.max(maxDepth, depth);
    if (!node.children.length) placed[me].x = leaves++;
    else {
      const xs = node.children.map((c) => visit(c, depth + 1, me));
      placed[me].x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    return placed[me].x;
  };
  visit(root, 0, -1);
  return { placed, leaves, depth: maxDepth };
}

/**
 * The calls made by fib(n) = fib(n − 1) + fib(n − 2), plain and memoised. Plain recursion
 * recomputes the same values exponentially often; with a table each value is computed once and
 * later calls (violet) are answered from it.
 */
export function FibCallsDemo() {
  const [n, setN] = useState(7);
  const [memo, setMemo] = useState(false);
  const tree = useMemo(() => fibCallTree(n, memo), [n, memo]);
  const { placed, leaves, depth } = useMemo(() => layout(tree), [tree]);
  const total = countCalls(tree);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, placed.length, placed, memo ? 4 : 16);
  const k = stepper.step;
  const repeats = useMemo(() => {
    // How often each fib(m) is called in the plain recursion.
    const counts = new Map<number, number>();
    for (const p of placed) if (!p.node.cached) counts.set(p.node.n, (counts.get(p.node.n) ?? 0) + 1);
    return counts;
  }, [placed]);
  const chart = useMemo(() => {
    const naive: [number, number][] = [];
    const table: [number, number][] = [];
    for (let m = 1; m <= 40; m++) {
      naive.push([m, naiveFibCalls(m)]);
      table.push([m, 2 * m - 1]);
    }
    return { naive, table };
  }, []);

  let callout: string;
  if (k === 0)
    callout = memo
      ? `With a table, each fib(m) is computed the first time it is asked for and looked up after that. Press Play.`
      : `fib(${n}) calls fib(${n - 1}) and fib(${n - 2}), which call their own two, and so on down to fib(1) and fib(0). Press Play to watch the calls in order.`;
  else if (!stepper.finished) callout = `Call ${k} of ${total}: fib(${placed[k - 1].node.n})${placed[k - 1].node.cached ? ', answered from the table' : ''}.`;
  else if (memo)
    callout = `${total} calls instead of ${nf.format(naiveFibCalls(n))}: each of fib(0) … fib(${n}) is computed once, and each later request (violet) is a table lookup. The work grows linearly in n.`;
  else
    callout = `${nf.format(total)} calls to get fib(${n}) = ${fibonacci(n)}. fib(1) alone was computed ${nf.format(repeats.get(1) ?? 0)} times. The number of calls is 2·fib(${n + 1}) − 1, so it grows like φⁿ ≈ 1.618ⁿ: fib(40) would take ${nf.format(naiveFibCalls(40))} calls.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-2" style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.max(200, Math.min(300, w * 0.48))} label={`Call tree of fib(${n}), ${memo ? 'memoised' : 'plain recursion'}, ${total} calls`}>
          {(w, h) => {
            const X = (x: number) => 14 + (leaves > 1 ? (x / (leaves - 1)) * (w - 28) : (w - 28) / 2);
            const Y = (d: number) => 14 + (depth ? (d / depth) * (h - 30) : 0);
            // Label the calls only when neighbouring leaves are far enough apart for a readable circle.
            const gap = leaves > 1 ? (w - 28) / (leaves - 1) : w;
            const showLabels = placed.length <= 41 && gap >= 15;
            const r = showLabels ? Math.min(10, gap / 2 - 0.5) : placed.length > 120 ? 1.8 : placed.length > 40 ? 3 : 4;
            return (
              <g>
                {placed.map((p, i) =>
                  p.parent >= 0 ? (
                    <line key={`e${i}`} x1={X(placed[p.parent].x)} y1={Y(placed[p.parent].depth)} x2={X(p.x)} y2={Y(p.depth)} stroke={INK.axis} strokeOpacity={i < k ? 0.8 : 0.2} strokeWidth={1} />
                  ) : null,
                )}
                {placed.map((p, i) => {
                  const fill = i === k - 1 ? INK.current : i < k ? (p.node.cached ? INK.special : INK.done) : INK.itemDim;
                  return (
                    <g key={i}>
                      <circle cx={X(p.x)} cy={Y(p.depth)} r={r} fill={showLabels ? INK.panelLight : fill} stroke={fill} strokeWidth={showLabels ? 2 : 0} />
                      {showLabels && (
                        <text x={X(p.x)} y={Y(p.depth) + 4} textAnchor="middle" fontSize={FONT.tick} fill={INK.text}>
                          {p.node.n}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        <CountChart
          series={[
            { label: 'calls, plain recursion', colour: INK.wrong, points: chart.naive },
            { label: 'calls, with a table', colour: INK.done, points: chart.table },
            { label: 'you are here', colour: INK.current, dotsOnly: true, points: [[n, total]] },
          ]}
          logX={false}
          xLabel="n"
          yLabel="calls"
          height={190}
          label="Calls needed for fib(n), plain and memoised"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Method"
          options={[
            { value: 'plain', label: 'Plain recursion' },
            { value: 'memo', label: 'With a table (memoised)' },
          ]}
          value={memo ? 'memo' : 'plain'}
          onValueChange={(v) => setMemo(v === 'memo')}
        />
        <LabeledSlider label="n" value={n} min={2} max={12} onValueChange={setN} />
        <StepControls stepper={stepper} label="calls" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={nf.format(total)} label="calls" />
          <DemoStat value={memo ? n + 1 : repeats.size} label="different values computed" />
          <DemoStat value={String(fibonacci(n))} label={`fib(${n})`} className={WRAP_STAT} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Calls light up in the order they happen. Emerald: computed. Violet: answered from the table. The chart’s vertical axis is logarithmic.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
