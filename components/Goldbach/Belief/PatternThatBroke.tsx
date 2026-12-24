'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FIRST_FAILURE, liouvilleSums, liouvilleWindow } from '@/lib/goldbach/polya';
import { Board, Key, Plot, pathThrough, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

type View = 'hundred' | 'thousands' | 'million' | 'close' | 'break';
const VIEWS: Record<View, { label: string; from: number; size: number }> = {
  hundred: { label: 'First 100', from: 0, size: 101 },
  thousands: { label: 'First 10,000', from: 0, size: 10_001 },
  million: { label: 'First 2 million', from: 0, size: 2_000_001 },
  close: { label: 'Just before 906.15 million', from: 906_149_000, size: 1200 },
  break: { label: 'A little further', from: 906_150_000, size: 31_000 },
};

/** Pólya’s question: a pattern without exception for 906 million numbers. */
export function PatternThatBroke() {
  const [id, setId] = useState<View>('thousands');
  const v = VIEWS[id];
  const { points, top, at, bottom } = useMemo(() => {
    const L = v.from ? liouvilleWindow(v.from, v.size) : liouvilleSums(v.size - 1);
    let top = -Infinity;
    let at = 0;
    let bottom = 0;
    const points: [number, number][] = [];
    // Keep the highest and lowest value in each of 700 slices, so that no crossing is lost.
    const slice = Math.max(1, Math.floor(v.size / 700));
    for (let i = v.from ? 0 : 2; i < v.size; i += slice) {
      let lo = i;
      let hi = i;
      for (let j = i; j < Math.min(v.size, i + slice); j++) {
        if (L[j] > L[hi]) hi = j;
        if (L[j] < L[lo]) lo = j;
      }
      if (L[hi] > top) [top, at] = [L[hi], hi + v.from];
      bottom = Math.min(bottom, L[lo]);
      for (const j of [Math.min(lo, hi), Math.max(lo, hi)]) points.push([j + v.from, L[j]]);
    }
    return { points, top, at, bottom };
  }, [v]);
  const broken = top > 0;
  const ceiling = Math.max(-bottom * 0.15, 4, top * 1.3);

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={320}
          left={58}
          x={[v.from, v.from + v.size - 1]}
          y={[bottom * 1.08, ceiling]}
          xTicks={(v.from ? [0.1, 0.5, 0.9] : [0, 0.4, 0.8]).map((f) => v.from + Math.round(f * (v.size - 1)))}
          formatX={(t) => (v.from ? `${(t / 1e6).toFixed(id === 'close' ? 3 : 2)}M` : whole(t))}
          formatY={(t) => whole(Math.round(t))}
          xLabel="whole number x"
          yLabel="even kind minus odd kind, up to x"
          label={`The balance from ${v.from} to ${v.from + v.size - 1}. Its highest value is ${top}, at ${at}.`}
        >
          {({ x, y, box }) => (
            <>
              <rect x={box.left} y={box.top} width={box.right - box.left} height={Math.max(0, y(0) - box.top)} fill={INK.bad} opacity={0.12} />
              <line x1={box.left} x2={box.right} y1={y(0)} y2={y(0)} stroke={INK.bad} strokeWidth={1.5} />
              <path d={pathThrough(points.map(([a, b]) => [x(a), y(b)] as const))} fill="none" stroke={INK.sum} strokeWidth={1.5} />
              <circle cx={x(at)} cy={y(top)} r={5} fill={INK.picked} />
            </>
          )}
        </Plot>
        <Key items={[[INK.sum, 'the balance'], [INK.bad, 'forbidden by the pattern: above zero'], [INK.picked, 'highest point in view']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="View" value={id} onValueChange={setId} options={(Object.keys(VIEWS) as View[]).map((k) => ({ value: k, label: VIEWS[k].label }))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(top)} label={`highest balance in view, at x = ${whole(at)}`} alarming={broken} />
          <DemoStat value={broken ? 'broken' : 'holds'} label="the pattern, in this view" tone={broken ? undefined : 'emerald'} alarming={broken} />
        </div>
        <DemoCallout>
          {id === 'break'
            ? `At x = ${whole(FIRST_FAILURE)} the balance is +1. A pattern with over 906 million cases behind it and no exception is false.`
            : id === 'close'
              ? `Still at or below zero, by a narrow margin: the closest approach in this window is ${whole(top)}. Look a little further.`
              : `From x = 2 on, the balance never rises above zero in this view. ${id === 'million' ? 'Two million cases, and it looks as if it is drifting safely away.' : 'Try more numbers.'}`}
        </DemoCallout>
        <DemoNote>Sort whole numbers by how many prime factors they have, counting repeats: 12 = 2 · 2 · 3 has three, an odd number of them. The balance adds 1 for each even kind and takes 1 off for each odd kind. Every value here is computed exactly on this page.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
