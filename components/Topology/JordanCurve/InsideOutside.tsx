'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { type Pt, rayCrossings, selfIntersections, windingNumber } from '@/lib/topology/plane-curves';
import { presetCurve } from '@/lib/topology/curve-presets';
import { pathOf, planeView, svgPoint } from '@/components/Topology/WindingNumbers/svgPointer';

/**
 * Build a closed polygon by clicking its corners, then test points: the ray from a point crosses
 * the curve an odd number of times exactly when the point is inside. Self-crossings are found and
 * flagged, and the ray can be aimed straight through a corner to see how that case is counted.
 */

const SIZE = 400;
const VIEW = planeView(SIZE, -2, 2, -2, 2);
const MAX_VERTICES = 80;

export function InsideOutside() {
  const [verts, setVerts] = useState<Pt[]>(() => presetCurve('star'));
  const [closed, setClosed] = useState(true);
  const [point, setPoint] = useState<Pt>([0.25, 0.3]);
  const [angle, setAngle] = useState((20 * Math.PI) / 180);
  const angleDeg = (angle * 180) / Math.PI;
  const dragging = useRef(false);

  const crossings = useMemo(() => selfIntersections(verts), [verts]);
  const simple = closed && verts.length >= 3 && crossings.length === 0;
  const hits = closed && verts.length >= 3 ? rayCrossings(verts, point, angle) : [];
  const onCurve = closed && verts.length >= 3 && windingNumber(verts, point, 1e-9) === null;
  const inside = hits.length % 2 === 1;
  const atVertex = hits.some((h) => h.atVertex);

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    const p = VIEW.inv(sx, sy);
    if (!closed) {
      const first = verts[0];
      if (first && verts.length >= 3 && Math.hypot(VIEW.x(first[0]) - sx, VIEW.y(first[1]) - sy) < 14) {
        setClosed(true);
        return;
      }
      if (verts.length < MAX_VERTICES) setVerts((v) => [...v, p]);
      return;
    }
    dragging.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setPoint(p);
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging.current) return;
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    setPoint(VIEW.inv(Math.max(0, Math.min(SIZE, sx)), Math.max(0, Math.min(SIZE, sy))));
  };
  const onUp = () => {
    dragging.current = false;
  };

  /** Point the ray exactly at the nearest corner of the curve. */
  const aimAtVertex = () => {
    let best: Pt | null = null;
    let bd = Infinity;
    for (const v of verts) {
      const d = Math.hypot(v[0] - point[0], v[1] - point[1]);
      if (d > 1e-9 && d < bd) [bd, best] = [d, v];
    }
    if (!best) return;
    const a = Math.atan2(best[1] - point[1], best[0] - point[0]);
    setAngle(a < 0 ? a + 2 * Math.PI : a);
  };

  const far: Pt = [point[0] + 8 * Math.cos(angle), point[1] + 8 * Math.sin(angle)];

  let message: string;
  if (!closed) message = verts.length < 3 ? 'Click to place corners of a polygon. Three or more, then click the first corner (or press Close) to join it up.' : `${verts.length} corners so far. Click the first corner to close the curve.`;
  else if (crossings.length) message = `This polygon crosses itself (${crossings.length} crossing${crossings.length === 1 ? '' : 's'}, ringed in rose), so it is not a Jordan curve. Parity still splits the plane, but into more than two regions, and "inside" stops meaning one thing.`;
  else if (onCurve) message = 'The point is on the curve itself: neither inside nor outside.';
  else if (atVertex)
    message = `The ray passes exactly through a corner. The rule counts a corner as lying just above the ray, so a curve that crosses the ray there counts once and a curve that only touches it counts twice or not at all. Total ${hits.length}: ${inside ? 'odd, inside' : 'even, outside'}.`;
  else message = `${hits.length} crossing${hits.length === 1 ? '' : 's'}: ${inside ? 'odd, so the point is inside' : 'even, so the point is outside'}. Turn the ray: the count changes by two at a time, never by one, so the answer never changes.`;

  return (
    <DemoFrame>
      <div className="p-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="mx-auto block max-w-[520px] touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="A polygon in violet, a yellow test point, and a ray from it with the crossings numbered"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {simple && <path d={pathOf(verts, VIEW, true)} fill={INK.open} fillOpacity={inside && !onCurve ? 0.14 : 0.05} />}
          <path d={pathOf(verts, VIEW, closed)} fill="none" stroke={INK.space} strokeWidth={2} strokeLinejoin="round" />
          {!closed && verts.map(([x, y], k) => <circle key={k} cx={VIEW.x(x)} cy={VIEW.y(y)} r={k === 0 ? 7 : 4} fill={k === 0 ? INK.highlight : INK.space} />)}
          {closed &&
            crossings.map((c, k) => <circle key={k} cx={VIEW.x(c.point[0])} cy={VIEW.y(c.point[1])} r={9} fill="none" stroke={INK.closed} strokeWidth={2.5} />)}
          {closed && verts.length >= 3 && (
            <>
              <line x1={VIEW.x(point[0])} y1={VIEW.y(point[1])} x2={VIEW.x(far[0])} y2={VIEW.y(far[1])} stroke={INK.path} strokeWidth={1.5} strokeDasharray="6 4" />
              {hits.map((h, k) => (
                <g key={k}>
                  <circle cx={VIEW.x(h.point[0])} cy={VIEW.y(h.point[1])} r={h.atVertex ? 9 : 7} fill={INK.path} stroke={h.atVertex ? INK.highlight : 'none'} strokeWidth={2} />
                  <text x={VIEW.x(h.point[0])} y={VIEW.y(h.point[1]) + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill={INK.background}>
                    {k + 1}
                  </text>
                </g>
              ))}
              <circle cx={VIEW.x(point[0])} cy={VIEW.y(point[1])} r={8} fill={INK.highlight} stroke={INK.background} strokeWidth={2} />
            </>
          )}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={closed ? hits.length : '—'} label="crossings of the ray" />
          <DemoStat value={!closed ? '—' : onCurve ? 'on the curve' : inside ? 'inside' : 'outside'} label="by parity" />
          <DemoStat value={!closed ? 'open' : crossings.length ? `${crossings.length} self-crossings` : 'simple'} label="the curve" alarming={closed && crossings.length > 0} />
        </div>
        <DemoCallout tone={closed && crossings.length ? 'rose' : undefined}>{message}</DemoCallout>
        <LabeledSlider label="direction of the ray" value={angleDeg} min={0} max={360} step={0.5} displayValue={`${angleDeg.toFixed(1)}°`} onValueChange={(v) => setAngle((v * Math.PI) / 180)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={aimAtVertex} disabled={!closed || verts.length < 3}>
            Aim the ray at a corner
          </ActionButton>
          {!closed && (
            <ActionButton primary onClick={() => setClosed(true)} disabled={verts.length < 3}>
              Close the curve
            </ActionButton>
          )}
          <ActionButton
            onClick={() => {
              setVerts([]);
              setClosed(false);
            }}
          >
            Draw a new polygon
          </ActionButton>
          <ActionButton
            onClick={() => {
              setVerts(presetCurve('star'));
              setClosed(true);
            }}
          >
            Star
          </ActionButton>
        </div>
        <DemoNote>Once the curve is closed, click or drag anywhere to move the test point. Crossings at a corner are ringed in yellow.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
