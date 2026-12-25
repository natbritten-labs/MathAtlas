'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ringColors, ringRadius } from '@/lib/coloring-plane/strips';
import { Board, PaintKey, Plane } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** On a circle a unit step is a fixed turn. What matters is how many steps bring you home. */
export function WalkTheCircle() {
  const [q, setQ] = useState(7);
  const [round, setRound] = useState(2);
  const [taken, setTaken] = useState(7);
  const top = Math.floor(q / 2);
  const p = Math.min(round, top);
  const d = gcd(p, q);
  const [turns, stops] = [p / d, q / d];
  const r = ringRadius(turns, stops);
  const colors = ringColors(stops);
  const steps = Math.min(taken, stops);
  const at = (i: number): [number, number] => [r * Math.sin((2 * Math.PI * i * turns) / stops), r * Math.cos((2 * Math.PI * i * turns) / stops)];
  const closed = steps === stops;
  const odd = stops % 2 === 1;
  return (
    <DemoFrame>
      <Board>
        <Plane height={320} span={[2 * r + 0.35, 2 * r + 0.35]} label={`A circle of radius ${r.toFixed(3)} with ${steps} unit steps drawn; it takes ${stops} to come home`}>
          {(v) => (
            <g>
              <circle cx={v.x(0)} cy={v.y(0)} r={r * v.unit} fill="none" stroke={INK.faint} strokeWidth={2} />
              {Array.from({ length: steps }, (_, i) => {
                const [a, b] = [at(i), at(i + 1)];
                return <line key={i} x1={v.x(a[0])} y1={v.y(a[1])} x2={v.x(b[0])} y2={v.y(b[1])} stroke={INK.picked} strokeWidth={2} />;
              })}
              {Array.from({ length: Math.min(steps + 1, stops) }, (_, i) => {
                const [x, y] = at(i);
                return (
                  <g key={i}>
                    <circle cx={v.x(x)} cy={v.y(y)} r={12} fill={PAINTS[colors[i]]} stroke={INK.background} strokeWidth={1.5} />
                    <text x={v.x(x)} y={v.y(y)} dy="0.36em" textAnchor="middle" fontSize={12} fontWeight={700} fill={INK.background}>{colors[i] + 1}</text>
                  </g>
                );
              })}
            </g>
          )}
        </Plane>
        <PaintKey count={3} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Steps to come home" value={q} min={2} max={15} displayValue={d > 1 ? `${q}, really ${stops}` : q} onValueChange={(n) => { setQ(n); setTaken(n); }} />
        <LabeledSlider label="Times round on the way" value={p} min={1} max={Math.max(1, top)} onValueChange={setRound} />
        <LabeledSlider label="Steps drawn" value={steps} min={0} max={stops} onValueChange={setTaken} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={r.toFixed(4)} label="radius of this circle" />
          <DemoStat value={odd ? 3 : 2} label="colors it needs" />
        </div>
        <DemoCallout tone={odd && closed ? 'amber' : undefined}>
          {!closed
            ? <>Every step is one unit long, so the colors have to change each time. Keep going until the walk comes home.</>
            : odd
              ? <>Home after {stops} steps, an odd number. Taking 1 and 2 in turn, the last stop would match the first, so it gets a 3. Every point of the circle lies on such a loop, and three colors do for them all.</>
              : <>Home after {stops} steps, an even number, so two colors are enough. {stops === 2 ? 'This is the smallest circle with a unit distance on it: opposite points. A slightly bigger one can need three.' : 'A slightly bigger or smaller circle can need three.'}</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
