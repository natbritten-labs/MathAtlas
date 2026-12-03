'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { torque } from '@/lib/mechanics/rotation';
import { INK, arrow, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, arcArrow, clamp, dashed, namedArrow } from './shared';

/**
 * Pushing on a spanner. The push is split into a part along the handle,
 * which only pulls on the bolt, and a part across it, which turns it:
 * torque = r F sin θ (`torque`). Equivalently, the whole force times the
 * distance from the bolt to the force's line of action.
 */

const HANDLE = 0.3; // m
const PX_PER_N = 1.25;

export function Spanner() {
  const [arm, setArm] = useState(0.25);
  const [force, setForce] = useState(60);
  const [angleDeg, setAngleDeg] = useState(50);
  const geometry = useRef({ nx: 0, ny: 0, ppm: 1 });
  const grab = useRef<'grip' | 'force' | null>(null);
  const angle = angleDeg * DEG;

  const tau = torque(arm, force, angle);
  const across = force * Math.sin(angle);
  const along = force * Math.cos(angle);
  const leverArm = arm * Math.sin(angle);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const nx = 56;
      const ny = height * 0.66;
      const ppm = (width - 56 - 70) / HANDLE;
      geometry.current = { nx, ny, ppm };
      const gx = nx + arm * ppm;
      // The spanner.
      ctx.save();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx + HANDLE * ppm, ny);
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(nx, ny, 22, 0, 2 * Math.PI);
      ctx.fill();
      // The bolt head, a hexagon.
      ctx.fillStyle = INK.text;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.lineTo(nx + 12 * Math.cos(a), ny + 12 * Math.sin(a));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const fx = force * Math.cos(angle) * PX_PER_N;
      const fy = -force * Math.sin(angle) * PX_PER_N;
      // The line the force acts along, and its distance from the bolt.
      const ux = Math.cos(angle);
      const uy = -Math.sin(angle);
      dashed(ctx, gx - ux * 400, ny - uy * 400, gx + ux * 400, ny + uy * 400, INK.grid, 1, [3, 5]);
      // Foot of the perpendicular dropped from the bolt onto that line.
      const back = arm * ppm * Math.cos(angle);
      const footX = gx - back * ux;
      const footY = ny - back * uy;
      if (leverArm > 0.004) {
        dashed(ctx, nx, ny, footX, footY, INK.exact, 1.6);
        label(ctx, `${fixed(leverArm, 3)} m`, (nx + footX) / 2 - 8, (ny + footY) / 2 - 10, INK.exact, 'right');
      }
      // Components: along the handle (does nothing to turn it) and across it.
      if (Math.abs(along) > 0.5) {
        dashed(ctx, gx, ny, gx + along * PX_PER_N, ny, INK.muted, 2, [5, 4]);
        label(ctx, `${fixed(Math.abs(along), 1)} N along`, gx + along * PX_PER_N + (along > 0 ? 6 : -6), ny + 16, INK.muted, along > 0 ? 'left' : 'right');
      }
      if (across > 0.5) {
        arrow(ctx, gx, ny, 0, -across * PX_PER_N, INK.force, 4);
        label(ctx, `${fixed(across, 1)} N across`, gx - 8, ny - across * PX_PER_N * 0.55, INK.force, 'right');
      }
      namedArrow(ctx, gx, ny, fx, fy, INK.forceSoft, '', 6);
      namedArrow(ctx, gx, ny, fx, fy, INK.force, `push ${fixed(force, 0)} N`, 2);
      disc(ctx, gx + fx, ny + fy, 5, INK.force);
      disc(ctx, gx, ny, 6, INK.accent);
      label(ctx, `r = ${fixed(arm, 2)} m`, (nx + gx) / 2, ny + 22, INK.text, 'center');
      arcArrow(ctx, nx, ny, 36, Math.PI * 0.55, clamp(tau / 30, 0, 1) * 4.2, INK.force, 3);
      label(ctx, 'drag the orange grip along the handle, and the tip of the push', 10, 14, INK.dim);
    },
    [arm, force, angleDeg],
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const { nx, ny, ppm } = geometry.current;
    const gx = nx + arm * ppm;
    const tipX = gx + force * Math.cos(angle) * PX_PER_N;
    const tipY = ny - force * Math.sin(angle) * PX_PER_N;
    if (Math.hypot(x - tipX, y - tipY) < 30) grab.current = 'force';
    else if (Math.abs(y - ny) < 30 && x > nx + 10) grab.current = 'grip';
    else grab.current = 'force';
    e.currentTarget.setPointerCapture(e.pointerId);
    onMove(e);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!grab.current) return;
    const [x, y] = pointerPos(e);
    const { nx, ny, ppm } = geometry.current;
    if (grab.current === 'grip') {
      setArm(clamp(Math.round(((x - nx) / ppm) * 100) / 100, 0.05, HANDLE));
      return;
    }
    const dx = x - (nx + arm * ppm);
    const dy = ny - y;
    setForce(clamp(Math.round(Math.hypot(dx, dy) / PX_PER_N), 10, 100));
    setAngleDeg(clamp(Math.round(Math.atan2(Math.abs(dy), dx) / DEG), 0, 180));
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[300px] w-full cursor-crosshair touch-none"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (grab.current = null)}
          onPointerCancel={() => (grab.current = null)}
          role="img"
          aria-label={`A spanner on a bolt, pushed with ${force} newtons at ${fixed(arm, 2)} metres from the bolt, at ${angleDeg} degrees to the handle. The torque is ${fixed(tau, 2)} newton metres`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Distance of the push from the bolt, r" value={arm} displayValue={`${fixed(arm, 2)} m`} min={0.05} max={HANDLE} step={0.01} onValueChange={setArm} />
          <LabeledSlider label="Size of the push, F" value={force} displayValue={`${force} N`} min={10} max={100} step={1} tone="rose" onValueChange={setForce} />
          <LabeledSlider label="Angle between the handle and the push, θ" value={angleDeg} displayValue={`${angleDeg}°`} min={0} max={180} step={1} onValueChange={setAngleDeg} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(tau, 3)} N·m`} label="torque on the bolt, rF sin θ" tone="rose" />
          <DemoStat value={`${fixed(arm, 2)} m × ${fixed(across, 2)} N`} label="distance × the part of the push across the handle" tone="rose" />
          <DemoStat value={`${fixed(leverArm, 3)} m × ${fixed(force, 0)} N`} label="distance from the bolt to the line of the push × the whole push" tone="teal" />
          <DemoStat value={`${fixed((100 * tau) / (HANDLE * force), 0)}%`} label={`of the ${fixed(HANDLE * force, 1)} N·m this push could give at the end of the handle, at right angles`} />
        </div>
        <DemoCallout>
          {angleDeg === 0 || angleDeg === 180 ? (
            <>
              Pushing straight along the handle turns nothing, however hard you push: the line of the force passes through the
              bolt. All {force} N goes into pulling or pushing on the bolt sideways.
            </>
          ) : (
            <>
              Only the part of the push at right angles to the handle turns the bolt: {fixed(across, 1)} N of the {force} N. The
              other {fixed(Math.abs(along), 1)} N pulls along the handle and is wasted. The two ways of working out the torque
              always agree: {fixed(arm, 2)} m × {fixed(across, 2)} N = {fixed(leverArm, 3)} m × {force} N = {fixed(tau, 3)} N·m.
              That is why you grip a spanner at the far end and push at right angles.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.force}>the push, and the part of it across the handle</Key>
          <Key colour={INK.muted} dashed>
            the part along the handle
          </Key>
          <Key colour={INK.exact} dashed>
            distance from the bolt to the line of the push
          </Key>
        </Legend>
        <DemoNote>The spanner is {HANDLE} m long and the picture is a still: it shows the torque a push gives, not the bolt turning.</DemoNote>
      </DemoControls>
    </>
  );
}
