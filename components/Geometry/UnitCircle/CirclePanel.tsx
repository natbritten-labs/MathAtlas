'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, DEG, dist, vec } from '@/lib/geometry/core';
import { SPECIAL_ANGLES, exactTrig, formatPiMultiple, quadrant, referenceAngle, tangentLinePoint } from '@/lib/geometry/trig';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * The sixteen special angles on the unit circle. Pick one and its exact
 * coordinates appear, built by reflecting the first-quadrant triangle; the
 * tangent line at (1, 0) shows tan θ as a height.
 */

const VIEW = { xMin: -2.05, xMax: 2.05, yMin: -2.05, yMax: 2.05 };
const DOTS: Vec[] = SPECIAL_ANGLES.map((d) => exact(d).point);

function exact(degrees: number) {
  const e = exactTrig(degrees);
  if (!e) throw new Error(`no exact values for ${degrees}°`);
  return { ...e, point: vec(e.cos.value, e.sin.value) };
}

/** Index of the special angle nearest the direction of p. */
function nearestIndex(p: Vec): number {
  let d = Math.atan2(p.y, p.x) / DEG;
  if (d < 0) d += 360;
  let best = 0;
  let bestGap = Infinity;
  SPECIAL_ANGLES.forEach((a, i) => {
    const gap = Math.min(Math.abs(a - d), 360 - Math.abs(a - d));
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  });
  return best;
}

function reflectionText(degrees: number): string {
  const q = quadrant(degrees);
  const ref = referenceAngle(degrees);
  if (q === null) return 'On an axis: one coordinate is 0 and the other is ±1.';
  if (q === 1) return `The first-quadrant triangle itself, with angle ${ref}° at O.`;
  if (q === 2) return `The ${ref}° triangle reflected in the y-axis: cos changes sign, sin keeps it.`;
  if (q === 3) return `The ${ref}° triangle reflected in both axes (a half turn): both coordinates change sign.`;
  return `The ${ref}° triangle reflected in the x-axis: cos keeps its sign, sin changes it.`;
}

export function CirclePanel() {
  const [index, setIndex] = useState(5);
  const [tangent, setTangent] = useState(true);

  const select = (i: number) => {
    const k = ((i % 16) + 16) % 16;
    setIndex(k);
    setPoints({ P: DOTS[k] });
  };

  const { ref, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { P: DOTS[5] },
    constrain: (_id, p) => {
      if (Math.hypot(p.x, p.y) < 1e-6) return DOTS[index];
      const k = nearestIndex(p);
      setIndex(k);
      return DOTS[k];
    },
    onTap: (p) => {
      let best = -1;
      let bestD = 0.3;
      DOTS.forEach((q, i) => {
        const d = dist(p, q);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best >= 0) select(best);
    },
    deps: [index, tangent],
    draw: (b) => {
      const degrees = SPECIAL_ANGLES[index];
      const e = exact(degrees);
      const P = e.point;
      const O = vec(0, 0);
      const Q = vec(P.x, 0);
      const ref = referenceAngle(degrees);
      const q = quadrant(degrees);

      b.segment(vec(-1.45, 0), vec(1.45, 0), { colour: INK.axis, width: 1 });
      b.segment(vec(0, -1.45), vec(0, 1.45), { colour: INK.axis, width: 1 });
      b.circle(O, 1, { colour: INK.measured, width: 1.5 });

      // The tangent line at (1, 0), and where the line OP meets it.
      if (tangent) {
        b.line(vec(1, -1), vec(1, 1), { colour: INK.tangent, width: 1.25, dash: [6, 4] });
        const T = tangentLinePoint(degrees);
        if (T) {
          b.segment(O, T, { colour: INK.tangent, width: 1.25 });
          b.segment(vec(1, 0), T, { colour: INK.tangent, width: 4 });
          b.point(T, INK.tangent, 4);
          b.text(T, `tan θ = ${e.tan?.text ?? ''}`, { colour: INK.tangent, dx: 8, dy: T.y >= 0 ? -6 : 14 });
        } else {
          b.text(vec(1, 1.65), 'OP never meets this line', { colour: INK.tangent, align: 'center' });
        }
      }

      // The first-quadrant triangle it is a reflection of, faint.
      if (q !== null && q !== 1) {
        const R = vec(Math.cos(ref * DEG), Math.sin(ref * DEG));
        b.polygon([O, vec(R.x, 0), R], { colour: INK.construct, width: 1, dash: [4, 4] });
      }

      // The angle, the triangle and the coordinates.
      b.arc(O, 0.22, 0, Math.max(degrees, 0.0001) * DEG, { colour: INK.angle, width: 2 });
      if (q !== null) {
        b.polygon([O, Q, P], { fill: 'rgba(148, 163, 184, 0.1)', colour: 'none' });
        b.angle(Q, O, P, { colour: INK.measured, radiusPx: 10 });
      }
      b.segment(O, P, { colour: INK.measured, width: 2 });
      b.segment(O, Q, { colour: INK.cosine, width: 3.5 });
      b.segment(Q, P, { colour: INK.sine, width: 3.5 });

      // The special angles.
      SPECIAL_ANGLES.forEach((a, i) => {
        const D = DOTS[i];
        b.point(D, i === index ? INK.handle : INK.muted, i === index ? 0 : 4);
        b.text(vec(D.x * 1.2, D.y * 1.2), `${a}°`, { colour: i === index ? INK.text : INK.muted, align: 'center', dy: 4 });
      });

      const right = P.x >= -1e-9;
      b.handle(P);
      b.text(P, `(${e.cos.text}, ${e.sin.text})`, { colour: INK.text, align: right ? 'left' : 'right', dx: right ? 12 : -12, dy: P.y >= -1e-9 ? -12 : 20 });
    },
  });

  const degrees = SPECIAL_ANGLES[index];
  const e = exact(degrees);
  const pi = formatPiMultiple(degrees * DEG) ?? '';

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[360px] w-full touch-none sm:h-[400px]"
          aria-label={`The unit circle with its sixteen special angles. Selected: ${degrees}°, at (${e.cos.text}, ${e.sin.text}). Tap a dot or drag the blue point to choose another, or use the Previous and Next buttons.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => select(index - 1)}>Previous angle</ActionButton>
          <ActionButton onClick={() => select(index + 1)}>Next angle</ActionButton>
          <ToggleButton pressed={tangent} onPressedChange={setTangent}>
            Tangent line
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat label="θ" value={`${degrees}° = ${pi}`} tone="violet" />
          <DemoStat label={`cos θ ≈ ${fixed(e.cos.value, 4)}`} value={e.cos.text} tone="cyan" />
          <DemoStat label={`sin θ ≈ ${fixed(e.sin.value, 4)}`} value={e.sin.text} tone="rose" />
          <DemoStat label={e.tan ? `tan θ ≈ ${fixed(e.tan.value, 4)}` : 'tan θ: cos θ = 0'} value={e.tan ? e.tan.text : 'undefined'} tone="amber" />
          <DemoStat label="reference angle" value={`${referenceAngle(degrees)}°`} />
        </div>
        <DemoCallout>
          {reflectionText(degrees)}
          {tangent &&
            (e.tan
              ? ` The line from O through P meets the tangent line at height tan θ = sin θ ÷ cos θ, the slope of OP.`
              : ` OP is vertical, parallel to the tangent line, so they never meet: tan ${degrees}° is undefined, since cos ${degrees}° = 0 and sin θ ÷ cos θ would divide by zero.`)}
        </DemoCallout>
        <div className="relative max-h-[320px] overflow-auto rounded-md border">
          <table className="w-full min-w-[440px] text-left text-xs tabular-nums">
            <thead className="sticky top-0 bg-background text-muted-foreground">
              <tr className="border-b">
                <th className="px-2 py-1.5 font-medium">θ</th>
                <th className="px-2 py-1.5 font-medium">radians</th>
                <th className="px-2 py-1.5 font-medium">sin θ</th>
                <th className="px-2 py-1.5 font-medium">cos θ</th>
                <th className="px-2 py-1.5 font-medium">tan θ</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {SPECIAL_ANGLES.map((d, i) => {
                const row = exact(d);
                return (
                  <tr key={d} className={i === index ? 'border-b bg-primary/15' : 'border-b last:border-0'}>
                    <td className="px-2 py-1">
                      <button type="button" className="underline-offset-2 hover:underline" onClick={() => select(i)}>
                        {d}°
                      </button>
                    </td>
                    <td className="px-2 py-1">{formatPiMultiple(d * DEG)}</td>
                    <td className="px-2 py-1">{row.sin.text}</td>
                    <td className="px-2 py-1">{row.cos.text}</td>
                    <td className="px-2 py-1">{row.tan ? row.tan.text : 'undefined'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.cosine}>cos θ, across</Key>
          <Key colour={INK.sine}>sin θ, up</Key>
          <Key colour={INK.tangent}>tan θ, on the tangent line</Key>
          <Key colour={INK.construct} dashed>
            the first-quadrant triangle it reflects
          </Key>
        </Legend>
        <DemoNote>
          Tap a dot, drag the blue point (it snaps to the special angles), or tap an angle in the table. Every point is a
          reflection of the 30°, 45° or 60° triangle, so its coordinates are those of the triangle with the signs of its
          quadrant. 1⁄√3 is the same number as √3⁄3.
        </DemoNote>
      </DemoControls>
    </>
  );
}
