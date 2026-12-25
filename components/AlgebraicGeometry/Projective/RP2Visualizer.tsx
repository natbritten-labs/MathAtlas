'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useCanvas } from '@/components/WavesAndOptics/shared/kit';
import { atInfinity, curveOnSphere, type V3 } from '@/lib/algebraic-geometry/charts';
import { poly } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, Examples, INK, Key, Legend, polyline, useSimLoop, useStill, words } from '../shared/kit';
import { Plane } from '../shared/Plane';

const CURVES = [
  { name: 'Parabola', value: 'y - x^2', say: 'A parabola touches the line at infinity, once. With that point added it is a closed loop like any other conic.' },
  { name: 'Hyperbola', value: 'x*y - 1', say: 'A hyperbola crosses the line at infinity twice, and its two branches are one loop.' },
  { name: 'Parallel lines', value: 'y^2 - x*y + x^2/4 - 1/4', say: 'Parallel lines do meet. They cross at one point of the line at infinity, the one in their common direction.' },
  { name: 'y = x³', value: 'y - x^3', say: 'The smooth curve y = x³ has a cusp at infinity. In the usual picture you would never know.' },
  { name: 'Oval and branch', value: 'y^2 - x^3 + 2x - 1/4', say: 'The branch of this cubic is a loop too: it closes up at infinity, where the line at infinity is tangent to it three times over.' },
  { name: 'Three branches', value: 'x*y*(x + y - 1) - 1/8', say: 'What looked like separate pieces are joined through infinity.' },
];
type Mat = V3[];
const turn = (m: Mat, axis: 'x' | 'y', a: number): Mat => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const r = axis === 'x' ? ([[1, 0, 0], [0, c, -s], [0, s, c]] as Mat) : ([[c, 0, s], [0, 1, 0], [-s, 0, c]] as Mat);
  return r.map((row) => [0, 1, 2].map((j) => row[0] * m[0][j] + row[1] * m[1][j] + row[2] * m[2][j]) as V3);
};
const by = (m: Mat, v: V3): V3 => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as V3;
const HOME: Mat = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const SPAN = 2.4;
const EQUATOR: V3[] = Array.from({ length: 121 }, (_, i) => [Math.cos((2 * Math.PI * i) / 120), Math.sin((2 * Math.PI * i) / 120), 0]);

export function RP2Visualizer() {
  const still = useStill();
  const [id, setId] = useState(CURVES[0].value);
  const [m, setM] = useState<Mat>(() => turn(HOME, 'x', 0.75));
  const [tilt, setTilt] = useState(0.75);
  const target = useRef<number | null>(null);
  const [moving, setMoving] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const f = useMemo(() => poly(id, 'xy'), [id]);
  const lines = useMemo(() => curveOnSphere(f), [f]);
  const far = useMemo(() => atInfinity(f).filter((p) => p.real), [f]);
  const say = CURVES.find((c) => c.value === id)!.say;
  const setAngle = (a: number) => {
    setTilt(a);
    setM(turn(HOME, 'x', a));
  };
  useSimLoop((dt) => {
    if (target.current === null) return;
    const step = Math.min(dt, 0.05) * 0.8;
    const d = target.current - tilt;
    if (Math.abs(d) <= step) {
      setAngle(target.current);
      setMoving(false);
    } else setAngle(tilt + Math.sign(d) * step);
  }, moving, box);
  const sendTo = (a: number) => {
    if (still) {
      setAngle(a);
      return;
    }
    target.current = a;
    setM(turn(HOME, 'x', tilt));
    setMoving(true);
  };
  const sphere = useCanvas(
    (ctx, w, h) => {
      const r = Math.min(w, h) * 0.36;
      const [ox, oy] = [w / 2, h / 2 + 4];
      // the reader looks from a little above; the glass plane z = 1 lies on top of the ball
      const [c, s] = [Math.cos(1.02), Math.sin(1.02)];
      const eye = ([x, y, z]: V3): V3 => [x, y * c + z * s, -y * s + z * c];
      const at = (v: V3): [number, number] => {
        const e = eye(v);
        return [ox + r * e[0], oy - r * e[1]];
      };
      const front = (v: V3) => eye(v)[2] >= 0;
      const g = ctx.createRadialGradient(ox - r * 0.4, oy - r * 0.5, r * 0.1, ox, oy, r);
      g.addColorStop(0, 'rgba(129, 140, 248, 0.32)');
      g.addColorStop(1, 'rgba(49, 46, 129, 0.35)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, 7);
      ctx.fill();
      // the plane that takes the picture
      const corner = 0.95;
      const quad = ([[-corner, -corner, 1], [corner, -corner, 1], [corner, corner, 1], [-corner, corner, 1]] as V3[]).map(at);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.08)';
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      ctx.beginPath();
      quad.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const path = (pts: V3[], colour: string, width: number, dash: number[] = []) => {
        for (const side of [1, -1]) {
          const q = pts.map((p) => by(m, [p[0] * side, p[1] * side, p[2] * side]));
          let run: [number, number][] = [];
          let near = front(q[0]);
          const flush = () => {
            if (run.length > 1) {
              ctx.globalAlpha = near ? 1 : 0.22;
              polyline(ctx, run, colour, width, dash);
            }
            ctx.globalAlpha = 1;
          };
          for (const v of q) {
            if (front(v) !== near) {
              flush();
              run = run.slice(-1);
              near = !near;
            }
            run.push(at(v));
          }
          flush();
        }
      };
      path(EQUATOR, INK.infinite, 2, [6, 4]);
      for (const l of lines) path(l, INK.curve, 3);
      for (const p of far) for (const side of [1, -1]) {
        const l = Math.hypot(p.x.re, p.y.re);
        const v = by(m, [(side * p.x.re) / l, (side * p.y.re) / l, 0]);
        ctx.globalAlpha = front(v) ? 1 : 0.35;
        const [x, y] = at(v);
        ctx.fillStyle = INK.infinite;
        ctx.fillRect(x - 5, y - 5, 10, 10);
        ctx.globalAlpha = 1;
      }
    },
    [m, lines, far],
  );
  const drag = useSinglePointerDrag<{ x: number; y: number; m: Mat }, HTMLCanvasElement>({
    onStart: (e) => {
      setMoving(false);
      return { x: e.clientX, y: e.clientY, m };
    },
    onMove: (e, s) => setM(turn(turn(s.m, 'y', (e.clientX - s.x) * 0.008), 'x', (e.clientY - s.y) * 0.008)),
  });
  return (
    <DemoFrame>
      <div ref={box} className="grid sm:grid-cols-2">
        <div className="relative aspect-square" style={{ background: INK.background }}>
          <canvas
            ref={sphere}
            role="img"
            tabIndex={0}
            data-keyboard-scope
            aria-label="A sphere carrying the curve twice, at opposite points, under a flat plane. Turn it with the arrow keys or by dragging."
            className="absolute inset-0 h-full w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-white active:cursor-grabbing"
            style={{ touchAction: 'pan-y pinch-zoom' }}
            onKeyDown={(e) => {
              const by2 = { ArrowLeft: ['y', -1], ArrowRight: ['y', 1], ArrowUp: ['x', -1], ArrowDown: ['x', 1] }[e.key] as ['x' | 'y', number] | undefined;
              if (!by2 || e.altKey || e.ctrlKey || e.metaKey) return;
              e.preventDefault();
              setMoving(false);
              setM((v) => turn(v, by2[0], by2[1] * 0.08));
            }}
            {...drag}
          />
        </div>
        <Plane
          window={{ cx: 0, cy: 0, span: SPAN }}
          label="What the flat plane sees: the curve and the line at infinity"
          className="aspect-square border-t border-white/10 sm:border-l sm:border-t-0"
          grid={false}
          deps={[m, lines, far]}
          draw={(ctx, fr) => {
            // the old axes, to show how the plane has been turned
            for (const v of [[[1, 0, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1]]] as V3[][]) flat(ctx, fr, circleThrough(v[0], v[1]).map((p) => by(m, p)), INK.axis, 1);
            flat(ctx, fr, EQUATOR.map((p) => by(m, p)), INK.infinite, 2.4, [8, 5]);
            for (const l of lines) flat(ctx, fr, l.map((p) => by(m, p)), INK.curve, 3);
            for (const p of far) {
              const v = by(m, [p.x.re, p.y.re, 0]);
              if (Math.abs(v[2]) < 1e-6) continue;
              ctx.fillStyle = INK.infinite;
              ctx.fillRect(fr.x(v[0] / v[2]) - 5, fr.y(v[1] / v[2]) - 5, 10, 10);
            }
          }}
        />
      </div>
      <DemoControls>
        <Examples label="Curve" items={CURVES} onPick={setId} />
        <LabeledSlider label="Tip the sphere" value={tilt} min={0} max={1.57} step={0.01} displayValue={`${Math.round((tilt * 180) / Math.PI)}°`} onValueChange={(v) => { setMoving(false); setAngle(v); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => sendTo(tilt > 0.8 ? 0 : 1.57)}>{tilt > 0.8 ? 'Back to the usual view' : 'Bring infinity to the middle'}</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.curve}>the curve</Key>
          <Key colour={INK.infinite} dashed>the line at infinity</Key>
          <Key colour={INK.infinite} dot>points of the curve on it (squares)</Key>
        </Legend>
        <DemoCallout>
          <p>
            {say} It has {words(far.length, 'real point')} on the dashed line. The second picture is the view from the centre of the sphere through the flat plane, so tipping the sphere brings a different part of the same curve into the frame.
          </p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

const circleThrough = (a: V3, b: V3): V3[] => Array.from({ length: 121 }, (_, i) => {
  const t = (2 * Math.PI * i) / 120;
  return [0, 1, 2].map((k) => Math.cos(t) * a[k] + Math.sin(t) * b[k]) as V3;
});
/** Central projection to the plane z = 1, cut where a path crosses the plane's own horizon. */
function flat(ctx: CanvasRenderingContext2D, f: { x: (v: number) => number; y: (v: number) => number }, pts: V3[], colour: string, width: number, dash: number[] = []) {
  let run: [number, number][] = [];
  const flush = () => {
    if (run.length > 1) polyline(ctx, run, colour, width, dash);
    run = [];
  };
  pts.forEach((p, i) => {
    const q = pts[i - 1];
    if (q && p[2] * q[2] <= 0) {
      // run out to just short of the crossing, on both sides
      const t = q[2] / (q[2] - p[2]);
      const near = (s: number) => [0, 1, 2].map((k) => q[k] + (p[k] - q[k]) * s) as V3;
      const e = 0.002;
      const [a, b] = [near(t * (1 - e)), near(t + (1 - t) * e)];
      if (Math.abs(a[2]) > 1e-9) run.push([f.x(a[0] / a[2]), f.y(a[1] / a[2])]);
      flush();
      if (Math.abs(b[2]) > 1e-9) run.push([f.x(b[0] / b[2]), f.y(b[1] / b[2])]);
    }
    if (Math.abs(p[2]) > 1e-9) run.push([f.x(p[0] / p[2]), f.y(p[1] / p[2])]);
  });
  flush();
}
