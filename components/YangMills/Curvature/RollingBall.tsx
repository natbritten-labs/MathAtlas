'use client';

import { useRef, useState } from 'react';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { roll, rollRectangle } from '@/lib/yang-mills/connection';
import { angleOf, IDENTITY, rotate, type Su2, type Vec3 } from '@/lib/yang-mills/su2';
import { Stage } from '../shared/Chart';
import { C } from '../shared/palette';

const CIRCLES: { color: string; at: (t: number) => Vec3 }[] = [
  { color: C.gauge, at: (t) => [Math.cos(t), Math.sin(t), 0] },
  { color: C.matter, at: (t) => [0, Math.cos(t), Math.sin(t)] },
  { color: C.exact, at: (t) => [Math.cos(t), 0, Math.sin(t)] },
];
const MARK: Vec3 = [0.5, 0.35, Math.sqrt(1 - 0.25 - 0.1225)];

/** The orientation and position after a given distance round the rectangle. */
function along(w: number, h: number, distance: number): { u: Su2; x: number; y: number } {
  let u: Su2 = IDENTITY;
  let x = 0;
  let y = 0;
  let left = distance;
  for (const [dx, dy, len] of [[1, 0, w], [0, 1, h], [-1, 0, w], [0, -1, h]]) {
    const s = Math.min(len, Math.max(0, left));
    u = roll(u, dx * s, dy * s);
    x += dx * s;
    y += dy * s;
    left -= len;
  }
  return { u, x, y };
}

/** The ball seen from above, with three painted circles and a spot. */
function Ball({ u, cx, cy, r, label }: { u: Su2; cx: number; cy: number; r: number; label?: string }) {
  const spot = rotate(u, MARK);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#1e293b" stroke={C.dim} />
      {CIRCLES.map((c, k) => {
        const front: string[] = [];
        for (let i = 0; i < 72; i++) {
          const p = rotate(u, c.at((2 * Math.PI * i) / 72));
          const q = rotate(u, c.at((2 * Math.PI * (i + 1)) / 72));
          if (p[2] > 0 || q[2] > 0) front.push(`M${(cx + r * p[0]).toFixed(1)},${(cy - r * p[1]).toFixed(1)}L${(cx + r * q[0]).toFixed(1)},${(cy - r * q[1]).toFixed(1)}`);
        }
        return <path key={k} d={front.join('')} stroke={c.color} strokeWidth={2.2} fill="none" />;
      })}
      <circle cx={cx + r * spot[0]} cy={cy - r * spot[1]} r={r * 0.14} fill={spot[2] > 0 ? C.data : 'none'} stroke={C.data} strokeDasharray={spot[2] > 0 ? undefined : '2 2'} />
      {label && <text x={cx} y={cy + r + 16} fontSize={12} textAnchor="middle" fill={C.text}>{label}</text>}
    </g>
  );
}

/** Roll a ball round a rectangle without slipping: it returns to its place but not to its orientation. */
export function RollingBall() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1.2);
  const [h, setH] = useState(1);
  const [done, setDone] = useState(1);
  const [playing, setPlaying] = useState(false);
  const length = 2 * (w + h);
  useLoop(ref, playing, (dt) => {
    const next = Math.min(1, done + (dt * 1.1) / Math.max(0.5, length));
    setDone(next);
    if (next >= 1) setPlaying(false);
  });
  const now = along(w, h, done * length);
  const turn = angleOf(rollRectangle(w, h));
  const shown = Math.min(turn, 2 * Math.PI - turn);
  const area = w * h;

  return (
    <DemoFrame>
      <div ref={ref}>
        <Stage height={300} label="A ball rolling round a rectangle, seen from above, with its starting orientation beside it">
          {(W, H) => {
            const s = Math.min((W * 0.55 - 40) / 2.2, (H - 90) / 2.2, 88);
            const r = Math.min(34, s * 0.62);
            const x0 = W * 0.38 - 10;
            const y0 = H - 62;
            return (
              <>
                <rect x={x0} y={y0 - s * h} width={s * w} height={Math.max(0.5, s * h)} fill="rgba(251,146,60,0.12)" stroke={C.gauge} strokeWidth={2} />
                <Ball u={IDENTITY} cx={W * 0.16} cy={H / 2} r={Math.min(44, W * 0.12)} label="at the start" />
                <Ball u={now.u} cx={x0 + s * now.x} cy={y0 - s * now.y} r={r} />
                <text x={x0} y={y0 + r + 18} fontSize={12} fill={C.text}>{done >= 1 ? 'home again' : 'rolling'}</text>
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Width, in radii" value={w} displayValue={w.toFixed(2)} min={0} max={2.2} step={0.05} onValueChange={(v) => { setW(v); setDone(1); setPlaying(false); }} />
          <LabeledSlider label="Height, in radii" value={h} displayValue={h.toFixed(2)} min={0} max={2.2} step={0.05} onValueChange={(v) => { setH(v); setDone(1); setPlaying(false); }} />
        </div>
        <LabeledSlider label="Progress round the rectangle" value={done} displayValue={`${Math.round(done * 100)}%`} min={0} max={1} step={0.01} onValueChange={(v) => { setDone(v); setPlaying(false); }} />
        <ActionButton primary onClick={() => { if (!playing && done >= 1) setDone(0); setPlaying((p) => !p); }}>{playing ? 'Pause' : 'Roll it'}</ActionButton>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={`${((shown * 180) / Math.PI).toFixed(1)}°`} label="turn left over at the end" />
          <DemoStat value={`${((area * 180) / Math.PI).toFixed(1)}°`} label="area enclosed, read as an angle" tone="emerald" />
        </div>
        <DemoCallout>
          {area === 0 ? (
            <><strong>Out and back along the same line undoes itself.</strong> A path that encloses no area leaves the ball as it was.</>
          ) : area < 0.2 ? (
            <><strong>For a small rectangle the turn equals the area.</strong> That ratio, angle per unit of area, is the curvature of this connection.</>
          ) : (
            <><strong>The ball is home, but turned by {((shown * 180) / Math.PI).toFixed(1)}°.</strong> Rolling right then up is not the same as up then right, because rotations do not commute. Shrink the rectangle and compare the two numbers.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
