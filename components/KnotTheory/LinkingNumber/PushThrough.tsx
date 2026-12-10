'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { type Vec2 } from '@/lib/knots/layout';
import { closestApproach, crossingsBetween, isTrusted, throughRing, touchingPositions } from '@/lib/knots/linking';
import { type Projection, type Vec3, gaussLinking, projectCurves } from '@/lib/knots/project';
import { cameraRotation } from '@/lib/knots/views';
import { DiagramView } from '../shared/DiagramView';
import { INK, STRAND } from '../shared/palette';
import { minus, signed } from '../shared/format';

/**
 * Slide the amber ring through the cyan one. Gauss's integral stays a whole number, and it changes
 * only at the instants when the two rings touch, which is the one thing a deformation of a link is
 * not allowed to do. The picture is a fixed view of the two rings in space, redrawn from depth.
 */

const MIN = -2.9, MAX = 2.9;
const SCALE = 1 / 3;
const VIEW = cameraRotation(0.5, 0.62);
const TOUCH = touchingPositions();

const scaled = (s: number): Vec3[][] => throughRing(s).map((c) => c.map((p) => p.map((v) => v * SCALE) as Vec3));

const fmt = (x: number, dp = 4) => minus((Math.abs(x) < 0.5 * 10 ** -dp ? 0 : x).toFixed(dp));

export function PushThrough() {
  const [s, setS] = useState(-2.6);
  const last = useRef<Projection | null>(null);
  const curves = useMemo(() => throughRing(s), [s]);
  const integral = useMemo(() => gaussLinking(curves[0], curves[1]), [curves]);
  const gap = useMemo(() => closestApproach(curves[0], curves[1]), [curves]);
  const projection = useMemo(() => {
    try {
      const p = projectCurves(scaled(s), VIEW);
      if (isTrusted(p)) last.current = p;
    } catch {
      // Keep the last picture.
    }
    return last.current ?? projectCurves(scaled(-2.6), VIEW);
  }, [s]);
  const between = crossingsBetween(projection, 0, 1);
  const half = between.reduce((a, c) => a + c.sign, 0) / 2;
  const profile = useMemo(
    () =>
      Array.from({ length: 321 }, (_, i) => {
        const x = MIN + ((MAX - MIN) * i) / 320;
        const [a, b] = throughRing(x, 60);
        return [x, gaussLinking(a, b)] as [number, number];
      }),
    [],
  );
  const touching = gap < 0.06;
  const lk = Math.round(integral);
  const next = TOUCH.find((t) => t > s + 1e-9);
  const prev = [...TOUCH].reverse().find((t) => t < s - 1e-9);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="p-2">
          <DiagramView
            drawing={projection.drawing}
            raw
            height={300}
            pieceColour={(piece) => STRAND[piece.comp % STRAND.length]}
            overlay={(toScreen) => (
              <g pointerEvents="none">
                {between.map((c) => {
                  const [x, y] = toScreen(projection.drawing.crossings[c.index].p as Vec2);
                  const colour = c.sign === 1 ? INK.positive : INK.negative;
                  return (
                    <g key={c.index}>
                      <circle cx={x} cy={y - 16} r={7.5} fill={INK.background} stroke={colour} strokeWidth={1.4} />
                      <text x={x} y={y - 11.8} textAnchor="middle" fontSize={12} fontWeight={800} fill={colour}>
                        {c.sign === 1 ? '+' : '−'}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
            ariaLabel={`The cyan ring and the amber ring, ${between.length} crossings between them, linking number ${signed(half)}.`}
          />
        </div>
        <div className="flex items-center p-3">
          <ProfileChart profile={profile} s={s} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <DemoStat value={fmt(integral)} label="Gauss integral" tone="amber" />
        <DemoStat value={signed(half)} label="Half the signed crossings" tone="cyan" />
        <DemoStat value={gap.toFixed(3)} label="Closest the rings come" alarming={touching} />
        <DemoStat value={between.length} label="Crossings between them" />
      </div>
      <DemoControls>
        <LabeledSlider label="Slide the amber ring" value={s} min={MIN} max={MAX} step={0.01} displayValue={minus(s.toFixed(2))} onValueChange={setS} tone="amber" />
        <DemoCallout tone={touching ? 'rose' : undefined}>
          {touching ? (
            <>
              The rings are touching here: they come within {gap.toFixed(3)} of each other. With the curves meeting, Gauss’s integral has no meaning, and this is
              the only kind of moment at which its value can jump. A deformation of a link never lets the strands meet, so it never changes the linking number.
            </>
          ) : (
            <>
              The integral is {fmt(integral)}: a whole number, {signed(lk)}, matching half the signed count of the {between.length} crossing
              {between.length === 1 ? '' : 's'} between the rings in the picture.{' '}
              {lk === 0 ? 'The amber ring either misses the cyan disc or passes through it twice in opposite directions. ' : 'The amber ring passes once through the cyan one. '}
              It stays {signed(lk)}
              {prev !== undefined && next !== undefined
                ? ` for every position between ${minus(prev.toFixed(2))} and ${minus(next.toFixed(2))}, where the rings touch.`
                : next !== undefined
                  ? ` until the rings first touch, at ${minus(next.toFixed(2))}.`
                  : prev !== undefined
                    ? ` ever since the rings last touched, at ${minus(prev.toFixed(2))}.`
                    : '.'}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

/** The integral against the slider position: flat, with jumps exactly where the rings touch (dashed). */
function ProfileChart({ profile, s }: { profile: [number, number][]; s: number }) {
  const W = 320, H = 220, L = 30, R = 10, T = 14, B = 34;
  const X = (x: number) => L + ((x - MIN) / (MAX - MIN)) * (W - L - R);
  const Y = (v: number) => T + ((1.4 - v) / 2.8) * (H - T - B);
  // Draw flat runs, breaking the line wherever the value jumps.
  const runs: string[] = [];
  let d = '';
  profile.forEach(([x, v], i) => {
    const r = Math.round(v);
    if (i && Math.round(profile[i - 1][1]) !== r) {
      runs.push(d);
      d = '';
    }
    d += `${d ? 'L' : 'M'}${X(x).toFixed(1)},${Y(r).toFixed(1)}`;
  });
  runs.push(d);
  const now = profile.reduce((a, b) => (Math.abs(b[0] - s) < Math.abs(a[0] - s) ? b : a));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Gauss integral against the position of the amber ring: 0, then +1, then 0, then −1, then 0, jumping only where the rings touch.">
      {[-1, 0, 1].map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke={INK.grid} />
          <text x={L - 6} y={Y(t) + 4} textAnchor="end" fontSize={11} fill={INK.muted}>
            {signed(t)}
          </text>
        </g>
      ))}
      {TOUCH.map((t) => (
        <line key={t} x1={X(t)} x2={X(t)} y1={T} y2={H - B} stroke={INK.negative} strokeOpacity={0.6} strokeDasharray="3 3" />
      ))}
      {runs.map((p, i) => (
        <path key={i} d={p} fill="none" stroke={STRAND[1]} strokeWidth={2.6} />
      ))}
      <circle cx={X(s)} cy={Y(Math.round(now[1]))} r={5} fill={INK.highlight} />
      <text x={L} y={H - 16} fontSize={11} fill={INK.muted}>
        amber ring position
      </text>
      <text x={W - R} y={H - 16} textAnchor="end" fontSize={11} fill={INK.negative} fillOpacity={0.8}>
        dashed: rings touch
      </text>
    </svg>
  );
}
