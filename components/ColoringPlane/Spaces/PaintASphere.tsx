'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { octantColor, type Vec3 } from '@/lib/coloring-plane/sphere';
import { Board, PaintKey, Plane, type View } from '../shared/Kit';
import { INK, PAINTS, paintName } from '../shared/palette';

const rad = Math.PI / 180;
const TILT = 0.45;

/** A sphere on which one unit is a quarter of the way round. Four colors are exactly right. */
export function PaintASphere() {
  const [lon, setLon] = useState(35);
  const [lat, setLat] = useState(25);
  const [walk, setWalk] = useState(60);
  const [spin, setSpin] = useState(20);
  const p: Vec3 = [Math.cos(lat * rad) * Math.cos(lon * rad), Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad)];
  // Two perpendicular directions span the circle of points one unit from p.
  const e: Vec3 = [-Math.sin(lon * rad), Math.cos(lon * rad), 0];
  const f: Vec3 = [-Math.sin(lat * rad) * Math.cos(lon * rad), -Math.sin(lat * rad) * Math.sin(lon * rad), Math.cos(lat * rad)];
  const on = (deg: number): Vec3 => [0, 1, 2].map((i) => e[i] * Math.cos(deg * rad) + f[i] * Math.sin(deg * rad)) as unknown as Vec3;
  const q = on(walk);
  // Rounding can leave a tiny number where a coordinate is zero.
  const clean = (v: Vec3): Vec3 => v.map((c) => (Math.abs(c) < 1e-9 ? 0 : c)) as unknown as Vec3;
  const [a, b] = [octantColor(clean(p)), octantColor(clean(q))];
  const met = useMemo(() => [...new Set(Array.from({ length: 360 }, (_, i) => octantColor(clean(on(i + 0.37)))))].sort(), [lon, lat]); // eslint-disable-line react-hooks/exhaustive-deps
  const [cs, sn, ct, st] = [Math.cos(spin * rad), Math.sin(spin * rad), Math.cos(TILT), Math.sin(TILT)];
  // World to screen: spin about the vertical axis, then tilt towards the reader. The third number is depth.
  const seen = ([x, y, z]: Vec3): Vec3 => {
    const [u, w] = [x * cs - y * sn, x * sn + y * cs];
    return [u, z * ct + w * st, z * st - w * ct];
  };
  const back = (u: number, h: number, d: number): Vec3 => {
    const [z, w] = [h * ct + d * st, h * st - d * ct];
    return [u * cs + w * sn, -u * sn + w * cs, z];
  };
  const paint = (ctx: CanvasRenderingContext2D, v: View) => {
    for (let py = 0; py < v.h; py += 2)
      for (let px = 0; px < v.w; px += 2) {
        const [u, h] = [(px + 1 - v.x(0)) / v.unit, (v.y(0) - py - 1) / v.unit];
        const d2 = 1 - u * u - h * h;
        if (d2 <= 0) continue;
        const d = Math.sqrt(d2);
        ctx.globalAlpha = 0.45 + 0.55 * d;
        ctx.fillStyle = PAINTS[octantColor(back(u, h, d))];
        ctx.fillRect(px, py, 2, 2);
      }
    ctx.globalAlpha = 1;
  };
  return (
    <DemoFrame>
      <Board>
        <Plane height={330} span={[2.3, 2.2]} label={`A sphere in four colors, a point of color ${paintName(a)}, and the circle of points one unit from it`} paint={paint}>
          {(v) => {
            const spots = Array.from({ length: 121 }, (_, i) => seen(on(3 * i)));
            const dot = (w: Vec3, c: number, key: string) => { const s = seen(w); return <circle key={key} cx={v.x(s[0])} cy={v.y(s[1])} r={9} fill={PAINTS[c]} stroke={INK.picked} strokeWidth={3} opacity={s[2] < 0 ? 0.45 : 1} strokeDasharray={s[2] < 0 ? '3 3' : undefined} />; };
            return (
              <g>
                {spots.slice(1).map((s, i) => <line key={i} x1={v.x(spots[i][0])} y1={v.y(spots[i][1])} x2={v.x(s[0])} y2={v.y(s[1])} stroke={INK.picked} strokeWidth={s[2] < 0 ? 1.2 : 3.5} opacity={s[2] < 0 ? 0.45 : 1} />)}
                {dot(p, a, 'p')}
                {dot(q, b, 'q')}
              </g>
            );
          }}
        </Plane>
        <PaintKey count={4} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Move the point around" value={lon} min={0} max={359} displayValue={`${lon}°`} onValueChange={setLon} />
        <LabeledSlider label="Move it up and down" value={lat} min={-90} max={90} displayValue={`${lat}°`} onValueChange={setLat} />
        <LabeledSlider label="Walk along the circle one unit away" value={walk} min={0} max={359} displayValue={`${walk}°`} onValueChange={setWalk} />
        <LabeledSlider label="Turn the sphere" value={spin} min={0} max={359} displayValue={`${spin}°`} onValueChange={setSpin} />
        <DemoStat value={met.map((c) => c + 1).join(', ')} label={`colors on the circle one unit from a point of color ${a + 1}`} />
        <DemoCallout>Color {paintName(a)} here and {paintName(b)} one unit away. On this sphere, one unit is a quarter turn. Two directions in the same eighth of the sphere, or in opposite eighths, are never at a right angle, so each color takes one such pair of eighths and four colors are enough. Three are not.</DemoCallout>
        <DemoNote>The sphere has radius 1/√2, about 0.707. Points on the borders between eighths are shared out so that no right angle has matching ends. That three colors fail is checked on thirteen directions with coordinates 0, 1 and −1.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
