'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/set-theory/countable';
import { hotelShift, hotelUnshift, type Rational } from '@/lib/set-theory/diagonal';
import { INK, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Demo 3, second tab: [0, 1) and (0, 1) have the same size although one has an extra point. The
 * points 0, ½, ⅓, ¼, … each move one place along (0 ↦ ½, 1/n ↦ 1/(n + 1)) while every other point
 * stays put, so 0 is left with nothing landing on it and nothing else is lost: Hilbert's hotel on a
 * line segment. Play animates the move; tap the segment to drop a point of your own and see its image.
 */

const H = 240;
const MARGIN = 28;
const LINE_Y = 170;
const GUESTS = 40; // 0 and 1/2 … 1/40
const MAX_Q = 1000;

function frac([p, q]: Rational): string {
  return q === 1 ? String(p) : `${p}/${q}`;
}

/** The guests in order: 0, 1/2, 1/3, …. */
const GUEST_POINTS: Rational[] = [[0, 1], ...Array.from({ length: GUESTS - 1 }, (_, i) => [1, i + 2] as Rational)];

export function HotelShiftPanel() {
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [mine, setMine] = useState<Rational[]>([
    [2, 3],
    [3, 4],
    [2, 5],
  ]);
  const [picked, setPicked] = useState<Rational>([1, 3]);

  useAnimationLoop((dt) => {
    const next = Math.min(1, t + Math.min(dt, 0.1) / 1.8);
    setT(next);
    if (next >= 1) setRunning(false);
  }, running);

  const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const shifted = useMemo(() => GUEST_POINTS.map((g) => hotelShift(g)!), []);
  // Checked on the drawn window: the images are all different, and every drawn point of (0, 1) is hit.
  const tally = useMemo(() => {
    const images = new Set(shifted.map(frac));
    const inside = GUEST_POINTS.filter((g) => g[0] > 0).map(frac);
    return { twice: shifted.length - images.size, missed: inside.filter((k) => !images.has(k)).length, zeroHit: images.has('0') };
  }, [shifted]);
  const pickedImage = hotelShift(picked);
  const pickedIsGuest = pickedImage !== null && (pickedImage[0] !== picked[0] || pickedImage[1] !== picked[1]);

  const ref = useCanvas(
    (ctx, width) => {
      const left = MARGIN;
      const right = width - MARGIN;
      const px = (v: number) => left + v * (right - left);

      ctx.strokeStyle = INK.a;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px(0), LINE_Y);
      ctx.lineTo(px(1), LINE_Y);
      ctx.stroke();
      // 1 is left out of both sets.
      ctx.fillStyle = INK.background;
      ctx.strokeStyle = INK.a;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px(1), LINE_Y, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      label(ctx, '1', px(1), LINE_Y + 22, INK.muted, 'center');
      label(ctx, '0', px(0), LINE_Y + 22, INK.muted, 'center');
      for (const [p, q] of [
        [1, 2],
        [1, 3],
        [1, 4],
      ] as Rational[])
        label(ctx, `${p}/${q}`, px(p / q), LINE_Y + 22, INK.muted, 'center');

      // Arcs: where each guest is going.
      GUEST_POINTS.forEach((g, i) => {
        const a = g[0] / g[1];
        const b = shifted[i][0] / shifted[i][1];
        const x0 = px(a);
        const x1 = px(b);
        const rise = Math.min(70, Math.abs(x1 - x0) * 0.6 + 6);
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, LINE_Y);
        ctx.quadraticCurveTo((x0 + x1) / 2, LINE_Y - 2 * rise, x1, LINE_Y);
        ctx.stroke();
      });

      // The guests, part way along their arcs.
      GUEST_POINTS.forEach((g, i) => {
        const a = g[0] / g[1];
        const b = shifted[i][0] / shifted[i][1];
        const x0 = px(a);
        const x1 = px(b);
        const rise = Math.min(70, Math.abs(x1 - x0) * 0.6 + 6);
        const s = ease;
        const x = (1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * ((x0 + x1) / 2) + s * s * x1;
        const y = (1 - s) * (1 - s) * LINE_Y + 2 * (1 - s) * s * (LINE_Y - 2 * rise) + s * s * LINE_Y;
        const r = i < 12 ? 5 : 3;
        const isPicked = g[0] === picked[0] && g[1] === picked[1];
        disc(ctx, x, y, r + (isPicked ? 2 : 0), isPicked ? INK.handle : INK.result);
      });

      // Ordinary points: they stay put.
      for (const m of mine) {
        const isPicked = m[0] === picked[0] && m[1] === picked[1];
        disc(ctx, px(m[0] / m[1]), LINE_Y, isPicked ? 7 : 5, isPicked ? INK.handle : INK.good);
        label(ctx, frac(m), px(m[0] / m[1]), LINE_Y - 12, INK.good, 'center');
      }

      // After the move, 0 is empty.
      if (t >= 1) {
        ctx.strokeStyle = INK.missed;
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(px(0), LINE_Y, 8, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'nothing lands on 0', px(0), LINE_Y + 40, INK.missed, 'left');
      }
      label(ctx, t >= 1 ? 'after: the image is (0, 1)' : t > 0 ? 'moving…' : 'before: [0, 1), with 0', px(0.5), 24, INK.text, 'center');
    },
    [t, mine, picked],
  );

  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x] = pointerPos(e);
    const w = e.currentTarget.getBoundingClientRect().width;
    const v = (x - MARGIN) / (w - 2 * MARGIN);
    if (v < 0 || v >= 1) return;
    // Snap to a guest or one of your points when close; otherwise drop a new point at a nearby fraction.
    const near = [...GUEST_POINTS.slice(0, 12), ...mine].find((r) => Math.abs((r[0] / r[1] - v) * (w - 2 * MARGIN)) < 8);
    if (near) {
      setPicked(near);
      return;
    }
    let p = Math.round(v * MAX_Q);
    let q = MAX_Q;
    const g = gcd(p, q) || 1;
    p /= g;
    q /= g;
    const point: Rational = [p, q];
    setPicked(point);
    if (hotelShift(point)![0] === p && hotelShift(point)![1] === q) setMine((old) => [...old.slice(-5), point]);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const all = [...GUEST_POINTS.slice(0, 12), ...mine].sort((a, b) => a[0] / a[1] - b[0] / b[1]);
    const i = all.findIndex((r) => r[0] === picked[0] && r[1] === picked[1]);
    if (e.key === 'ArrowRight') setPicked(all[Math.min(all.length - 1, i + 1)]);
    else if (e.key === 'ArrowLeft') setPicked(all[Math.max(0, i - 1)]);
    else return;
    e.preventDefault();
  };

  const back = hotelUnshift(picked);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full cursor-pointer touch-manipulation"
          style={{ height: H }}
          tabIndex={0}
          role="img"
          aria-label={`The segment from 0 to 1. The points 0, 1/2, 1/3, … ${t >= 1 ? 'have each moved one place along, leaving 0 empty' : 'are about to move one place along'}. Selected point ${frac(picked)}. Use the left and right arrow keys to choose a point, or tap the segment.`}
          onPointerDown={tap}
          onKeyDown={onKey}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (t >= 1) setT(0);
            setRunning((r) => !r);
          }}
          onStep={() => setT(1)}
          onReset={() => {
            setRunning(false);
            setT(0);
          }}
        />
        <DemoCallout>
          {pickedImage === null
            ? `${frac(picked)} is not in [0, 1).`
            : pickedIsGuest
              ? `${frac(picked)} is one of the moving points: it goes to ${frac(pickedImage)}${
                  back ? `, and the point that moves onto it is ${frac(back)}` : ', and nothing moves onto it, because 0 is not in (0, 1)'
                }. Every moving point is replaced by the one before it, except 0, which nobody replaces.`
              : `${frac(picked)} is neither 0 nor 1/n, so it stays where it is: ${frac(picked)} ↦ ${frac(pickedImage)}. Almost every point of the segment is like this.`}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pickedImage ? `${frac(picked)} ↦ ${frac(pickedImage)}` : '—'} label="the point you picked" />
          <DemoStat value={tally.zeroHit ? '0 is hit' : '0 is free'} label="after the move" />
          <DemoStat value={tally.twice} label={`points hit twice (first ${GUESTS} moving points)`} />
          <DemoStat value={tally.missed} label="drawn points of (0, 1) left empty" />
        </div>
        <Legend>
          <Key colour={INK.result}>0, 1/2, 1/3, … (they move)</Key>
          <Key colour={INK.good}>other points (they stay)</Key>
          <Key colour={INK.missed} dashed>
            0, left empty
          </Key>
        </Legend>
        <DemoNote>
          Tap the segment to add a point, or tap a dot to pick it; the arrow keys move between dots. Only the first {GUESTS} moving points are drawn; the rest crowd
          towards 0 and move the same way. Taking away one point, or any finite or countable set of points, does not change the size of an interval.
        </DemoNote>
      </DemoControls>
    </>
  );
}
