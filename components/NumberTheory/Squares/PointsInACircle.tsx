'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { pointsInside } from '@/lib/number-theory/squares';
import { Axes, Board, Caption, Key, Panels, PixelSvg, Reading, Readings, Stage, clamp, count, linear, niceTicks } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const MOST = 400;

/** Whole points inside a circle against its area: Gauss's circle problem. */
export function PointsInACircle() {
  const [r10, setR10] = useState(123);
  const r = r10 / 10;
  const inside = pointsInside(Math.floor(r * r + 1e-9));
  const area = Math.PI * r * r;
  const error = inside - area;
  // The error at 1600 radii up to the largest, once.
  const curve = useMemo(() => Array.from({ length: 1600 }, (_, i) => { const q = ((i + 1) / 1600) * MOST; return [q, pointsInside(Math.floor(q * q)) - Math.PI * q * q] as const; }), []);
  const [reach, setReach] = useState(100);
  const seen = useMemo(() => (reach < 100 ? Array.from({ length: 1000 }, (_, i) => { const q = ((i + 1) / 1000) * reach; return [q, pointsInside(Math.floor(q * q)) - Math.PI * q * q] as const; }) : curve.filter(([q]) => q <= reach)), [curve, reach]);
  const high = Math.max(4, ...seen.map(([, e]) => Math.abs(e))) * 1.15;
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>One unit square for each whole point inside. They stick out here and leave gaps there.</Caption>
            <Stage
              height="clamp(280px, 42vw, 380px)"
              label={`A circle of radius ${r} with ${inside} whole points inside.`}
              deps={[r10]}
              onDrag={(p) => setR10(clamp(Math.round((Math.hypot(p.x - p.w / 2, p.y - p.h / 2) / (Math.min(p.w, p.h) / 2)) * 200), 5, 200))}
              onNudge={(a, b) => setR10(clamp(r10 + a + 10 * b, 5, 200))}
              draw={(ctx, w, h) => {
                const s = Math.min(w, h) / 2 / Math.max(6, r + 1.2);
                const top = Math.floor(r);
                for (let x = -top; x <= top; x++) for (let y = -top; y <= top; y++) {
                  if (x * x + y * y > r * r + 1e-9) continue;
                  ctx.fillStyle = (x + y) % 2 ? alpha(INK.prime, 0.55) : alpha(INK.prime, 0.38);
                  ctx.fillRect(w / 2 + (x - 0.5) * s, h / 2 + (y - 0.5) * s, s, s);
                  if (s > 7) { ctx.fillStyle = INK.background; ctx.fillRect(w / 2 + x * s - 1.2, h / 2 + y * s - 1.2, 2.4, 2.4); }
                }
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, r * s, 0, 7);
                ctx.strokeStyle = INK.white;
                ctx.lineWidth = 2;
                ctx.stroke();
              }}
            />
          </div>
          <div>
            <Caption>Points minus area, for every radius up to {reach}</Caption>
            <PixelSvg height={(w) => clamp(w * 0.8, 260, 380)} label="The error against the radius">
              {(w, h) => {
                const b = { left: 44, right: w - 10, top: 26, bottom: h - 34 };
                const [x, y] = [linear(0, reach, b.left, b.right), linear(-high, high, b.bottom, b.top)];
                const edge = (sign: number) => Array.from({ length: 60 }, (_, i) => { const q = ((i + 1) / 60) * reach; return `${x(q)},${y(clamp(sign * 2.6 * Math.sqrt(q), -high, high))}`; }).join(' ');
                return (
                  <>
                    <Axes box={b} x={x} y={y} xTicks={niceTicks(0, reach, 4)} yTicks={niceTicks(-high, high, 5)} xLabel="radius" yLabel="points − area" />
                    <polyline points={edge(1)} fill="none" stroke={INK.good} strokeDasharray="6 4" />
                    <polyline points={edge(-1)} fill="none" stroke={INK.good} strokeDasharray="6 4" />
                    <polyline points={seen.map(([q, e]) => `${x(q).toFixed(1)},${y(e).toFixed(1)}`).join(' ')} fill="none" stroke={INK.prime} strokeWidth={1} />
                    {r <= reach && <circle cx={x(r)} cy={y(clamp(error, -high, high))} r={5.5} fill={INK.white} stroke={INK.background} />}
                  </>
                );
              }}
            </PixelSvg>
            <Key items={[[INK.prime, 'error'], [INK.good, '±2.6 √radius, for comparison']]} />
          </div>
        </Panels>
        <Readings>
          <Reading name="Radius">{r.toFixed(1)}</Reading>
          <Reading name="Points inside" colour={INK.prime}>{count(inside)}</Reading>
          <Reading name="Area π r²">{area.toFixed(2)}</Reading>
          <Reading name="Points / r²">{(inside / (r * r)).toFixed(4)}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Radius" value={r10} displayValue={r.toFixed(1)} min={5} max={200} onValueChange={setR10} />
          <LabeledSlider label="Plot errors up to radius" value={reach} min={10} max={MOST} step={10} tone="blue" onValueChange={setReach} />
        </div>
        <DemoCallout>{`At radius ${r.toFixed(1)} there are ${count(inside)} points and the area is ${area.toFixed(1)}, so the count is ${error >= 0 ? 'over' : 'under'} by ${Math.abs(error).toFixed(1)}. Points inside divided by r² is a slow way to work out π.`}</DemoCallout>
        <DemoNote>The dashed curves are drawn for comparison only. It is known that the error cannot stay below every multiple of √r. The conjecture is that it never grows faster than any power of r just above ½.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
