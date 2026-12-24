'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { seeded } from '@/lib/coloring-plane/near';
import { Board, Caption, PaintKey, PixelSvg, plural } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const ROWS = 60;
const SHOWN = 9;

/** Row n colors the points 0 to n + 8 of a chain, with no regard for the other rows. */
function chains(seed: number): number[][] {
  const random = seeded(seed);
  return Array.from({ length: ROWS }, () => {
    const row: number[] = [];
    for (let i = 0; i < SHOWN; i++) {
      const free = [0, 1, 2].filter((c) => c !== row[i - 1]);
      row.push(free[Math.floor(random() * free.length)]);
    }
    return row;
  });
}

/** Many colorings of finite pieces that disagree, and how to distil one that fits them all. */
export function PiecesThatDisagree() {
  const [seed, setSeed] = useState(1);
  const [steps, setSteps] = useState(0);
  const rows = useMemo(() => chains(seed), [seed]);
  // After each step keep the rows that share the most common color at that point.
  const { keep, chosen } = useMemo(() => {
    let alive = rows.map((_, i) => i);
    const picked: number[] = [];
    for (let s = 0; s < steps; s++) {
      const count = [0, 0, 0];
      for (const i of alive) count[rows[i][s]]++;
      const best = count.indexOf(Math.max(...count));
      picked.push(best);
      alive = alive.filter((i) => rows[i][s] === best);
    }
    return { keep: new Set(alive), chosen: picked };
  }, [rows, steps]);
  return (
    <DemoFrame>
      <Board>
        <Caption>{ROWS} colorings of longer and longer pieces of a chain. Neighbors along a row are one unit apart. Only the first {SHOWN} points of each are drawn.</Caption>
        <PixelSvg height={ROWS * 5 + 44} label={`${ROWS} rows of colored points, of which ${keep.size} are still in play after ${steps} steps`}>
          {(w) => {
            const cell = (w - 8) / SHOWN;
            return (
              <g>
                {rows.map((row, i) => row.map((c, j) => <rect key={`${i}-${j}`} x={4 + j * cell} y={i * 5} width={cell - 3} height={4} fill={PAINTS[c]} opacity={keep.has(i) ? 1 : 0.12} />))}
                {Array.from({ length: SHOWN }, (_, j) => (
                  <g key={j}>
                    <rect x={4 + j * cell} y={ROWS * 5 + 10} width={cell - 3} height={28} rx={4} fill={j < chosen.length ? PAINTS[chosen[j]] : '#1e293b'} />
                    <text x={4 + j * cell + (cell - 3) / 2} y={ROWS * 5 + 29} textAnchor="middle" fontSize={13} fontWeight={700} fill={j < chosen.length ? INK.background : INK.dim}>{j < chosen.length ? chosen[j] + 1 : '?'}</text>
                  </g>
                ))}
              </g>
            );
          }}
        </PixelSvg>
        <PaintKey count={3} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Points settled" value={steps} min={0} max={SHOWN} onValueChange={setSteps} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={steps >= SHOWN} onClick={() => setSteps(steps + 1)}>Settle the next point</ActionButton>
          <ActionButton onClick={() => { setSeed(seed + 1); setSteps(0); }}>New colorings</ActionButton>
        </div>
        <DemoStat value={`${keep.size} of ${ROWS}`} label="rows that agree with the choices so far" />
        <DemoCallout>
          {steps === 0
            ? <>Every row is a fine coloring of its own piece, and they contradict each other. Settle the first point: take its most common color and keep only the rows that use it.</>
            : steps < SHOWN
              ? <>{plural(keep.size, 'row')} left. Neighboring choices always differ, because {keep.size === 1 ? 'a real row has' : 'real rows have'} them side by side.</>
              : <>The bottom row is one coloring that agrees with {plural(keep.size, 'row')} at every point drawn. With infinitely many rows the kept pile would never run out, so the choices could go on for ever.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
