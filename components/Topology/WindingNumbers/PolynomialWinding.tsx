'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { type Complex, cAbs, polyFromRoots, polynomialWinding, windingProfile } from '@/lib/topology/circle-maps';
import { seededRandom } from '@/lib/topology/plane-curves';
import { fmt, pathOf, planeView, svgPoint } from './svgPointer';

/**
 * The fundamental theorem of algebra by winding numbers. A polynomial of degree d maps the circle
 * |z| = r to a closed curve. For tiny r the curve hugs p(0) and does not go round 0; for huge r it
 * goes round d times. The count can only change when the curve passes through 0, which means a
 * root on the circle.
 */

const SIZE = 300;
const Z_VIEW = planeView(SIZE, -2.2, 2.2, -2.2, 2.2, 10);
const R_MAX = 2.5;
const MAX_ROOTS = 6;
const START: Complex[] = [
  [0.7, 0.35],
  [-1.1, 0.9],
  [0.2, -1.55],
];

export function PolynomialWinding() {
  const [roots, setRoots] = useState<Complex[]>(START);
  const [r, setR] = useState(1);
  const drag = useRef<number | null>(null);
  const seed = useRef(4);

  const samples = useMemo(() => Array.from({ length: 721 }, (_, k) => polyFromRoots(roots, [r * Math.cos((2 * Math.PI * k) / 720), r * Math.sin((2 * Math.PI * k) / 720)])), [roots, r]);
  const { winding } = useMemo(() => polynomialWinding(roots, r), [roots, r]);
  const profile = useMemo(() => windingProfile(roots, R_MAX, 100), [roots]);
  const reach = Math.max(1e-9, ...samples.map((w) => cAbs(w)));
  const W_VIEW = planeView(SIZE, -reach * 1.1, reach * 1.1, -reach * 1.1, reach * 1.1, 10);
  const p0 = polyFromRoots(roots, [0, 0]);

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    let best = -1;
    let bd = 20;
    roots.forEach(([x, y], k) => {
      const d = Math.hypot(Z_VIEW.x(x) - sx, Z_VIEW.y(y) - sy);
      if (d < bd) [bd, best] = [d, k];
    });
    if (best >= 0) {
      drag.current = best;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drag.current === null) return;
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    const [x, y] = Z_VIEW.inv(sx, sy);
    const k = drag.current;
    setRoots((rs) => rs.map((q, i) => (i === k ? ([Math.max(-2.1, Math.min(2.1, x)), Math.max(-2.1, Math.min(2.1, y))] as Complex) : q)));
  };
  const onUp = () => {
    drag.current = null;
  };

  const shuffle = () => {
    const rand = seededRandom(seed.current++);
    setRoots((rs) => rs.map(() => {
      const m = 0.25 + 1.8 * rand();
      const a = 2 * Math.PI * rand();
      return [m * Math.cos(a), m * Math.sin(a)] as Complex;
    }));
  };
  const addRoot = () => {
    const rand = seededRandom(seed.current++);
    const m = 0.3 + 1.7 * rand();
    const a = 2 * Math.PI * rand();
    setRoots((rs) => (rs.length < MAX_ROOTS ? [...rs, [m * Math.cos(a), m * Math.sin(a)]] : rs));
  };

  // Winding-number staircase.
  const GW = 600;
  const GH = 120;
  const sx = (v: number) => 30 + (v / R_MAX) * (GW - 44);
  const sy = (w: number) => GH - 20 - (w / Math.max(1, roots.length)) * (GH - 36);
  const steps = profile.radii.map((rad, k) => ({ rad, w: profile.windings[k] }));

  const d = roots.length;
  const inside = roots.filter((q) => cAbs(q) < r).length;
  let message: string;
  if (winding === null) message = `A root lies on the circle |z| = ${r.toFixed(2)}, so its image passes through 0 and the winding number is not defined. This is the moment the count changes.`;
  else if (r === 0) message = `At r = 0 the "curve" is the single point p(0) = ${fmt(p0[0], 2)} + ${fmt(p0[1], 2)}i, which winds round nothing.`;
  else if (winding === 0) message = 'The image curve stays clear of 0 and does not go round it. Grow the radius.';
  else if (winding === d) message = `The image goes round 0 ${d} times, the degree. It started at 0 times for small r, and the count can only change when the image passes through 0. So somewhere between, p(z) = 0: the polynomial has a root.`;
  else message = `The image goes round 0 ${winding} time${winding === 1 ? '' : 's'}. On the left, ${inside} of the ${d} roots lie inside the circle: the count jumps by one each time the circle sweeps over a root.`;

  return (
    <DemoFrame embedId="polynomial-winding">
      <div className="grid gap-3 p-4 md:grid-cols-2">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="block touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="The z-plane: draggable roots in violet and the circle of radius r in sky blue"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <line x1={Z_VIEW.x(-2.2)} y1={Z_VIEW.y(0)} x2={Z_VIEW.x(2.2)} y2={Z_VIEW.y(0)} stroke={INK.grid} />
          <line x1={Z_VIEW.x(0)} y1={Z_VIEW.y(-2.2)} x2={Z_VIEW.x(0)} y2={Z_VIEW.y(2.2)} stroke={INK.grid} />
          <circle cx={Z_VIEW.x(0)} cy={Z_VIEW.y(0)} r={Z_VIEW.scale * r} fill={INK.path} fillOpacity={0.06} stroke={INK.path} strokeWidth={2} />
          {roots.map(([x, y], k) => (
            <circle key={k} cx={Z_VIEW.x(x)} cy={Z_VIEW.y(y)} r={8} fill={INK.space} stroke={INK.background} strokeWidth={2} />
          ))}
          <text x={8} y={18} fontSize={12} fill={INK.dim}>
            z-plane: drag the roots
          </text>
        </svg>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The w-plane: the image of the circle under the polynomial, in amber, and the origin in rose">
          <line x1={W_VIEW.x(-reach * 1.1)} y1={W_VIEW.y(0)} x2={W_VIEW.x(reach * 1.1)} y2={W_VIEW.y(0)} stroke={INK.grid} />
          <line x1={W_VIEW.x(0)} y1={W_VIEW.y(-reach * 1.1)} x2={W_VIEW.x(0)} y2={W_VIEW.y(reach * 1.1)} stroke={INK.grid} />
          <path d={pathOf(samples as [number, number][], W_VIEW, false)} fill="none" stroke={INK.image} strokeWidth={1.8} />
          <circle cx={W_VIEW.x(0)} cy={W_VIEW.y(0)} r={5} fill={INK.closed} />
          <text x={8} y={18} fontSize={12} fill={INK.dim}>
            image p(circle), scaled to fit
          </text>
        </svg>
        <svg viewBox={`0 0 ${GW} ${GH}`} width="100%" className="block rounded md:col-span-2" style={{ background: INK.background }} role="img" aria-label="Winding number round 0 against the radius, a staircase that steps up at each root's distance from 0">
          {Array.from({ length: d + 1 }, (_, w) => (
            <g key={w}>
              <line x1={sx(0)} x2={sx(R_MAX)} y1={sy(w)} y2={sy(w)} stroke={INK.grid} />
              <text x={sx(0) - 6} y={sy(w) + 4} fontSize={11} textAnchor="end" fill={INK.dim}>
                {w}
              </text>
            </g>
          ))}
          {steps.slice(1).map((s, k) =>
            s.w === null || steps[k].w === null ? null : (
              <line key={k} x1={sx(steps[k].rad)} x2={sx(s.rad)} y1={sy(steps[k].w!)} y2={sy(s.w)} stroke={INK.space} strokeWidth={2.5} />
            )
          )}
          {profile.jumps.map((j, k) => (
            <line key={k} x1={sx(j)} x2={sx(j)} y1={sy(0)} y2={sy(d)} stroke={INK.closed} strokeDasharray="3 3" />
          ))}
          <line x1={sx(r)} x2={sx(r)} y1={8} y2={GH - 16} stroke={INK.highlight} strokeWidth={2} />
          <text x={GW / 2} y={GH - 4} textAnchor="middle" fontSize={11} fill={INK.dim}>
            radius r (dashed: where the winding number jumps)
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={winding ?? 'undefined'} label="winding of the image round 0" alarming={winding === null} />
          <DemoStat value={d} label="degree" />
          <DemoStat value={profile.jumps.map((j) => j.toFixed(3)).join(', ') || '—'} label="radii where the count jumps" />
        </div>
        <DemoCallout tone={winding === null ? 'rose' : undefined}>{message}</DemoCallout>
        <LabeledSlider label="radius r" value={r} min={0} max={R_MAX} step={0.005} displayValue={r.toFixed(3)} onValueChange={setR} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={addRoot} disabled={d >= MAX_ROOTS}>
            Add a root
          </ActionButton>
          <ActionButton onClick={() => setRoots((rs) => (rs.length > 1 ? rs.slice(0, -1) : rs))} disabled={d <= 1}>
            Remove a root
          </ActionButton>
          <ActionButton onClick={shuffle}>Move the roots at random</ActionButton>
        </div>
        <DemoNote>
          The polynomial is (z − r₁)(z − r₂)… with the roots you place. The winding number is computed from the image curve alone, by following its angle round
          the circle; the jump radii are then found by bisection on that count. They land on the roots’ distances from 0, which is the theorem at work.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
