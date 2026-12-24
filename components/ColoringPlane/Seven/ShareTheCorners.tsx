'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { cellOf, centerOf } from '@/lib/coloring-plane/tiles';
import { Board, Caption, Plane, Stick } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';
import { drawTiles, sevenPatch, tiling } from '../shared/pictures';

/** Corners of a tile are numbered from the upper right, counterclockwise. Odd and even ones are shared by different trios. */
const NAMES = ['upper right', 'top', 'upper left', 'lower left', 'bottom', 'lower right'];

/** Hexagons exactly one unit across: every corner belongs to one of three hexagons, and one choice in three goes wrong. */
export function ShareTheCorners() {
  const t = useMemo(() => tiling('hexagons', 1), []);
  const [a, setA] = useState(1);
  const [b, setB] = useState(4);
  const bad = Math.abs(a - b) === 3;
  const near = [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  return (
    <DemoFrame>
      <Board>
        <Plane height={320} span={[2.7, 2.5]} label={`Hexagons one unit across. Each owns its ${NAMES[a]} and its ${NAMES[b]} corner`} paint={(ctx, v) => drawTiles(ctx, v, t, (i, j) => sevenPatch()[cellOf(i, j)], { numbers: false })}>
          {(v) => (
            <g>
              {near.map(([i, j]) => {
                const [cx, cy] = centerOf(t, i, j);
                const c = sevenPatch()[cellOf(i, j)];
                return (
                  <g key={`${i},${j}`}>
                    <text x={v.x(cx)} y={v.y(cy)} dy="0.36em" textAnchor="middle" fontWeight={700} fontSize={15} fill={INK.background}>{c + 1}</text>
                    {[a, b].map((k) => <circle key={k} cx={v.x(cx + t.polygon[k][0])} cy={v.y(cy + t.polygon[k][1])} r={8} fill={PAINTS[c]} stroke={INK.background} strokeWidth={3} />)}
                  </g>
                );
              })}
              {bad && <Stick v={v} a={t.polygon[a]} b={t.polygon[b]} clash />}
            </g>
          )}
        </Plane>
        <Caption>Each dot has the color of the hexagon that owns that corner.</Caption>
      </Board>
      <DemoControls>
        <p className="text-xs text-muted-foreground">First corner each hexagon owns</p>
        <OptionGroup aria-label="First corner" value={a} onValueChange={setA} options={[1, 3, 5].map((k) => ({ value: k, label: NAMES[k] }))} />
        <p className="text-xs text-muted-foreground">Second corner each hexagon owns</p>
        <OptionGroup aria-label="Second corner" value={b} onValueChange={setB} options={[0, 2, 4].map((k) => ({ value: k, label: NAMES[k] }))} />
        <DemoStat value={bad ? 'opposite' : 'not opposite'} label="the two corners each hexagon owns" alarming={bad} />
        <DemoCallout tone={bad ? 'rose' : undefined}>
          {bad
            ? <>Opposite corners are exactly one unit apart, and each hexagon now owns both. One pair of points per hexagon breaks the rule, which is as bad as a million.</>
            : <>No hexagon owns two opposite corners, and corners are the only points of a hexagon one unit apart. With each side given to one of its two hexagons, seven colors work at size exactly 1.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
