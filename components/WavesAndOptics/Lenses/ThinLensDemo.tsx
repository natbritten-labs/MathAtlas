'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { arrow } from '@/components/Mechanics/shared/canvas';
import { magnification, thinLensImage } from '@/lib/waves/rays';
import { CanvasBox, INK, Key, Legend, clamp, cssPoint, disc, fmt, label, line, useCanvas } from '../shared/kit';

/**
 * A thin lens and the arrow the reader drags. Rays from the arrow's tip are bent by the lens (a ray at
 * height y turns by y/f) and the image is put where they cross, then compared with 1/u + 1/v = 1/f.
 */

const HALF_X = 62; // cm
const LENS_H = 13;

/** Where rays from (−u, h) that meet the lens at heights y₁ and y₂ cross after it (or appear to). */
function crossing(u: number, h: number, f: number): [number, number] | null {
  const after = (y: number) => (y - h) / u - y / f; // slope after the lens
  const y1 = h;
  const y2 = h - 5;
  const s1 = after(y1);
  const s2 = after(y2);
  if (Math.abs(s1 - s2) < 1e-9) return null;
  const x = (y2 - y1) / (s1 - s2);
  return [x, y1 + s1 * x];
}

export function ThinLensDemo() {
  const [kind, setKind] = useState<'converging' | 'diverging'>('converging');
  const [focal, setFocal] = useState(15);
  const [u, setU] = useState(40);
  const [h, setH] = useState(8);
  const f = kind === 'converging' ? focal : -focal;

  const image = crossing(u, h, f);
  const v = image ? image[0] : Infinity;
  const exact = thinLensImage(u, f);
  const m = magnification(u, exact);

  const geo = (width: number, height: number) => ({ cx: width / 2, cy: height / 2, s: width / (2 * HALF_X), sy: Math.min(width / (2 * HALF_X) * 2.2, height / 46) });
  const ref = useCanvas(
    (ctx, width, height) => {
      const g = geo(width, height);
      const X = (x: number) => g.cx + x * g.s;
      const Y = (y: number) => g.cy - y * g.sy;
      line(ctx, 0, g.cy, width, g.cy, INK.axis, 1);
      // The lens, drawn as a symbol of its shape.
      ctx.fillStyle = INK.glass;
      ctx.strokeStyle = INK.other;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const bulge = 9;
      if (f > 0) {
        ctx.moveTo(g.cx, Y(LENS_H));
        ctx.quadraticCurveTo(g.cx + bulge * 2, g.cy, g.cx, Y(-LENS_H));
        ctx.quadraticCurveTo(g.cx - bulge * 2, g.cy, g.cx, Y(LENS_H));
      } else {
        ctx.moveTo(g.cx - bulge, Y(LENS_H));
        ctx.lineTo(g.cx + bulge, Y(LENS_H));
        ctx.quadraticCurveTo(g.cx - bulge + 3, g.cy, g.cx + bulge, Y(-LENS_H));
        ctx.lineTo(g.cx - bulge, Y(-LENS_H));
        ctx.quadraticCurveTo(g.cx + bulge - 3, g.cy, g.cx - bulge, Y(LENS_H));
      }
      ctx.fill();
      ctx.stroke();
      for (const s of [-1, 1]) {
        disc(ctx, X(s * focal), g.cy, 3.5, INK.exact);
        label(ctx, 'F', X(s * focal), g.cy + 14, INK.exact, 'center');
      }
      // Rays from the tip at several heights on the lens.
      const heights = [h, 0, (h * f) / (f - u), LENS_H * 0.8, -LENS_H * 0.8].filter((y) => Number.isFinite(y) && Math.abs(y) <= LENS_H * 1.6);
      heights.forEach((y, i) => {
        const main = i < 3 && Math.abs(y) <= LENS_H * 1.6;
        const slope = (y - h) / u - y / f;
        ctx.globalAlpha = main ? 0.95 : 0.35;
        line(ctx, X(-u), Y(h), g.cx, Y(y), INK.measured, main ? 1.6 : 1);
        line(ctx, g.cx, Y(y), X(HALF_X), Y(y + slope * HALF_X), INK.measured, main ? 1.6 : 1);
        if (v < 0) line(ctx, g.cx, Y(y), X(Math.max(v, -HALF_X)), Y(y + slope * Math.max(v, -HALF_X)), INK.measured, 1, [3, 5]);
        ctx.globalAlpha = 1;
      });
      arrow(ctx, X(-u), g.cy, 0, -h * g.sy, INK.wave, 4);
      label(ctx, 'object (drag)', X(-u), h >= 0 ? g.cy + 14 : g.cy - 14, INK.wave, 'center');
      if (image && Math.abs(image[0]) < HALF_X * 1.4) {
        arrow(ctx, X(image[0]), g.cy, 0, -image[1] * g.sy, v > 0 ? INK.other : INK.drive, 4);
        label(ctx, v > 0 ? 'real image' : 'virtual image', clamp(X(image[0]), 40, width - 40), clamp(Y(image[1]) + (image[1] > 0 ? -14 : 14), 12, height - 12), v > 0 ? INK.other : INK.drive, 'center');
      }
    },
    [u, h, f],
  );
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = geo(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [px, py] = cssPoint(e);
    setU(clamp((g.cx - px) / g.s, 3, HALF_X - 4));
    setH(clamp((g.cy - py) / g.sy, -11, 11));
  };
  const drag = useSinglePointerDrag<boolean>({ onStart: (e) => { move(e); return true; }, onMove: move });

  const far = !Number.isFinite(exact) || Math.abs(exact) > 400;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} {...drag} className="h-[280px] w-full cursor-move touch-pinch-zoom sm:h-[360px]" role="img" aria-label={`An object ${fmt(u, 0)} cm from a ${kind} lens of focal length ${focal} cm and its image`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'converging', label: 'Converging lens' },
            { value: 'diverging', label: 'Diverging lens' },
          ]}
          value={kind}
          onValueChange={setKind}
          aria-label="Kind of lens"
        />
        <LabeledSlider label="Distance of the object, u" value={u} displayValue={`${fmt(u, 1)} cm`} min={3} max={HALF_X - 4} step={0.5} onValueChange={setU} />
        <LabeledSlider label="Focal length (size)" value={focal} displayValue={`${focal} cm`} min={8} max={30} step={1} onValueChange={setFocal} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={far ? 'very far' : `${fmt(v, 1)} cm`} label="where the rays cross" tone="amber" />
          <DemoStat value={far ? 'very far' : `${fmt(exact, 1)} cm`} label="1/v = 1/f − 1/u" tone="teal" />
          <DemoStat value={far ? '—' : `${fmt(m, 2)}×`} label="magnification −v/u" />
        </div>
        <DemoCallout>
          {f < 0 ? (
            <>A diverging lens spreads the rays, so they never meet. Traced back, they seem to come from a smaller upright image on the near side. Glasses for short sight use lenses like this.</>
          ) : far ? (
            <>The object is at the focus, so the rays leave parallel and the image is at infinity. Run backwards, this is how a lens burns a hole with sunlight.</>
          ) : u < f ? (
            <>Inside the focus the rays still spread after the lens, and seem to come from a larger, upright image behind the object. You are using the lens as a magnifying glass, at {fmt(m, 1)} times.</>
          ) : u > 2 * f ? (
            <>Beyond twice the focal length, the image is real, upside down and smaller than the object. This is a camera, and your eye.</>
          ) : u === 2 * f ? (
            <>At exactly twice the focal length, the image is real, upside down and the same size as the object, and just as far from the lens on the other side.</>
          ) : (
            <>Between one and two focal lengths, the image is real, upside down and larger than the object. This is a projector.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>rays from the tip</Key>
          <Key colour={INK.measured} dashed>
            traced back
          </Key>
          <Key colour={INK.exact} dot>
            focal points
          </Key>
        </Legend>
        <DemoNote>
          Ideal thin lens: a ray meeting it at height y turns through y/f. Distances to the right count as positive for images. Heights are stretched compared with distances so the rays are easier to follow.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
