'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { LOOP_ORDERS, SMALL_CACHE, coldMisses, simulate, type LoopOrder } from '@/lib/fast-multiplication/cache';
import { Board, Caption, Key, PixelSvg, linear, whole } from '../shared/Kit';
import { INK } from '../shared/palette';

const BLOCKS = [0, 4, 8, 16] as const;
const SIZE = SMALL_CACHE.line * SMALL_CACHE.sets * SMALL_CACHE.ways;

/** The same arithmetic in six loop orders, with and without blocks, through a small simulated cache. */
export function CacheOrders() {
  const [n, setN] = useState(32);
  const [block, setBlock] = useState<number>(0);
  const runs = useMemo(() => LOOP_ORDERS.map((o) => ({ o, run: simulate(n, o, block || n) })), [n, block]);
  const plain = useMemo(() => Object.fromEntries(LOOP_ORDERS.map((o) => [o, simulate(n, o, n).misses])) as Record<LoopOrder, number>, [n]);
  const cold = coldMisses(n);
  const top = Math.max(...LOOP_ORDERS.map((o) => plain[o]));
  const best = runs.reduce((a, b) => (b.run.misses < a.run.misses ? b : a));
  const worst = runs.reduce((a, b) => (b.run.misses > a.run.misses ? b : a));
  return (
    <DemoFrame>
      <Board>
        <Caption>
          Misses, the times a number had to be fetched from slow memory, for each order of the three loops over i, j and k. Every order does exactly the same {whole(n ** 3)} multiplications. The cache holds {SIZE} numbers in lines of{' '}
          {SMALL_CACHE.line}.
        </Caption>
        <PixelSvg height={240} label={`Cache misses for each loop order, n = ${n}`}>
          {(w, h) => {
            const b = { left: 48, right: w - 12, top: 16, bottom: h - 30 };
            const x = linear(0, top * 1.05, b.left, b.right);
            const row = (b.bottom - b.top) / LOOP_ORDERS.length;
            return (
              <>
                {runs.map(({ o, run }, r) => {
                  const y0 = b.top + r * row + 4;
                  const parts = [run.byMatrix[0], run.byMatrix[1], run.byMatrix[2]];
                  let start = b.left;
                  return (
                    <g key={o}>
                      <text x={b.left - 8} y={y0 + row / 2} fontSize={12} textAnchor="end" fill={INK.text} className="font-mono">{o}</text>
                      {block > 0 && <rect x={b.left} y={y0} width={x(plain[o]) - b.left} height={row - 8} fill="none" stroke={INK.faint} strokeDasharray="3 3" />}
                      {parts.map((p, m) => {
                        const wPart = x(p) - b.left;
                        const rect = <rect key={m} x={start} y={y0} width={Math.max(0, wPart)} height={row - 8} fill={[INK.a, INK.b, INK.c][m]} />;
                        start += wPart;
                        return rect;
                      })}
                      <text x={Math.min(start + 4, b.right - 40)} y={y0 + row / 2} fontSize={11} fill={INK.dim}>{whole(run.misses)}</text>
                    </g>
                  );
                })}
                <line x1={x(cold)} x2={x(cold)} y1={b.top} y2={b.bottom} stroke={INK.picked} strokeDasharray="4 3" />
                <text x={x(cold) + 4} y={b.bottom + 18} fontSize={11} fill={INK.picked}>fewest possible</text>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.a, 'misses reading A'], [INK.b, 'reading B'], [INK.c, 'reading and writing C'], [INK.picked, 'each number fetched once'], ...(block ? [[INK.faint, 'without blocks'] as const] : [])]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="n" value={n} min={8} max={64} step={8} onValueChange={setN} />
        <OptionGroup aria-label="Block size" value={block} onValueChange={setBlock} options={BLOCKS.map((s) => ({ value: s, label: s ? `${s} × ${s} blocks` : 'No blocks' }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(best.run.misses)} label={`best, ${best.o}`} tone="emerald" />
          <DemoStat value={whole(worst.run.misses)} label={`worst, ${worst.o}`} tone="rose" />
          <DemoStat value={whole(cold)} label="fewest possible" />
        </div>
        <DemoCallout>
          {3 * n * n <= SIZE
            ? `At n = ${n} all three matrices fit in the cache, so the order hardly matters. Make n bigger.`
            : `${worst.o} misses ${(worst.run.misses / best.run.misses).toFixed(1)} times as often as ${best.o}, for the same arithmetic.${!block ? ' Try blocks.' : 3 * block * block > SIZE ? ` Three ${block} × ${block} blocks no longer fit in the cache together, so these blocks help little.` : ' Blocks keep a small piece of each matrix in the cache while it is used again and again.'}`}
        </DemoCallout>
        <DemoNote>
          A real cache is thousands of times larger, but the pattern is the same: orders whose innermost loop walks along rows, like ikj, use every number of a fetched line; orders that walk down columns fetch a whole line for one number. Fast
          libraries combine blocks at several levels with hand-tuned inner loops, and on real machines this matters more than the count of multiplications.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
