'use client';

import React, { useState } from 'react';
import { type Vec, DEG, add, polar, toDegrees, vec } from '@/lib/geometry/core';
import { GREAT_PYRAMID, thalesMeasurement } from '@/lib/geometry/congruence';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { type View, useBoard } from '../shared/board';
import { INK, label } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, useSyncedPoints } from './shared';

/**
 * Thales’ shadow: a 1 m stick and the Great Pyramid in the same sunlight
 * cast shadows in the same proportion to their heights.
 */

const { height: H, base: BASE } = GREAT_PYRAMID;
const HALF = BASE / 2;
const APEX = vec(0, H);
const VIEW: View = { xMin: -270, xMax: 380, yMin: -45, yMax: 345 };
const SUN_DISTANCE = 175;
const MIN_E = 20;
const MAX_E = 80;
const SUNLIGHT = '#fde68a';
/** The angle at which the faces slope: steeper sunlight than this lights the whole face. */
const FACE_SLOPE = toDegrees(Math.atan2(H, HALF));

const sunAt = (e: number): Vec => add(APEX, polar(SUN_DISTANCE, Math.PI - e * DEG));

export function ThalesPanel() {
  const [e, setE] = useState(40);
  const m = thalesMeasurement(e * DEG);
  const sun = sunAt(e);

  const { ref, points, setPoints, bind } = useBoard<'Sun'>({
    view: VIEW,
    initial: { Sun: sun },
    constrain: (_id, p) => {
      const angle = toDegrees(Math.atan2(p.y - APEX.y, APEX.x - p.x));
      const next = Math.round(Math.max(MIN_E, Math.min(MAX_E, angle)) * 2) / 2;
      setE(next);
      return sunAt(next);
    },
    draw: (b) => {
      const ctx = b.ctx;
      // Ground and pyramid.
      b.segment(vec(VIEW.xMin - 100, 0), vec(VIEW.xMax + 100, 0), { colour: INK.axis, width: 1.5 });
      b.polygon([vec(-HALF, 0), APEX, vec(HALF, 0)], { colour: 'rgba(251, 191, 36, 0.8)', width: 1.5, fill: 'rgba(251, 191, 36, 0.18)' });
      if (!m) return;
      const tip = m.apexShadowTip;
      // Sunbeams: one through the apex to the tip of its shadow, and a few parallel ones.
      for (const off of [-60, 60]) {
        const from = add(sun, vec(off, 0));
        b.segment(from, add(from, vec(Math.cos(e * DEG) * 900, -Math.sin(e * DEG) * 900)), { colour: 'rgba(253, 230, 138, 0.25)', width: 1 });
      }
      b.segment(sun, tip, { colour: SUNLIGHT, width: 1.5, dash: [6, 4] });
      // The similar triangle: centre of the base, apex, tip of the shadow.
      b.polygon([vec(0, 0), APEX, tip], { colour: 'none', fill: INK.resultSoft });
      b.segment(vec(0, 0), APEX, { colour: INK.result, width: 2, dash: [4, 3] });
      // The shadow beyond the base, and the length measured from the centre.
      if (m.beyond > 0) b.segment(vec(HALF, 0), tip, { colour: 'rgba(100, 116, 139, 0.9)', width: 7 });
      b.segment(vec(0, -16), vec(tip.x, -16), { colour: INK.measured, width: 1.25 });
      b.segment(vec(0, -10), vec(0, -22), { colour: INK.measured, width: 1.25 });
      b.segment(vec(tip.x, -10), vec(tip.x, -22), { colour: INK.measured, width: 1.25 });
      b.text(vec(tip.x / 2, -16), `L = ${fmt(m.fromCentre, 1)} m`, { colour: INK.measured, align: 'center', dy: 16 });
      b.text(vec(0, H / 2), `${fmt(m.height, 1)} m?`, { colour: INK.result, align: 'right', dx: -8 });
      b.point(tip, INK.measured, 4);
      // The Sun.
      const [sx, sy] = b.toScreen(sun);
      ctx.save();
      ctx.fillStyle = 'rgba(253, 230, 138, 0.18)';
      ctx.beginPath();
      ctx.arc(sx, sy, 20, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      b.handle(points.Sun ?? sun, 'Sun', '#facc15');
      b.angle(tip, vec(tip.x - 60, 0), APEX, { colour: INK.angle, radiusPx: 26, text: `${fmt(e, 1)}°` });
      // Inset: the stick, enlarged, with its shadow.
      const px = 40; // pixels per metre in the inset
      const w = Math.min(190, b.width * 0.45);
      const x0 = b.width - w - 10;
      const y0 = 10;
      const hBox = 96;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = INK.grid;
      ctx.fillRect(x0, y0, w, hBox);
      ctx.strokeRect(x0, y0, w, hBox);
      const gy = y0 + hBox - 22;
      const sx0 = x0 + 18;
      const shadowPx = Math.min(w - 30, m.stickShadow * px);
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(x0 + 6, gy);
      ctx.lineTo(x0 + w - 6, gy);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.9)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sx0, gy);
      ctx.lineTo(sx0 + shadowPx, gy);
      ctx.stroke();
      ctx.fillStyle = INK.resultSoft;
      ctx.beginPath();
      ctx.moveTo(sx0, gy);
      ctx.lineTo(sx0, gy - px);
      ctx.lineTo(sx0 + shadowPx, gy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = SUNLIGHT;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(sx0, gy - px);
      ctx.lineTo(sx0 + shadowPx, gy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = INK.measured;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx0, gy);
      ctx.lineTo(sx0, gy - px);
      ctx.stroke();
      ctx.restore();
      label(ctx, '1 m', sx0 + 6, gy - px / 2, INK.measured);
      label(ctx, `s = ${fmt(m.stickShadow)} m`, sx0 + 4, gy + 14, INK.measured);
      label(ctx, 'stick, enlarged', x0 + w - 6, y0 + 12, INK.dim, 'right');
    },
    deps: [e],
  });
  useSyncedPoints(points, setPoints, { Sun: sun });

  const steep = e > FACE_SLOPE;

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none"
        aria-label="The Great Pyramid and its shadow, with a 1 metre stick enlarged in a box. Drag the Sun to change its height in the sky, or focus the picture and use the arrow keys."
      />
      <DemoControls>
        <LabeledSlider label="Height of the Sun above the horizon" value={e} displayValue={`${fmt(e, 1)}°`} min={MIN_E} max={MAX_E} step={0.5} onValueChange={setE} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={m ? `${fmt(m.stickShadow)} m` : '—'} label="stick’s shadow, s (stick 1 m)" />
          <DemoStat value={m ? `${fmt(m.fromCentre, 1)} m` : '—'} label={`pyramid’s shadow from the centre, L = ${fmt(HALF, 1)} + beyond`} />
          <DemoStat value={m ? `${fmt(m.height, 1)} m` : '—'} label="height = 1 ÷ s × L" tone="emerald" />
          <DemoStat value={`${H} m`} label="the pyramid as built" tone="teal" />
        </div>
        <DemoCallout>
          {m && !steep && (
            <>
              The stick’s shadow is {fmt(m.stickShadow)} times as long as the stick, so the pyramid’s shadow, {fmt(m.fromCentre, 1)} m from the centre of the base, is {fmt(m.stickShadow)} times its height: {fmt(m.fromCentre, 1)} ÷ {fmt(m.stickShadow)} = {fmt(m.height, 1)} m.
              {Math.abs(e - 45) < 0.3 && ' At 45° every shadow is exactly as long as the thing casting it: the moment the story says Thales waited for.'}
            </>
          )}
          {m && steep && (
            <>
              With the Sun higher than {fmt(FACE_SLOPE, 1)}°, the slope of the faces, the whole face is lit and the apex’s shadow would fall {fmt(-m.beyond, 1)} m inside the edge of the base, where nobody can measure it. The arithmetic still gives {fmt(m.height, 1)} m, but Thales needed a lower Sun.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour="#facc15">the Sun (drag it)</Key>
          <Key colour={SUNLIGHT} dashed>
            the sunbeam past the apex
          </Key>
          <Key colour={INK.result} dashed>
            height found from the shadows
          </Key>
          <Key colour={INK.measured}>lengths measured on the ground</Key>
        </Legend>
        <DemoNote>
          Metres throughout, in the vertical plane through the centre of the pyramid with the Sun straight ahead of a face. The Sun is so far away that its rays arrive parallel, so the stick and the pyramid make similar triangles with their shadows.
        </DemoNote>
      </DemoControls>
    </>
  );
}
