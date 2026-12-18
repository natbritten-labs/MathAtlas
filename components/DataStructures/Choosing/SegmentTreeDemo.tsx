'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { seededRng } from '@/lib/algorithms/core/random';
import { COMBINES, buildSegmentTree, foldRange, segmentQuery, segmentUpdate, type CombineName } from '@/lib/data-structures/workload';
import { INK } from '../shared/palette';

const N = 16;
const START = [12, 6, 18, 9, 24, 15, 30, 8, 20, 4, 16, 28, 10, 35, 14, 21];
const show = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** A segment tree over sixteen numbers: any range is answered from a few stored blocks, if the operation is associative. */
export function SegmentTreeDemo() {
  const [values, setValues] = useState(START);
  const [name, setName] = useState<CombineName>('sum');
  const [a, setA] = useState(2);
  const [b, setB] = useState(12);
  const [rewritten, setRewritten] = useState<Set<number>>(new Set());
  const [seed, setSeed] = useState(1);
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const tree = useMemo(() => buildSegmentTree(name, values), [name, values]);
  const q = useMemo(() => segmentQuery(tree, lo, hi), [tree, lo, hi]);
  const truth = foldRange(name, values, lo, hi);
  const right = Math.abs(truth - q.value) < 1e-9;
  const used = new Set(q.used);
  const visited = new Set(q.visited);
  const { associative, label } = COMBINES[name];
  const nodes = tree.lo.flatMap((l, v) => (l >= 0 ? [v] : []));
  const change = (i: number, v: number) => {
    setRewritten(new Set(segmentUpdate(buildSegmentTree(name, values), i, v)));
    setValues((x) => x.map((y, j) => (j === i ? v : y)));
  };
  const clear = () => setRewritten(new Set());
  return (
    <DemoFrame>
      <div className="py-2" style={{ background: INK.background }}>
        <PixelSvg height={206} label={`A segment tree for ${label.toLowerCase()} over ${N} numbers`}>
          {(w) => {
            const c = (w - 8) / N;
            return (
              <g>
                {nodes.map((v) => {
                  const d = Math.floor(Math.log2(v));
                  const x = 4 + tree.lo[v] * c;
                  const width = (tree.hi[v] - tree.lo[v] + 1) * c;
                  const fill = used.has(v) ? (right ? INK.done : INK.wrong) : rewritten.has(v) ? INK.moving : visited.has(v) ? INK.current : d === 4 ? INK.item : 'rgba(34, 211, 238, 0.4)';
                  const dark = used.has(v) || rewritten.has(v) || visited.has(v) || d === 4;
                  return (
                    <g key={v} onClick={d === 4 ? () => change(tree.lo[v], (values[tree.lo[v]] % 40) + 1) : undefined} style={{ cursor: d === 4 ? 'pointer' : undefined }}>
                      <rect x={x + 1} y={4 + d * 38} width={width - 2} height={30} rx={4} fill={fill} />
                      <text x={x + width / 2} y={4 + d * 38 + 19} textAnchor="middle" fontSize={d === 4 ? 10 : 11} fontWeight={700} fill={dark ? INK.background : INK.text} pointerEvents="none">
                        {show(tree.value[v])}
                      </text>
                    </g>
                  );
                })}
                <rect x={4 + lo * c} y={190} width={(hi - lo + 1) * c} height={5} rx={2} fill={INK.pointer} />
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Operation"
          value={name}
          onValueChange={(v) => {
            setName(v);
            clear();
          }}
          options={(Object.keys(COMBINES) as CombineName[]).map((k) => ({ value: k, label: COMBINES[k].label }))}
        />
        <div className="grid grid-cols-2 gap-3">
          <LabeledSlider label="Range from" value={a} min={0} max={N - 1} onValueChange={(v) => { setA(v); clear(); }} />
          <LabeledSlider label="to" value={b} min={0} max={N - 1} onValueChange={(v) => { setB(v); clear(); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => change(lo, (values[lo] % 40) + 1)}>Add 1 to item {lo}</ActionButton>
          <ActionButton
            onClick={() => {
              const rng = seededRng(seed * 19);
              setSeed((s) => s + 1);
              setValues(Array.from({ length: N }, () => 1 + Math.floor(rng() * 40)));
              clear();
            }}
          >
            New numbers
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={show(q.value)} label="answer from the tree" alarming={!right} />
          <DemoStat value={show(truth)} label="combining left to right" />
          <DemoStat value={`${q.used.length} of ${hi - lo + 1}`} label="blocks used, for items in range" />
        </div>
        <DemoCallout tone={right ? undefined : 'rose'}>
          {rewritten.size
            ? `Changing one number rewrote ${rewritten.size} blocks (orange): its own and the one above it on each level. Every other block is still right.`
            : right
              ? `The range from ${lo} to ${hi} splits into ${q.used.length} stored block${q.used.length === 1 ? '' : 's'} (green), so ${q.used.length - 1} combination${q.used.length === 2 ? '' : 's'} replace ${hi - lo}. ${associative ? `It is safe because ${name === 'sum' ? 'addition' : `taking the ${name === 'gcd' ? 'greatest common divisor' : label.toLowerCase()}`} is associative: grouping does not change the result.` : 'This range happens to come out right, but the operation is not associative, so others will not.'}`
              : `Wrong. ${name === 'subtract' ? 'Subtraction' : 'Averaging two numbers'} is not associative: (a ∘ b) ∘ c and a ∘ (b ∘ c) differ, so combining stored blocks is not the same as working from left to right.`}
        </DemoCallout>
        <DemoNote>Each block stores the combination of the numbers below it. Pink: the range asked about. Yellow: blocks opened on the way. Tap a number in the bottom row to add 1 to it (40 wraps round to 1).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
