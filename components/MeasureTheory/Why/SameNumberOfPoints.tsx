'use client';

import React, { useMemo, useState } from 'react';
import { Board, type Handle, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, clamp, disc, fmt, label, line } from '../shared/kit';

/** The half circle: height of its centre, and its radius. */
const ARC = { y: 0.2, r: 0.62 };
type Mode = 'segment' | 'line' | 'square';

/** Deal the binary digits of t in turn to two numbers. */
function deal(t: number): [number, number] {
  const out: [number, number] = [0, 0];
  let r = Math.min(t, 1 - 2 ** -46);
  for (let i = 0; i < 46; i++) {
    r *= 2;
    if (r < 1) continue;
    out[i % 2] += 2 ** -(Math.floor(i / 2) + 1);
    r -= 1;
  }
  return out;
}

export function SameNumberOfPoints() {
  const [mode, setMode] = useState<Mode>('square');
  const [at, setAt] = useState(0.3);
  const [width, setWidth] = useState(0.2);
  const [length, setLength] = useState(2.4);
  // The tips of the arc have no partner, so the point to follow stops short of them.
  const spot = clamp(at, 0.001, 0.999);
  const end = Math.min(1, at + width);
  const cloud = useMemo(() => (mode === 'square' ? Array.from({ length: 9000 }, (_, i) => deal(at + ((i + 0.5) / 9000) * (end - at))) : []), [mode, at, end]);

  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    if (mode === 'square') {
      const [L, T] = [x(-0.92), y(0.93)];
      const side = Math.min(x(0.92) - L, y(-0.62) - T);
      const X0 = pen.width / 2 - side / 2;
      ctx.fillStyle = 'rgba(148,163,184,0.08)';
      ctx.fillRect(X0, T, side, side);
      cloud.forEach(([a, b], i) => {
        ctx.fillStyle = `hsl(${350 - 150 * (i / cloud.length)} 90% 68%)`;
        ctx.fillRect(X0 + a * side, T + (1 - b) * side, 2, 2);
      });
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(X0, T, side, side);
      const [u, v] = deal(at);
      disc(ctx, X0 + u * side, T + (1 - v) * side, 6, INK.inner);
      line(ctx, x(-0.92), y(-0.8), x(0.92), y(-0.8), INK.axis, 2);
      const grad = ctx.createLinearGradient(x(-0.92 + 1.84 * at), 0, x(-0.92 + 1.84 * end) + 1, 0);
      grad.addColorStop(0, 'hsl(350 90% 68%)');
      grad.addColorStop(1, 'hsl(200 90% 68%)');
      ctx.fillStyle = grad;
      ctx.fillRect(x(-0.92 + 1.84 * at), y(-0.8) - 4, Math.max(2, (x(0.92) - x(-0.92)) * (end - at)), 8);
      return;
    }
    if (mode === 'segment') {
      // The two segments are cut by lines through one point above them.
      const [top, low] = [0.25, -0.8];
      const half = 0.3;
      const long = (half * length);
      const apex = length > 1.001 ? top + ((top - low) * half) / (long - half) : null;
      const map = (s: number) => [-half + 2 * half * s, -long + 2 * long * s] as const;
      for (let i = 0; i <= 24; i++) {
        const [a, b] = map(i / 24);
        line(ctx, x(a), y(top), x(b), y(low), 'rgba(148,163,184,0.3)');
        if (apex !== null) line(ctx, x(0), y(apex), x(a), y(top), 'rgba(148,163,184,0.14)');
      }
      line(ctx, x(-half), y(top), x(half), y(top), INK.set, 5);
      line(ctx, x(-long), y(low), x(long), y(low), INK.outer, 5);
      const [a, b] = map(at);
      line(ctx, x(a), y(top), x(b), y(low), INK.inner, 2);
      if (apex !== null) line(ctx, x(0), y(apex), x(a), y(top), INK.inner, 2);
      label(ctx, 'length 1', x(half) + 10, y(top), INK.set);
      label(ctx, `length ${fmt(length, 1)}`, x(0), y(low) - 14, INK.outer, 'center');
      return;
    }
    // A half circle standing on an endless line: project from its centre.
    const [cx, cy, r] = [x(0), y(ARC.y), x(ARC.r) - x(0)];
    const ground = cy + r;
    const theta = (spot - 0.5) * Math.PI;
    line(ctx, 0, ground, pen.width, ground, INK.outer, 4);
    ctx.strokeStyle = INK.set;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI);
    ctx.stroke();
    for (let i = 1; i < 32; i++) {
      const t = (i / 32 - 0.5) * Math.PI;
      line(ctx, cx, cy, cx + r * Math.tan(t), ground, 'rgba(148,163,184,0.25)');
    }
    line(ctx, cx, cy, cx + clamp(r * Math.tan(theta), -1e5, 1e5), ground, INK.inner, 2);
    disc(ctx, cx + clamp(r * Math.tan(theta), -1e5, 1e5), ground, 6, INK.inner);
    label(ctx, 'the half circle', cx, cy - 14, INK.set, 'center');
    label(ctx, 'a line without ends', cx, ground + 18, INK.outer, 'center');
  };
  // Each picture has the followed point as a handle, on both sides of the match where both are in view.
  const follow = { colour: INK.inner, says: fmt(mode === 'line' ? spot : at, 3) };
  const theta = (spot - 0.5) * Math.PI;
  const long = 0.3 * length;
  const handles: Handle[] = mode === 'square'
    ? [{ ...follow, id: 'start', label: 'start of the stretch', x: -0.92 + 1.84 * at, y: -0.8, axis: 'x', step: 0.01, onMove: (x) => setAt(clamp((x + 0.92) / 1.84, 0, 1)) }]
    : mode === 'segment'
      ? [
          { ...follow, id: 'above', label: 'point of the short line', x: -0.3 + 0.6 * at, y: 0.25, axis: 'x', step: 0.01, onMove: (x) => setAt(clamp((x + 0.3) / 0.6, 0, 1)) },
          { ...follow, id: 'below', label: 'its partner on the long line', x: -long + 2 * long * at, y: -0.8, axis: 'x', step: 0.01, onMove: (x) => setAt(clamp((x + long) / (2 * long), 0, 1)) },
        ]
      : [{ ...follow, id: 'arc', label: 'point of the arc', x: ARC.r * Math.sin(theta), y: ARC.y - ARC.r * Math.cos(theta), step: 0.02, onMove: (x, y) => setAt(clamp(Math.atan2(x, Math.max(1e-6, ARC.y - y)) / Math.PI + 0.5, 0.001, 0.999)) }];
  const reach = Math.tan((spot - 0.5) * Math.PI);
  return (
    <DemoFrame>
      <Board view={[-1, 1, -1, 1]} height={430} even={mode === 'line'} handles={handles} draw={draw} label="A set of points matched one to one with a larger one" />
      <DemoControls>
        <OptionGroup
          aria-label="What to match"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: 'square', label: 'A line and a square' },
            { value: 'segment', label: 'A short line and a long one' },
            { value: 'line', label: 'An arc and an endless line' },
          ]}
        />
        <LabeledSlider label={mode === 'square' ? 'Start of the stretch of line' : 'Point to follow'} displayValue={fmt(mode === 'line' ? spot : at, 3)} value={mode === 'line' ? spot : at} min={mode === 'line' ? 0.001 : 0} max={mode === 'line' ? 0.999 : 1} step={0.001} onValueChange={setAt} />
        {mode === 'square' && <LabeledSlider label="Length of the stretch" displayValue={fmt(end - at, 3)} value={width} min={0.01} max={1} step={0.01} onValueChange={setWidth} />}
        {mode === 'segment' && <LabeledSlider label="Length of the lower line" displayValue={fmt(length, 1)} value={length} min={1} max={3.2} step={0.1} onValueChange={setLength} />}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value="1" label="partners of every point" />
          <DemoStat value={mode === 'square' ? fmt(end - at, 3) : mode === 'segment' ? `1 and ${fmt(length, 1)}` : Math.abs(reach) > 1000 ? 'beyond 1,000' : fmt(reach, 2)} label={mode === 'square' ? 'length of the stretch, and area it lands on' : mode === 'segment' ? 'the two lengths' : 'where the point lands, in radii'} />
        </div>
        <DemoCallout>
          {mode === 'square'
            ? 'Write a point of the line in binary and deal its digits to two hands: the odd places make x, the even places y. The line has enough points to fill the square, and no two of them need share a place once the few numbers with two spellings are patched. So a line and a square have equally many points, and counting points cannot tell length from area.'
            : mode === 'segment'
              ? length > 1.05
                ? `Every point above has one partner below and every point below has one above. The lower line is ${fmt(length, 1)} times as long, and has no more points.`
                : 'With equal lengths the match is no surprise. Stretch the lower line.'
              : 'Slide the point towards the tip of the arc. Its partner runs off as far as you like, and no point of the endless line is ever missed. The two tips themselves are left out.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
