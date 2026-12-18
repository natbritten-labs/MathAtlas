'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { ARRAY_CACHE, strideMisses } from '@/lib/data-structures/memory';
import { Cells } from '../shared/Cells';
import { INK } from '../shared/palette';

const READS = 2048;
const BLOCK = ARRAY_CACHE.blockSize;

/**
 * Read every k-th element of a long array on a cold cache and count misses. Memory arrives in
 * 64-byte blocks, so a stride that stays inside a block gets several reads per miss.
 */
export function StrideDemo() {
  const [stride, setStride] = useState(1);
  const [elem, setElem] = useState(8);
  const curve = useMemo(() => Array.from({ length: 32 }, (_, k) => strideMisses(READS, k + 1, elem)), [elem]);
  const now = curve[stride - 1];
  const perBlock = Math.max(1, BLOCK / (stride * elem));
  const shown = 48;
  const cells = Array.from({ length: shown }, (_, k) => {
    const block = Math.floor((k * elem) / BLOCK);
    const read = k % stride === 0;
    return { text: read ? '•' : '', fill: read ? INK.current : block % 2 ? 'rgba(34,211,238,0.30)' : 'rgba(34,211,238,0.14)', ink: INK.background };
  });
  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <Cells cells={cells} label="The first elements of the array, shaded by 64-byte block; dots are the elements read" indexLabel={null} minCell={20} maxCell={26} />
        <CountChart
          logX={false}
          logY={false}
          yRange={[0, 1.05]}
          xLabel="stride (elements)"
          yLabel="misses per read"
          label="Cache misses per read against stride"
          height={230}
          series={[
            { label: 'measured on the cache simulator', colour: INK.item, points: curve.map((r) => [r.stride, r.missRate]) },
            { label: 'one miss per 64-byte block', colour: INK.theory, dashed: true, points: curve.map((r) => [r.stride, Math.min(1, (r.stride * elem) / BLOCK)]) },
            { label: 'now', colour: INK.current, dotsOnly: true, points: [[stride, now.missRate]] },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Stride: read every k-th element" value={stride} min={1} max={32} onValueChange={setStride} />
        <OptionGroup
          aria-label="Element size"
          value={elem}
          onValueChange={setElem}
          options={[
            { value: 4, label: '4-byte elements' },
            { value: 8, label: '8-byte elements' },
          ]}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={READS} label="elements read" />
          <DemoStat value={now.misses} label="cache misses" />
          <DemoStat value={`${(now.missRate * 100).toFixed(0)}%`} label="of reads miss" alarming={now.missRate >= 1} />
        </div>
        <DemoCallout>
          {now.missRate >= 1
            ? `Each read is ${stride * elem} bytes past the last, at least a whole block, so every read misses: the cache fetches ${BLOCK} bytes and the program uses ${elem} of them.`
            : `Reads are ${stride * elem} bytes apart, so each ${BLOCK}-byte block the cache fetches serves ${Number.isInteger(perBlock) ? perBlock : `about ${perBlock.toFixed(1)}`} read${perBlock === 1 ? '' : 's'}: ${(now.missRate * 100).toFixed(0)}% miss. ${stride === 1 ? 'This is why scanning an array in order is so fast.' : 'Make the stride larger and the reads per block fall.'}`}
        </DemoCallout>
        <DemoNote>A 2 KB, two-way cache with 64-byte blocks, least recently used replacement, starting empty. A miss costs a trip to main memory, about a hundred times slower than a hit.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
