'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { full } from '@/lib/combinatorics/exact';
import { allDifferent, allOdd, mergeEqual, oddAndDistinct, splitEven } from '@/lib/combinatorics/partitions';
import { below, makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, Words, pressable, tint, useSimLoop, useStill } from '../shared/kit';

/** A bar made of bricks that all have the same odd length. Bricks keep their names while bars join and part. */
interface Bar {
  core: number;
  bricks: number[];
}
const length = (b: Bar) => b.core * b.bricks.length;
const sorted = (bars: Bar[]) => [...bars].sort((a, b) => length(b) - length(a) || b.core - a.core || a.bricks[0] - b.bricks[0]);
const fromOdd = (parts: readonly number[]): Bar[] => sorted(parts.map((core, i) => ({ core, bricks: [i] })));

const merge = (bars: Bar[], i: number): Bar[] | null => {
  const j = bars.findIndex((b, k) => k !== i && length(b) === length(bars[i]));
  if (j < 0) return null;
  const [a, b] = [Math.min(i, j), Math.max(i, j)];
  return sorted([...bars.filter((_, k) => k !== a && k !== b), { core: bars[a].core, bricks: [...bars[a].bricks, ...bars[b].bricks] }]);
};
const cut = (bars: Bar[], i: number): Bar[] | null => {
  const { core, bricks } = bars[i];
  if (bricks.length < 2) return null;
  const half = bricks.length / 2;
  return sorted([...bars.filter((_, k) => k !== i), { core, bricks: bricks.slice(0, half) }, { core, bricks: bricks.slice(half) }]);
};

/** Partitions into odd parts turn into partitions into different parts by joining equal bars, and back by halving. */
export function OddMeetsDistinct() {
  const [n, setN] = useState(18);
  const [bars, setBars] = useState<Bar[]>(() => fromOdd([5, 3, 3, 3, 1, 1, 1, 1]));
  const [tool, setTool] = useState<'join' | 'cut'>('join');
  const [auto, setAuto] = useState<'join' | 'cut' | null>(null);
  const rng = useRef(makeRng(12));
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const still = useStill();
  const parts = bars.map(length);
  const odd = allOdd(parts);
  const different = allDifferent(parts);
  const [oddCount, differentCount] = useMemo(() => oddAndDistinct(n), [n]);

  const next = (now: Bar[], how: 'join' | 'cut'): Bar[] | null => {
    for (let i = 0; i < now.length; i++) {
      const r = (how === 'join' ? merge : cut)(now, i);
      if (r) return r;
    }
    return null;
  };
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.55) return;
    clock.current = 0;
    const r = auto && next(bars, auto);
    if (r) setBars(r);
    else setAuto(null);
  }, auto !== null, box);

  const run = (how: 'join' | 'cut') => {
    if (!still) {
      clock.current = 1;
      setAuto(how);
      return;
    }
    let now = bars;
    for (let r = next(now, how); r; r = next(now, how)) now = r;
    setBars(now);
  };
  const renew = (total = n) => {
    // Odd parts drawn at random; small ones are likelier, so that there is something to join.
    const out: number[] = [];
    let left = total;
    while (left > 0) {
      const most = Math.min(left % 2 ? left : left - 1, 9);
      const v = 1 + 2 * Math.min(below((most + 1) / 2, rng.current), below((most + 1) / 2, rng.current));
      out.push(v);
      left -= v;
    }
    setAuto(null);
    setN(total);
    setBars(fromOdd(out));
  };
  const tap = (i: number) => {
    const r = (tool === 'join' ? merge : cut)(bars, i);
    setAuto(null);
    if (r) setBars(r);
  };
  // Room for every stage between the two ends, so that nothing changes size on the way.
  const rows = splitEven(parts).length;
  const longest = mergeEqual(parts)[0];
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage height={(w) => (w < 480 ? 400 : 430)} label={`${n} as a sum of bars: ${parts.join(' + ')}`}>
          {(w, h) => {
            const rowH = Math.min(46, (h - 32) / rows);
            const unit = (w - 66) / longest;
            const left = 44;
            return (
              <>
                {bars.map((b, i) => {
                  const twin = bars.some((o, k) => k !== i && length(o) === length(b));
                  const can = tool === 'join' ? twin : b.bricks.length > 1;
                  const y = 16 + i * rowH;
                  return (
                    <g key={b.bricks[0]} {...pressable(`Bar of ${length(b)}${can ? (tool === 'join' ? ', join it with an equal bar' : ', cut it in half') : ''}`, () => tap(i))} style={{ transform: `translateY(${y}px)`, transition: still ? undefined : 'transform 0.4s ease' }}>
                      <rect x={0} y={0} width={w} height={rowH} fill="transparent" />
                      <rect x={left - 2} y={1} width={length(b) * unit + 4} height={rowH - 2} rx={5} fill="none" stroke={can ? INK.point : 'transparent'} strokeWidth={2} strokeDasharray="4 3" />
                      <Words x={left - 10} y={rowH / 2} anchor="end" size={14} bold colour={can ? INK.point : INK.text}>{String(length(b))}</Words>
                    </g>
                  );
                })}
                {bars.flatMap((b, i) => b.bricks.map((id, k) => (
                  <g key={`b${id}`} style={{ transform: `translate(${left + k * b.core * unit}px, ${16 + i * rowH}px)`, transition: still ? undefined : 'transform 0.4s ease', pointerEvents: 'none' }}>
                    <rect x={1} y={3} width={b.core * unit - 2} height={rowH - 6} rx={3} fill={tint((b.core - 1) / 2)} fillOpacity={0.85} />
                    {Array.from({ length: b.core - 1 }, (_, q) => <line key={q} x1={(q + 1) * unit} y1={5} x2={(q + 1) * unit} y2={rowH - 5} stroke={INK.background} opacity={0.5} />)}
                  </g>
                ))).sort((a, b) => Number(String(a.key).slice(1)) - Number(String(b.key).slice(1)))}
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <LabeledSlider label="The number n" min={4} max={30} value={n} onValueChange={(v) => renew(v)} />
        <OptionGroup aria-label="What a tap does" value={tool} onValueChange={setTool} options={[{ value: 'join', label: 'Tap joins two equal bars' }, { value: 'cut', label: 'Tap halves an even bar' }]} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => run('join')} disabled={different}>Join until all differ</ActionButton>
          <ActionButton onClick={() => run('cut')} disabled={odd}>Halve until all are odd</ActionButton>
          <ActionButton onClick={() => renew()}>Other odd parts</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={full(oddCount)} label={`partitions of ${n} into odd parts`} />
          <DemoStat value={full(differentCount)} label={`partitions of ${n} into different parts`} tone="cyan" />
        </div>
        <DemoCallout>
          {odd && different
            ? `${parts.join(' + ')} has odd parts and no two alike, so it is its own partner. There is nothing to join and nothing to halve.`
            : different
              ? `All different: ${parts.join(' + ')}. In whatever order you join, you end here, because the number of bricks of each colour written in binary says which bars there must be. Halving leads back to ${splitEven(parts).join(' + ')}.`
              : odd
                ? `All odd: ${parts.join(' + ')}. Joining equal bars leads to ${mergeEqual(parts).join(' + ')}, and to no other partition with different parts.`
                : `On the way: ${parts.join(' + ')}. Some bars are still equal and some are even. Join on, or halve back.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
