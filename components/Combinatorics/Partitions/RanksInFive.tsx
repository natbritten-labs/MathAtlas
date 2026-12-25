'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { crank, partitionsOf, rank, type Partition } from '@/lib/combinatorics/partitions';
import { DemoCallout, INK, Stage, Stepper, Words, pressable, several, tint, useStill } from '../shared/kit';

const STATISTICS = {
  parts: { name: 'number of parts', of: (p: Partition) => p.length },
  rank: { name: 'rank', of: rank },
  crank: { name: 'crank', of: crank },
} as const;
type Statistic = keyof typeof STATISTICS;
const MOST = { 5: 14, 7: 14, 11: 17 } as const;
type Boxes = keyof typeof MOST;

/** All partitions of n fall into boxes by the remainder of a number read off each: Ramanujan's congruences, seen. */
export function RanksInFive() {
  const [boxes, setBoxes] = useState<Boxes>(5);
  const [n, setN] = useState(9);
  const [by, setBy] = useState<Statistic>('rank');
  const [picked, setPicked] = useState<string | null>(null);
  const still = useStill();
  const all = useMemo(() => partitionsOf(n), [n]);
  const { placed, sizes } = useMemo(() => {
    const sizes = new Array<number>(boxes).fill(0);
    const placed = all.map((p) => {
      const b = ((STATISTICS[by].of(p) % boxes) + boxes) % boxes;
      return { p, b, k: sizes[b]++ };
    });
    return { placed, sizes };
  }, [all, boxes, by]);
  const even = sizes.every((s) => s === sizes[0]);
  const tallest = Math.max(...sizes);
  const chosen = all.find((p) => p.join() === picked);
  const special = { 5: n % 5 === 4, 7: n % 7 === 5, 11: n % 11 === 6 }[boxes];
  return (
    <DemoFrame>
      <Stage height={(w) => (w < 480 ? 400 : 440)} label={`The ${all.length} partitions of ${n}, sorted into ${boxes} boxes of ${sizes.join(', ')}`}>
        {(w, h) => {
          const gap = boxes > 7 ? 3 : 6;
          const column = (w - 16) / boxes;
          const inner = column - 2 * gap;
          const depth = h - 62;
          // As many diagrams side by side as make them largest.
          let across = 1;
          let side = 0;
          for (let a = 1; a <= 6; a++) {
            const s = Math.min(inner / a, depth / Math.ceil(tallest / a));
            if (s > side) [across, side] = [a, s];
          }
          side = Math.min(side, 74);
          const unit = (side - 3) / n;
          return (
            <>
              {sizes.map((s, b) => (
                <g key={b}>
                  <rect x={8 + b * column + gap / 2} y={26} width={column - gap} height={h - 56} rx={6} fill={INK.panel} opacity={0.55} stroke={even ? INK.good : INK.axis} />
                  <Words x={8 + (b + 0.5) * column} y={14} size={13} bold colour={INK.dim}>{String(b)}</Words>
                  <Words x={8 + (b + 0.5) * column} y={h - 14} size={15} bold colour={even ? INK.good : INK.text}>{String(s)}</Words>
                </g>
              ))}
              {placed.map(({ p, b, k }) => {
                const x = 8 + b * column + gap + (inner - across * side) / 2 + (k % across) * side;
                const y = h - 32 - (Math.floor(k / across) + 1) * side;
                const key = p.join();
                const on = key === picked;
                return (
                  <g key={key} {...pressable(`${p.join(' + ')}, ${STATISTICS[by].name} ${STATISTICS[by].of(p)}, box ${b}`, () => setPicked(on ? null : key), { pressed: on })} style={{ transform: `translate(${x}px, ${y}px)`, transition: still ? undefined : 'transform 0.7s cubic-bezier(.3,.8,.4,1)' }}>
                    <rect width={side} height={side} fill={on ? INK.pointSoft : 'transparent'} stroke={on ? INK.point : 'none'} rx={3} />
                    <path d={p.map((v, i) => `M${1.5 + unit * (n - p[0]) / 2},${1.5 + (n - p.length + i) * unit}h${v * unit}v${unit * 0.86}h${-v * unit}z`).join('')} fill={tint(b)} />
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Stepper label="Partitions of" value={n} min={2} max={MOST[boxes]} onChange={(v) => { setN(v); setPicked(null); }} />
          <OptionGroup aria-label="Number of boxes" value={boxes} onValueChange={(b) => { setBoxes(b); setN({ 5: 9, 7: 12, 11: 17 }[b]); setPicked(null); }} options={[{ value: 5, label: '5 boxes' }, { value: 7, label: '7' }, { value: 11, label: '11' }]} />
        </div>
        <OptionGroup aria-label="Sort by" value={by} onValueChange={setBy} options={[{ value: 'parts', label: 'Number of parts' }, { value: 'rank', label: 'Rank' }, { value: 'crank', label: 'Crank' }]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={all.length} label={`partitions of ${n}`} />
          <DemoStat value={all.length % boxes === 0 ? `${boxes} × ${all.length / boxes}` : `remainder ${all.length % boxes}`} label={`divided by ${boxes}`} tone={all.length % boxes === 0 ? 'teal' : 'amber'} />
        </div>
        <DemoCallout>
          {chosen
            ? `${chosen.join(' + ')}: ${by === 'parts' ? `it has ${several(chosen.length, 'part')}` : by === 'rank' ? `largest part minus number of parts is ${chosen[0]} − ${chosen.length} = ${String(rank(chosen)).replace('-', '−')}` : chosen.includes(1) ? `it has ${several(chosen.filter((v) => v === 1).length, 'one')} and ${several(chosen.filter((v) => v > chosen.filter((x) => x === 1).length).length, 'part')} larger than that number, so its crank is the difference, ${String(crank(chosen)).replace('-', '−')}` : `it has no ones, so its crank is its largest part, ${crank(chosen)}`}. Dividing by ${boxes} leaves ${((STATISTICS[by].of(chosen) % boxes) + boxes) % boxes}.`
            : even
              ? `All ${boxes} boxes are level${special ? `, and that is no luck: the ${STATISTICS[by].name} does it for every number that leaves ${n % boxes} when divided by ${boxes}` : ''}. So ${boxes} divides ${all.length}.`
              : special
                ? `${all.length} is divisible by ${boxes}, but the ${STATISTICS[by].name} does not show why: the boxes are uneven. Try ${by === 'parts' && boxes !== 11 ? 'the rank' : 'the crank'}.`
                : `${all.length} partitions${all.length % boxes === 0 ? `, which ${boxes} happens to divide` : ` cannot be shared evenly among ${boxes} boxes`}. Ramanujan’s pattern is about the numbers ${{ 5: '4, 9, 14, …', 7: '5, 12, 19, …', 11: '6, 17, 28, …' }[boxes]}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
