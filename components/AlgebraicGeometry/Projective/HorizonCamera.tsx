'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import type { Conic } from '@/lib/algebraic-geometry/conics';
import { moveConic, type Mat3 } from '@/lib/algebraic-geometry/projective';
import { DemoCallout, INK, Key, Legend, line, polyline } from '../shared/kit';
import { Plane } from '../shared/Plane';
import { inkConic } from '../shared/conicInk';

const FOCAL = 1.2;
export function HorizonCamera() {
  const [centre, setCentre] = useState<[number, number]>([0.5, 2.6]);
  const [r, setR] = useState(1.5);
  const [tilt, setTilt] = useState(22);
  const a = (tilt * Math.PI) / 180;
  const [s, c] = [Math.sin(a), Math.cos(a)];
  // the camera stands one unit above (0, 0) and looks along +y, tilted down
  const M: Mat3 = useMemo(() => [[FOCAL, 0, 0], [0, FOCAL * s, -FOCAL * c], [0, c, s]], [s, c]);
  const foot = -s / c;
  const behind = centre[1] < foot;
  const gap = Math.abs(centre[1] - foot) - r; // from the circle to the line that is sent to infinity
  const q = useMemo<Conic | null>(() => {
    const [x, y] = centre;
    const m = moveConic([[1, 0, -x], [0, 1, -y], [-x, -y, x * x + y * y - r * r]], M);
    return m && [m[0][0], 2 * m[0][1], m[1][1], 2 * m[0][2], 2 * m[1][2], m[2][2]];
  }, [centre, r, M]);
  const horizon = (FOCAL * s) / c;
  const touching = Math.abs(gap) < 0.012;
  const kind = touching ? 'parabola' : gap > 0 ? 'ellipse' : 'hyperbola';
  const shot = (X: number, Y: number): [number, number] | null => {
    const d = Y * c + s;
    return d > 1e-6 ? [(FOCAL * X) / d, (FOCAL * (Y * s - c)) / d] : null;
  };
  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[2fr_3fr]">
        <Plane
          window={{ cx: 0, cy: 1.7, span: 3.9 }}
          label="The floor from above, with a circle to drag and the camera marked"
          className="aspect-square md:aspect-auto md:h-full md:min-h-[400px]"
          deps={[centre, r, foot]}
          draw={(ctx, f) => {
            ctx.fillStyle = 'rgba(251, 113, 133, 0.09)';
            ctx.fillRect(0, f.y(foot), f.width, f.height);
            line(ctx, 0, f.y(foot), f.width, f.y(foot), INK.infinite, 2, [8, 5]);
            ctx.strokeStyle = INK.curve;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(f.x(centre[0]), f.y(centre[1]), r * f.unit, 0, 7);
            ctx.stroke();
            // the camera
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.moveTo(f.x(0), f.y(0) - 13);
            ctx.lineTo(f.x(0) + 8, f.y(0) + 8);
            ctx.lineTo(f.x(0) - 8, f.y(0) + 8);
            ctx.fill();
          }}
          handles={[{ id: 'c', x: centre[0], y: centre[1], label: 'Centre of the circle', colour: INK.curve }]}
          onMove={(_, x, y) => setCentre([x, y])}
        />
        <Plane
          window={{ cx: 0, cy: 0, span: 1.5 }}
          label={`The photograph: the circle appears as ${kind === 'ellipse' ? 'an' : 'a'} ${kind}`}
          className="aspect-[4/3] border-t border-white/10 md:aspect-auto md:h-[420px] md:border-l md:border-t-0"
          grid={false}
          deps={[q, s, c]}
          draw={(ctx, f) => {
            const y0 = f.y(horizon);
            const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, y0));
            sky.addColorStop(0, 'rgba(56, 70, 160, 0.35)');
            sky.addColorStop(1, 'rgba(251, 146, 60, 0.22)');
            ctx.fillStyle = sky;
            if (y0 > 0) ctx.fillRect(0, 0, f.width, y0);
            const near = foot + 0.02;
            for (let k = -30; k <= 30; k++) {
              const [p, e] = [shot(k, near), shot(k, 4000)];
              if (p && e) polyline(ctx, [p, e].map(([x, y]) => [f.x(x), f.y(y)] as [number, number]), k === 0 ? INK.axis : 'rgba(148, 163, 184, 0.28)', 1);
            }
            for (let k = Math.ceil(near); k <= 60; k++) {
              const p = shot(0, k);
              if (p) line(ctx, 0, f.y(p[1]), f.width, f.y(p[1]), 'rgba(148, 163, 184, 0.22)', 1);
            }
            line(ctx, 0, y0, f.width, y0, INK.infinite, 2.4, [8, 5]);
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, y0, f.width, Math.max(0, f.height - y0));
            ctx.clip();
            inkConic(ctx, f, q, INK.curveSoft, 10);
            inkConic(ctx, f, q, INK.curve, 3);
            ctx.restore();
            // what is behind the camera would appear upside down above the horizon
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, f.width, Math.max(0, y0 - 1));
            ctx.clip();
            inkConic(ctx, f, q, 'rgba(167, 139, 250, 0.65)', 2, [5, 6]);
            ctx.restore();
          }}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Tilt of the camera, downwards" value={tilt} min={0} max={80} displayValue={`${tilt}°`} onValueChange={setTilt} />
          <LabeledSlider label="Radius of the circle" value={r} min={0.3} max={4} step={0.01} displayValue={r.toFixed(2)} onValueChange={setR} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setCentre([0.5, foot + r + 1]); }}>In front: ellipse</ActionButton>
          <ActionButton onClick={() => { setCentre([0.5, foot + r]); }}>Touching the line: parabola</ActionButton>
          <ActionButton onClick={() => { setCentre([0.5, foot + r * 0.35]); }}>Across the line: hyperbola</ActionButton>
        </div>
        <DemoStat value={kind} label="shape of the circle in the photograph" />
        <Legend>
          <Key colour={INK.curve}>the circle</Key>
          <Key colour={INK.infinite} dashed>on the floor: the line the camera cannot see. In the photograph: the horizon</Key>
        </Legend>
        <DemoCallout>
          <p>
            {kind === 'ellipse'
              ? behind ? <><strong>Behind the camera.</strong> A real photograph shows nothing. The same formula still gives an ellipse, drawn dashed above the horizon.</> : <><strong>An ellipse.</strong> The whole circle is on the camera’s side of the dashed line on the floor, so all of it lands at a finite place in the photograph.</>
              : kind === 'parabola'
                ? <><strong>A parabola.</strong> The circle touches the dashed line on the floor. That one point is sent to infinity, and the picture opens up there.</>
                : <><strong>A hyperbola.</strong> The circle crosses the dashed line twice, so two of its points go to infinity. The part behind the camera is drawn dashed above the horizon. A real camera does not see it, but the algebra does.</>}{' '}
            Parallel lines on the floor meet on the horizon: it is the photograph of the line at infinity.
          </p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
