'use client';

import React, { useRef, useState } from 'react';
import { gcd } from '@/lib/group-theory/perm';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, ToggleButton, alpha, blend, cssPoint, label, useCanvas } from '../shared/kit';

type Pt = readonly [number, number];
const DEG = Math.PI / 180;
/** The angle whose turns are spread most evenly and never repeat: no fraction of a full circle. */
const NEVER = 180 * ((3 - Math.sqrt(5)) / 2);
const COPIES = 240;
const FIRST: Pt[][] = [
  [[0.34, 0.06], [0.52, 0.1], [0.68, 0.06], [0.82, 0.15]],
  [[0.52, 0.1], [0.6, 0.2], [0.72, 0.24]],
  [[0.68, 0.06], [0.74, 0.02], [0.88, 0.05]],
];

/** How many mirror images two mirrors at a whole number of degrees make, the drawing itself included. */
export const imagesAt = (degrees: number) => (2 * 360) / gcd(360, 2 * degrees);

/** Two mirrors through a point. Draw between them, and every reflection of a reflection appears. */
export function DihedralGenerator() {
  const [angle, setAngle] = useState(36);
  const [base, setBase] = useState(12);
  const [never, setNever] = useState(false);
  const [strokes, setStrokes] = useState<readonly (readonly Pt[])[]>(FIRST);
  const [odd, setOdd] = useState(true);
  const live = useRef<Pt[] | null>(null);
  const [, redraw] = useState(0);
  const between = never ? NEVER : angle;
  const images = never ? Infinity : imagesAt(angle);
  const shown = Math.min(images, COPIES);

  const ref = useCanvas((ctx, w, h) => {
    const [cx, cy, R] = [w / 2, h / 2, 0.47 * Math.min(w, h)];
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
    g.addColorStop(0, alpha(INK.chosen, 0.13));
    g.addColorStop(1, alpha(INK.chosen, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = ctx.lineJoin = 'round';
    // Where every mirror line lands.
    ctx.strokeStyle = INK.grid;
    ctx.lineWidth = 1;
    if (images <= 72) for (let k = 0; k < images / 2; k++) {
      const t = (base + (k * 360) / images) * DEG;
      ctx.beginPath();
      ctx.moveTo(cx - R * Math.cos(t), cy + R * Math.sin(t));
      ctx.lineTo(cx + R * Math.cos(t), cy - R * Math.sin(t));
      ctx.stroke();
    }
    const all = live.current ? [...strokes, live.current] : strokes;
    for (let k = shown - 1; k >= 0; k--) {
      // Even copies are turns by twice the angle; odd ones are reflected in the first mirror as well.
      const flip = k % 2 === 1;
      if (flip && !odd) continue;
      const t = 2 * between * Math.floor(k / 2) * DEG;
      const colour = k === 0 ? INK.home : flip ? INK.b : INK.chosen;
      ctx.strokeStyle = k === 0 ? colour : blend(colour, INK.background, images > 60 ? 0.25 : 0.08);
      ctx.lineWidth = k === 0 ? 3.4 : images > 60 ? 1.1 : 2.3;
      for (const s of all) {
        ctx.beginPath();
        s.forEach(([x, y], i) => {
          const r = Math.hypot(x, y);
          const a = Math.atan2(y, x);
          const b = (flip ? -a : a) + t + base * DEG;
          const [px, py] = [cx + R * r * Math.cos(b), cy - R * r * Math.sin(b)];
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        });
        ctx.stroke();
      }
    }
    for (const [i, t] of [base, base + between].entries()) {
      const [x, y] = [Math.cos(t * DEG), Math.sin(t * DEG)];
      ctx.strokeStyle = i ? INK.b : INK.a;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - R * x, cy + R * y);
      ctx.lineTo(cx + R * x, cy - R * y);
      ctx.stroke();
      ctx.fillStyle = i ? INK.b : INK.a;
      ctx.beginPath();
      ctx.arc(cx + R * x, cy - R * y, 9, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, i ? 'n' : 'm', cx + (R + 0) * x, cy - R * y, '#020617', 'center', '600 12px ui-sans-serif, system-ui, sans-serif');
    }
  }, [strokes, base, between, odd, images, shown, live.current]);

  const local = (e: React.PointerEvent<HTMLCanvasElement>): { at: Pt; polar: [number, number] } => {
    const [x, y] = cssPoint(e);
    const el = e.currentTarget;
    const R = 0.47 * Math.min(el.clientWidth, el.clientHeight) || 1;
    const [u, v] = [(x - el.clientWidth / 2) / R, (el.clientHeight / 2 - y) / R];
    const a = Math.atan2(v, u) - base * DEG;
    const r = Math.min(1.02, Math.hypot(u, v));
    return { at: [r * Math.cos(a), r * Math.sin(a)], polar: [r, Math.atan2(v, u) / DEG] };
  };
  const drag = useSinglePointerDrag<'m' | 'n' | 'draw'>({
    onStart: (e) => {
      const { at, polar } = local(e);
      const near = (t: number) => Math.hypot(polar[0] * Math.cos(polar[1] * DEG) - Math.cos(t * DEG), polar[0] * Math.sin(polar[1] * DEG) - Math.sin(t * DEG)) < 0.17;
      if (near(base + between)) return 'n';
      if (near(base)) return 'm';
      live.current = [at];
      return 'draw';
    },
    onMove: (e, what) => {
      const { at, polar } = local(e);
      if (what === 'draw') {
        const l = live.current;
        if (l && l.length < 400 && Math.hypot(at[0] - l[l.length - 1][0], at[1] - l[l.length - 1][1]) > 0.012) live.current = [...l, at];
        redraw((k) => k + 1);
        return;
      }
      const wrap = (d: number) => ((d % 360) + 360) % 360;
      if (what === 'm') setBase(Math.round(wrap(polar[1])));
      else {
        setNever(false);
        const d = wrap(polar[1] - base);
        setAngle(Math.max(5, Math.min(90, Math.round(d > 270 ? 5 : d))));
      }
    },
    onEnd: (what) => {
      if (what === 'draw' && live.current && live.current.length > 1) {
        const done = live.current;
        setStrokes((s) => [...s, done].slice(-24));
      }
      live.current = null;
      redraw((k) => k + 1);
    },
    onCancel: () => {
      live.current = null;
      redraw((k) => k + 1);
    },
  });

  const exact = !never && 180 % angle === 0;
  return (
    <DemoFrame>
      <canvas ref={ref} role="img" aria-label={`Two mirrors ${never ? 'at an angle that never closes up' : `${angle} degrees apart`} and the images of a drawing in them`} className="block w-full cursor-crosshair" style={{ height: 430, touchAction: 'pinch-zoom', background: INK.background }} {...drag} />
      <DemoControls>
        <DemoCallout>
          {never ? (
            <>This angle is not a fraction of a circle, so the turns never come back to the start. Only the first {COPIES} copies are drawn. The group has infinitely many elements, and two mirrors made it.</>
          ) : exact ? (
            <>The mirrors are {angle}° apart, which goes into 180° exactly {180 / angle} times. The {images} copies fit neatly round the circle: these are the {images} symmetries of a polygon with {180 / angle} sides{180 / angle === 2 ? ', which here is just a line segment with a thickness' : ''}.</>
          ) : (
            <>The mirrors are {angle}° apart. That does not go into 180°, so the copies overlap{images > COPIES ? ' before they close up' : ''}, but they still close up after {images}. You get the symmetries of a polygon with {images / 2} sides.</>
          )}
        </DemoCallout>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={never ? 'no end' : images} label="copies, the white original included" />
          <DemoStat value={never ? '137.5°' : `${2 * angle}°`} label="m then n: a turn by twice the angle" />
          <DemoStat value={never ? 'no end' : images / 2} label="turns; the other half are reflections" />
        </div>
        <LabeledSlider label="Angle between the mirrors" value={angle} displayValue={never ? 'never closes' : `${angle}°`} min={5} max={90} onValueChange={(v) => {
          setNever(false);
          setAngle(v);
        }} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Angle" options={[{ value: 60, label: '60°' }, { value: 45, label: '45°' }, { value: 36, label: '36°' }, { value: 15, label: '15°' }, { value: 40, label: '40°' }, { value: 0, label: 'Never closes' }]} value={never ? 0 : angle} onValueChange={(v) => {
            setNever(v === 0);
            if (v) setAngle(v);
          }} />
          <ToggleButton pressed={odd} onPressedChange={setOdd}>Show reflected copies</ToggleButton>
          <ActionButton onClick={() => setStrokes([])} disabled={!strokes.length}>Wipe the drawing</ActionButton>
          <ActionButton onClick={() => setStrokes(FIRST)}>Twig again</ActionButton>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
