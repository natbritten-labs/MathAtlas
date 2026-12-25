'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bestTortoise, tortoiseDensity } from '@/lib/coloring-plane/density';
import { Board, Plane, Plot, pathThrough } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const BEST = bestTortoise();
const ROOT = Math.sqrt(3) / 2;

/** Croft's tortoises: shave the discs and they can be packed closer. */
export function CutTheDiscs() {
  const [x, setX] = useState(1);
  const curve = useMemo(() => Array.from({ length: 81 }, (_, i) => { const t = 0.8 + i * 0.0025; return [t, tortoiseDensity(t)] as const; }), []);
  const tortoise = useMemo(() => Array.from({ length: 180 }, (_, i): [number, number] => {
    const a = (i / 180) * 2 * Math.PI;
    const r = Math.min(0.5, ...[0, 1, 2].map((k) => x / 2 / Math.max(1e-9, Math.abs(Math.cos(a - (k * Math.PI) / 3)))));
    return [r * Math.cos(a), r * Math.sin(a)];
  }), [x]);
  const d = tortoiseDensity(x);
  const atBest = Math.abs(x - BEST) < 0.002;
  return (
    <DemoFrame>
      <Board>
        <Plane height={260} span={[5.6, 3.8]} label={`Discs cut to a height of ${x.toFixed(3)}, exactly one unit apart, covering ${(100 * d).toFixed(2)} percent of the plane`} paint={(ctx, v) => {
          const s = 1 + x;
          for (let j = -3; j <= 3; j++)
            for (let i = -5; i <= 5; i++) {
              const [cx, cy] = [(i + j / 2) * s, j * ROOT * s];
              ctx.beginPath();
              tortoise.forEach(([a, b], k) => (k ? ctx.lineTo(v.x(cx + a), v.y(cy + b)) : ctx.moveTo(v.x(cx + a), v.y(cy + b))));
              ctx.closePath();
              ctx.fillStyle = PAINTS[1];
              ctx.fill();
            }
        }}>
          {(v) => (
            <g stroke={INK.picked} strokeWidth={2.5}>
              <line x1={v.x(x / 2)} x2={v.x(x / 2 + 1)} y1={v.y(0)} y2={v.y(0)} />
              <text x={v.x(x / 2 + 0.5)} y={v.y(0) - 8} textAnchor="middle" fontSize={13} stroke="none" fill={INK.picked}>1 unit</text>
            </g>
          )}
        </Plane>
        <Plot height={210} label="Share of the plane covered, against the height of the pieces" x={[0.8, 1]} y={[0.19, 0.24]} yLabel="share of the plane covered" xLabel="height of a piece" yTicks={[0.19, 0.2, 0.21, 0.22, 0.23, 0.24]} formatY={(v) => `${Math.round(100 * v)}%`} formatX={(v) => v.toFixed(2)} onPoint={(t) => setX(Math.round(t * 1000) / 1000)}>
          {(s) => (
            <g>
              <path d={pathThrough(curve.map(([a, b]) => [s.x(a), s.y(b)]))} fill="none" stroke={PAINTS[1]} strokeWidth={2.5} />
              <circle cx={s.x(x)} cy={s.y(d)} r={6} fill={INK.picked} />
            </g>
          )}
        </Plot>
      </Board>
      <DemoControls>
        <LabeledSlider label="Height of a piece, flat side to flat side" value={x} min={0.8} max={1} step={0.001} displayValue={x.toFixed(3)} onValueChange={setX} />
        <ActionButton onClick={() => setX(BEST)}>Croft’s choice</ActionButton>
        <DemoStat value={`${(100 * d).toFixed(3)}%`} label="of the plane has this one color" />
        <DemoCallout>
          {x === 1
            ? <>Whole discs, one unit across and one unit apart. Try shaving six flat sides off each: they get smaller, but their neighbors can move in.</>
            : atBest
              ? <>This is as good as it gets for this family, about 22.94%. Hallard Croft found it in 1967 and called the pieces tortoises. Nobody has found a set that covers more.</>
              : x > BEST
                ? <>Shaving a little helps. The slivers lost are small, and every piece moves closer to its neighbors.</>
                : <>Too much has been cut away now. The pieces lose more than the closer packing gains.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
