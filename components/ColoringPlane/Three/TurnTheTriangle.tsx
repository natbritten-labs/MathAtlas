'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Board, PaintKey, Plane } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const EXACT = (Math.acos(Math.sqrt(3) / 6) * 180) / Math.PI;
type P = readonly [number, number];
const polar = (r: number, deg: number): P => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];

/** Golomb's graph: a small triangle turns inside a hexagon until three new unit edges appear at once. */
export function TurnTheTriangle() {
  const [turn, setTurn] = useState(45);
  const [corners, setCorners] = useState<'last' | 'only'>('last');
  const snapped = Math.abs(turn - EXACT) < 1e-9;
  const ring = Array.from({ length: 6 }, (_, i) => polar(1, 60 * i));
  const tri = [0, 1, 2].map((i) => polar(1 / Math.sqrt(3), 120 * i + turn));
  const reach = Math.hypot(tri[0][0] - ring[0][0], tri[0][1] - ring[0][1]);
  // The hexagon in three colors: center 1, corners 2 and 3 in turn. The triangle's corners meet the corners numbered 2.
  const triColors = corners === 'last' ? [0, 2, -1] : [0, 2, 3];
  const points: { p: P; c: number }[] = [{ p: [0, 0], c: 0 }, ...ring.map((p, i) => ({ p, c: 1 + (i % 2) })), ...tri.map((p, i) => ({ p, c: triColors[i] }))];
  return (
    <DemoFrame>
      <Board>
        <Plane height={330} span={[2.5, 2.3]} label={`A hexagon with its center and a triangle turned by ${turn.toFixed(1)} degrees inside it. Each triangle corner is ${reach.toFixed(3)} from a hexagon corner`} onPoint={(x, y) => setTurn(Math.round((((Math.atan2(y, x) * 180) / Math.PI + 360) % 120) * 10) / 10)}>
          {(v) => {
            const line = (a: P, b: P, key: string, c = 'rgba(226,232,240,0.7)', w = 2, dash?: string) => <line key={key} x1={v.x(a[0])} y1={v.y(a[1])} x2={v.x(b[0])} y2={v.y(b[1])} stroke={c} strokeWidth={w} strokeDasharray={dash} />;
            return (
              <g>
                {ring.flatMap((p, i) => [line([0, 0], p, `s${i}`), line(p, ring[(i + 1) % 6], `r${i}`)])}
                {tri.map((p, i) => line(p, tri[(i + 1) % 3], `t${i}`, INK.picked, 2.5))}
                {tri.map((p, i) => line(p, ring[2 * i], `j${i}`, snapped ? INK.good : INK.dim, snapped ? 4 : 1.5, snapped ? undefined : '4 5'))}
                {points.map(({ p, c }, i) => (
                  <g key={i}>
                    <circle cx={v.x(p[0])} cy={v.y(p[1])} r={13} fill={c < 0 ? '#334155' : PAINTS[c]} stroke={c < 0 ? INK.bad : INK.background} strokeWidth={c < 0 ? 3 : 1.5} />
                    <text x={v.x(p[0])} y={v.y(p[1])} dy="0.36em" textAnchor="middle" fontSize={13} fontWeight={700} fill={c < 0 ? INK.picked : INK.background}>{c < 0 ? '?' : c + 1}</text>
                  </g>
                ))}
              </g>
            );
          }}
        </Plane>
        <PaintKey count={corners === 'last' ? 3 : 4} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Turn the triangle" value={Math.round(turn * 10) / 10} min={0} max={119.9} step={0.1} displayValue={`${turn.toFixed(snapped ? 3 : 1)}°`} onValueChange={setTurn} />
        <ActionButton primary onClick={() => setTurn(EXACT)}>Lock on at one unit</ActionButton>
        <OptionGroup aria-label="Colors allowed" value={corners} onValueChange={setCorners} options={[{ value: 'last', label: 'Three colors' }, { value: 'only', label: 'Four colors' }]} />
        <DemoStat value={snapped ? '1' : reach.toFixed(3)} label="from each triangle corner to its hexagon corner" />
        <DemoCallout tone={snapped && corners === 'last' ? 'rose' : undefined}>
          {!snapped
            ? <>The triangle has sides of one unit too, so its corners need three different colors. The dashed links count only when they are exactly one unit long. Turn it until they are.</>
            : corners === 'last'
              ? <>Three colors color the hexagon in just one way: 1 in the middle, then 2 and 3 in turn. All three links lead to a 2, so the triangle has only 1 and 3 for three corners. One corner is stuck.</>
              : <>With a fourth color the last corner is happy. Golomb’s graph needs exactly four colors, like the spindle.</>}
        </DemoCallout>
        <DemoNote>The triangle’s corners are 1/√3 from the middle, less than one unit, so they may share the center’s color.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
