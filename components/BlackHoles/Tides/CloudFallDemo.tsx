'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { HORIZON } from '@/lib/black-holes/schwarzschild';
import { atHorizon, deviationAlongFall } from '@/lib/black-holes/tides';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawHole, fmt, label, line, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A small round cloud of particles dropped from rest at R = 10M, seen from its own centre as it
 * falls. The geodesic deviation equations stretch it along the radius and squeeze it across;
 * on the left, where the cloud is in its fall.
 */

const R = 10;
const PARTICLES = 48;
const PLAY_SECONDS = 8;

export function CloudFallDemo() {
  const track = useMemo(() => deviationAlongFall(R, 0.3, 3000), []);
  const horizon = useMemo(() => atHorizon(track), [track]);
  const [running, setRunning] = useState(false);
  const k = useRef(0);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const last = track.length - 1;

  useSimLoop(
    (dt) => {
      k.current = Math.min(last, k.current + (dt * last) / PLAY_SECONDS);
      if (k.current >= last) setRunning(false);
      redraw();
    },
    running,
    box,
  );

  const s = track[Math.round(k.current)];

  const ref = useCanvas(
    (ctx, width, height) => {
      // Left: the fall to scale.
      const sideW = Math.min(160, width * 0.32);
      const scale = (height - 30) / (R + 2);
      const hx = sideW / 2;
      const hy = height - 10 - HORIZON * scale;
      drawHole(ctx, hx, hy, HORIZON * scale);
      line(ctx, hx, hy - R * scale, hx, hy, INK.grid, 1, [2, 4]);
      disc(ctx, hx, hy - s.r * scale, 5, s.r < HORIZON ? INK.captured : INK.gr);
      label(ctx, `r = ${fmt(s.r, 2)} M`, hx + 10, hy - s.r * scale, INK.text);
      // Right: the cloud in its own frame. Vertical is the radial direction (towards the hole is down).
      const cx = sideW + (width - sideW) / 2;
      const cy = height / 2;
      const base = Math.min(width - sideW, height) * 0.12;
      ctx.strokeStyle = INK.muted;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, base, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      const maxSpan = (height / 2 - 14) / base;
      const sr = Math.min(s.radial, maxSpan);
      for (let i = 0; i < PARTICLES; i++) {
        const a = (2 * Math.PI * i) / PARTICLES;
        disc(ctx, cx + base * s.transverse * Math.cos(a), cy - base * sr * Math.sin(a), 3, s.r < HORIZON ? INK.captured : INK.gr);
      }
      label(ctx, 'away from the hole ↑', cx, 12, INK.dim, 'center');
      if (s.radial > maxSpan) label(ctx, 'stretched off the panel', cx, height - 12, INK.dim, 'center');
    },
    [tick, track],
  );

  const reset = () => {
    k.current = 0;
    setRunning(false);
    redraw();
  };

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`A falling cloud at r = ${fmt(s.r, 2)} M, stretched ${fmt(s.radial, 2)} times along the radius and squeezed to ${fmt(s.transverse, 2)} across`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => (k.current >= last ? (reset(), setRunning(true)) : setRunning(!running))} onReset={reset} />
        <LabeledSlider label="Proper time of the fall" value={k.current} displayValue={`${fmt(s.tau, 1)} M`} min={0} max={last} step={1} onValueChange={(v) => { k.current = v; setRunning(false); redraw(); }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(s.radial, 2)}×`} label="length along the radius" tone="teal" />
          <DemoStat value={`${fmt(s.transverse, 3)}×`} label="width across" />
          <DemoStat value={`${fmt(s.radial * s.transverse * s.transverse, 3)}×`} label="volume (length × width²)" />
          <DemoStat value={`${fmt(horizon.radial, 2)}× by ${fmt(horizon.transverse, 2)}×`} label="shape at the horizon" tone="amber" />
        </div>
        <DemoCallout>
          {s.r > 4 ? (
            <>Far from the hole the tides are gentle: the cloud has barely changed. Each particle is in free fall; the cloud deforms only because they fall on slightly different paths.</>
          ) : s.r > HORIZON ? (
            <>The lower particles are pulled harder than the upper ones, so the cloud stretches; the side particles fall along converging radial lines, so it narrows. This is spaghettification.</>
          ) : (
            <>
              Inside the horizon nothing changes in kind: the stretching simply keeps growing, without limit as r goes to 0. The cloud is {fmt(s.radial, 1)} times longer and {fmt(1 / s.transverse, 1)} times
              narrower than it started.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr} dot>
            particles of the cloud
          </Key>
          <Key colour={INK.muted} dashed>
            the cloud’s starting shape
          </Key>
        </Legend>
        <DemoNote>
          Geodesic deviation in the cloud’s freely falling frame: d²ξ/dτ² = +(2M/r³) ξ along the radius and −(M/r³) ξ across it, integrated by RK4 along the exact radial fall from 10M. The width
          falls exactly as r/R, which the tests check.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
