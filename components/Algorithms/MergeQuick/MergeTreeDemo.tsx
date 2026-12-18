'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, FONT } from '@/components/CollatzConjecture/shared/chart';
import { INPUT_SHAPES, makeArray, type InputShape } from '@/lib/algorithms/core/random';
import { runSort } from '@/lib/algorithms/core/sorting';
import { INK } from '../shared/palette';

interface Node {
  lo: number;
  hi: number;
  depth: number;
  comparisons: number;
}

/**
 * Merge sort's recursion tree, with the comparisons each merge actually made. Every level of the
 * tree merges the whole array once, so a level costs at most n − (number of merges) comparisons,
 * and there are ⌈log₂ n⌉ levels.
 */
export function MergeTreeDemo() {
  const [n, setN] = useState(24);
  const [shape, setShape] = useState<InputShape>('random');
  const [seed, setSeed] = useState(1);
  const { nodes, levels, total } = useMemo(() => {
    const run = runSort('merge', makeArray(n, shape, seed), { record: true });
    const counts = new Map<string, number>();
    let key = '';
    for (const e of run.events) {
      if (e.t === 'range') {
        key = `${e.lo},${e.hi}`;
        counts.set(key, 0);
      } else if (e.t === 'compare' && key) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const nodes: Node[] = [];
    const walk = (lo: number, hi: number, depth: number) => {
      nodes.push({ lo, hi, depth, comparisons: counts.get(`${lo},${hi}`) ?? 0 });
      if (hi - lo < 2) return;
      const mid = (lo + hi) >>> 1;
      walk(lo, mid, depth + 1);
      walk(mid, hi, depth + 1);
    };
    walk(0, n, 0);
    const depth = Math.max(...nodes.map((x) => x.depth));
    const levels = Array.from({ length: depth + 1 }, (_, d) => nodes.filter((x) => x.depth === d).reduce((s, x) => s + x.comparisons, 0));
    return { nodes, levels, total: run.comparisons };
  }, [n, shape, seed]);
  const depth = levels.length - 1;
  const busiest = Math.max(...levels);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <PixelSvg height={Math.max(180, 34 * (depth + 1) + 20)} label={`Merge sort recursion tree for ${n} values`}>
          {(w) => {
            const right = 64;
            const scale = (w - 16 - right) / n;
            return (
              <g>
                {nodes.map((x, k) => {
                  const size = x.hi - x.lo;
                  const max = size - 1;
                  const frac = max > 0 ? x.comparisons / max : 0;
                  return (
                    <g key={k}>
                      <rect x={8 + x.lo * scale + 1} y={10 + x.depth * 34} width={Math.max(1, size * scale - 2)} height={24} rx={3} fill={size < 2 ? INK.panelLight : `rgba(251,191,36,${0.15 + 0.6 * frac})`} stroke={INK.grid} />
                      {size >= 2 && size * scale > 20 && (
                        <text x={8 + (x.lo + size / 2) * scale} y={10 + x.depth * 34 + 16} textAnchor="middle" fontSize={FONT.tick} fill={INK.text}>
                          {x.comparisons}
                        </text>
                      )}
                    </g>
                  );
                })}
                {levels.map((c, d) => (
                  <text key={d} x={w - 6} y={10 + d * 34 + 16} textAnchor="end" fontSize={FONT.tick} fill={d === depth ? INK.faint : INK.data}>
                    {d === depth ? 'leaves' : `Σ ${c}`}
                  </text>
                ))}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Input shape" options={INPUT_SHAPES} value={shape} onValueChange={setShape} />
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
          <LabeledSlider label="Number of values" value={n} min={2} max={64} onValueChange={setN} />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New random input</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={depth} label="levels of merging, ⌈log₂ n⌉" />
          <DemoStat value={busiest} label={`busiest level (n = ${n})`} />
          <DemoStat value={total} label="comparisons in all" />
          <DemoStat value={Math.round(n * Math.log2(n))} label="n log₂ n" />
        </div>
        <DemoCallout>
          {shape === 'sorted' || shape === 'reversed'
            ? `On ${shape} input each merge finishes one half before touching the other, so it needs only as many comparisons as the shorter half: ${total} in all, about half of n log₂ n.`
            : `Each box is one merge, labelled with the comparisons it made; a merge of k values needs at most k − 1. Every level merges all ${n} values once, so no level costs more than ${n}, and halving gives ${depth} levels: at most about n log₂ n = ${Math.round(n * Math.log2(n))} comparisons. This run made ${total}.`}
        </DemoCallout>
        <DemoNote>Darker boxes made more comparisons for their size. The single values at the bottom are already sorted and cost nothing.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
