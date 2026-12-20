'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { B_CRIT, closestApproach, deflectionExact, lightPathFromTurning, traceLight } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, INK, Key, Legend, drawHole, fmt, polyline, ring, useCanvas } from '../shared/kit';

/**
 * A fan of parallel light rays sent past the hole from the left, each integrated with the Binet
 * equation u″ = −u + 3u². Rays with impact parameter below √27 M are captured; the rest are bent,
 * some of them right round.
 */

const VIEW = 24;

function rayPath(b: number): { points: [number, number][]; captured: boolean } {
  const ab = Math.abs(b);
  if (ab > B_CRIT * (1 + 1e-9)) {
    const p = lightPathFromTurning(ab, { rMax: 70, h: 0.01 });
    if (p) return { points: b < 0 ? p.points.map(([x, y]) => [x, -y]) : p.points, captured: false };
  }
  const t = traceLight(b, { rStart: 70, h: 0.01 });
  return { points: t.points, captured: t.fate !== 'escaped' };
}

export function RayFanDemo() {
  const [count, setCount] = useState(21);
  const [width, setWidth] = useState(10);
  const [pick, setPick] = useState(6);
  const fan = useMemo(() => {
    const out: { b: number; points: [number, number][]; captured: boolean }[] = [];
    for (let i = 0; i < count; i++) {
      const b = count === 1 ? 0 : -width + (2 * width * i) / (count - 1);
      out.push({ b, ...rayPath(b) });
    }
    return out;
  }, [count, width]);
  const chosen = useMemo(() => rayPath(pick), [pick]);
  const captured = fan.filter((r) => r.captured).length;
  const rmin = closestApproach(Math.abs(pick));
  const defl = Math.abs(pick) > B_CRIT ? deflectionExact(Math.abs(pick)) : Infinity;

  const ref = useCanvas(
    (ctx, w, h) => {
      const scale = Math.min(w / (2 * VIEW), h / (1.3 * VIEW));
      const cx = w / 2;
      const cy = h / 2;
      const map = (pts: [number, number][]) => pts.map(([x, y]) => [cx + x * scale, cy - y * scale] as [number, number]);
      for (const r of fan) polyline(ctx, map(r.points), r.captured ? INK.captured : INK.light, 1.1);
      polyline(ctx, map(chosen.points), '#f8fafc', 2.2);
      ring(ctx, cx, cy, 3 * scale, INK.light, [3, 3]);
      ring(ctx, cx, cy, B_CRIT * scale, INK.exact, [2, 5], 1);
      drawHole(ctx, cx, cy, 2 * scale);
    },
    [fan, chosen],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label={`${count} parallel light rays past the hole; ${captured} are captured. The highlighted ray has impact parameter ${fmt(pick, 2)} M`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Highlighted ray: impact parameter b" value={pick} displayValue={`${fmt(pick, 3)} M`} min={-14} max={14} step={0.005} onValueChange={setPick} />
        <LabeledSlider label="Width of the fan" value={width} displayValue={`±${fmt(width, 1)} M`} min={2} max={20} step={0.5} onValueChange={setWidth} />
        <LabeledSlider label="Number of rays" value={count} displayValue={count} min={5} max={41} step={2} onValueChange={setCount} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${captured} of ${count}`} label="rays captured" tone="orange" />
          <DemoStat value={rmin ? `${fmt(rmin, 3)} M` : 'captured'} label="highlighted ray: closest approach" />
          <DemoStat value={Number.isFinite(defl) ? `${fmt((defl * 180) / Math.PI, 1)}°` : '—'} label="highlighted ray: bent by" tone="amber" />
          <DemoStat value={`${fmt(B_CRIT, 4)} M`} label="capture limit √27 M" tone="fuchsia" />
        </div>
        <DemoCallout>
          {!rmin ? (
            <>
              With |b| = {fmt(Math.abs(pick), 3)} M, below √27 M, the ray crosses the photon sphere and falls in. Every ray aimed inside the pink circle is captured, so the hole blocks a disc of
              radius 5.196 M, much larger than the horizon.
            </>
          ) : defl > Math.PI ? (
            <>
              This ray is bent by {fmt((defl * 180) / Math.PI, 0)}°, more than half a turn: it comes back towards where it came from. It passes within {fmt(rmin, 3)} M, close to the photon sphere at 3M,
              where light can circle the hole.
            </>
          ) : (
            <>
              The ray passes within {fmt(rmin, 2)} M and is bent by {fmt((defl * 180) / Math.PI, 1)}°. Move b towards ±5.196 M and the bending grows without limit.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.light}>escapes</Key>
          <Key colour={INK.captured}>captured</Key>
          <Key colour="#f8fafc">highlighted ray</Key>
          <Key colour={INK.light} dashed>
            photon sphere, 3M
          </Key>
          <Key colour={INK.exact} dashed>
            b = √27 M
          </Key>
        </Legend>
        <DemoNote>Rays that escape are integrated outwards from their closest approach in both directions, in steps of 0.01 radian; captured rays from the left until they reach the horizon.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
