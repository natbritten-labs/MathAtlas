'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Board, Plane } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const EXACT = (2 * Math.asin(1 / Math.sqrt(12)) * 180) / Math.PI;
type P = readonly [number, number];

/** Two diamonds hinged at one tip. With three colors both far tips copy the hinge, so they had better not be one apart. */
export function SwingTheDiamond() {
  const [angle, setAngle] = useState(20);
  const snapped = Math.abs(angle - EXACT) < 1e-9;
  const diamond = (turn: number): P[] => {
    const at = (r: number, deg: number): P => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
    return [[0, 0], at(1, turn - 30), at(1, turn + 30), at(Math.sqrt(3), turn)];
  };
  const [one, two] = [diamond(90 - angle / 2), diamond(90 + angle / 2)];
  const gap = 2 * Math.sqrt(3) * Math.sin((angle * Math.PI) / 360);
  const dots: { p: P; c: number }[] = [...[one, two].flatMap((d) => [{ p: d[1], c: 1 }, { p: d[2], c: 2 }, { p: d[3], c: 0 }]), { p: [0, 0], c: 0 }];
  return (
    <DemoFrame>
      <Board>
        <Plane height={330} span={[3.4, 2.5]} center={[0, 0.95]} label={`Two diamonds hinged at the bottom, ${angle.toFixed(1)} degrees apart. Their far tips are ${gap.toFixed(3)} units apart and both have the color of the hinge`} onPoint={(x, y) => {
          const deg = Math.abs((Math.atan2(x, Math.max(0.05, y)) * 180) / Math.PI) * 2;
          setAngle(Math.round(Math.min(60, deg) * 10) / 10);
        }}>
          {(v) => {
            const line = (a: P, b: P, key: string, c = 'rgba(226,232,240,0.75)', w = 2) => <line key={key} x1={v.x(a[0])} y1={v.y(a[1])} x2={v.x(b[0])} y2={v.y(b[1])} stroke={c} strokeWidth={w} />;
            return (
              <g>
                <path d={`M${v.x(-1.5)},${v.y(Math.sqrt(0.75))}A${v.unit * Math.sqrt(3)},${v.unit * Math.sqrt(3)} 0 0 1 ${v.x(1.5)},${v.y(Math.sqrt(0.75))}`} fill="none" stroke={PAINTS[0]} strokeDasharray="4 6" strokeWidth={2} opacity={0.7} />
                {[one, two].flatMap((d, k) => [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]].map(([a, b]) => line(d[a], d[b], `${k}${a}${b}`)))}
                {line(one[3], two[3], 'tips', snapped ? INK.bad : INK.dim, snapped ? 5 : 1)}
                {dots.map(({ p, c }, i) => (
                  <g key={i}>
                    <circle cx={v.x(p[0])} cy={v.y(p[1])} r={13} fill={PAINTS[c]} stroke={INK.background} strokeWidth={1.5} />
                    <text x={v.x(p[0])} y={v.y(p[1])} dy="0.36em" textAnchor="middle" fontSize={13} fontWeight={700} fill={INK.background}>{c + 1}</text>
                  </g>
                ))}
              </g>
            );
          }}
        </Plane>
      </Board>
      <DemoControls>
        <LabeledSlider label="Angle between the diamonds" value={Math.round(angle * 10) / 10} min={0} max={60} step={0.1} displayValue={`${angle.toFixed(snapped ? 3 : 1)}°`} onValueChange={setAngle} />
        <ActionButton primary onClick={() => setAngle(EXACT)}>Put the tips exactly one unit apart</ActionButton>
        <DemoStat value={snapped ? '1' : gap.toFixed(3)} label="distance between the far tips" alarming={snapped} />
        <DemoCallout tone={snapped ? 'rose' : undefined}>
          {snapped
            ? <>Now the tips are one unit apart and both are color 1. Three colors have failed. The seven points and eleven unit edges in this picture are the Moser spindle.</>
            : <>In each diamond the hinge is color 1, the middle pair take 2 and 3, and the far tip touches both, so it must be 1 again. {gap < 1 ? 'Open the diamonds until the two tips are one unit apart.' : gap > 1 ? 'You have gone past one unit. Close them a little.' : 'Three colors force both tips to match.'}</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
