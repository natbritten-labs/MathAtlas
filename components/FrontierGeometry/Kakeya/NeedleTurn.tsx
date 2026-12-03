'use client';

import React, { useEffect, useState } from 'react';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { DELTOID_AREA, TRIANGLE_AREA, deltoidNeedle, deltoidPoint } from '@/lib/frontier-geometry/kakeya';
import { INK, useCanvas2D } from '../shared/useCanvas2D';
import { fillMathText } from '@/lib/math-text';

/**
 * Kakeya's 1917 question: what is the smallest region in which a unit needle
 * can be turned around? Two classic answers side by side. In the equilateral
 * triangle of height 1 (Pál: the best convex region, area 1/√3) the needle
 * pivots 60° at each corner and slides between them. In the three-cusped
 * deltoid (area π/8) it glides continuously, always tangent to the curve.
 */

const HEIGHT = 340;
const SIDE = 2 / Math.sqrt(3);
// Triangle with a vertex at the top, height 1.
const A: [number, number] = [0, 2 / 3];
const B: [number, number] = [-SIDE / 2, -1 / 3];
const C: [number, number] = [SIDE / 2, -1 / 3];

type Seg = [[number, number], [number, number]];

function lerp(p: [number, number], q: [number, number], s: number): [number, number] {
  return [p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])];
}
function dir(p: [number, number], q: [number, number]): [number, number] {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
}
function rotateAbout(pivot: [number, number], from: [number, number], angle: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [pivot[0] + c * from[0] - s * from[1], pivot[1] + s * from[0] + c * from[1]];
}

/**
 * Three-point turn: pivot at A from AB to AC, slide down AC to C, pivot at C
 * to CB, slide to B, pivot at B to BA. Six phases; the needle ends reversed.
 * The first point returned is always the same physical end of the needle.
 */
function triangleNeedle(s: number): Seg {
  const seg = triangleSegment(s);
  // During the middle pivot-and-slide the needle is held by its other end.
  return Math.floor(Math.min(5, Math.floor(s * 6)) / 2) === 1 ? [seg[1], seg[0]] : seg;
}

function triangleSegment(s: number): Seg {
  const phase = Math.min(5, Math.floor(s * 6));
  const f = s * 6 - phase;
  const corners: [number, number][] = [A, C, B];
  const nextCorner: [number, number][] = [C, B, A];
  const prevCorner: [number, number][] = [B, A, C];
  const k = Math.floor(phase / 2);
  const P = corners[k];
  if (phase % 2 === 0) {
    // pivot at P from direction P→prev to P→next, sweeping the 60° interior angle
    const d0 = dir(P, prevCorner[k]);
    const d1 = dir(P, nextCorner[k]);
    const total = Math.atan2(d0[0] * d1[1] - d0[1] * d1[0], d0[0] * d1[0] + d0[1] * d1[1]);
    const end = rotateAbout(P, d0, total * f);
    return [P, end];
  }
  // slide along P→next until the far end reaches the next corner
  const Q = nextCorner[k];
  const d = dir(P, Q);
  const travel = SIDE - 1;
  const start = lerp(P, Q, (travel * f) / SIDE);
  return [start, [start[0] + d[0], start[1] + d[1]]];
}

export function NeedleTurn() {
  const [s, setS] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = 0;
    const tick = (time: number) => {
      const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
      last = time;
      setS((x) => (x + dt * 0.09) % 1);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const half = width / 2;
      const S = Math.min(half * 0.62, height * 0.62);
      const panel = (cx: number, cy: number, shape: [number, number][], needle: Seg, label: string, area: number) => {
        const X = (x: number) => cx + x * S;
        const Y = (y: number) => cy - y * S;
        ctx.beginPath();
        shape.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
        ctx.closePath();
        ctx.fillStyle = INK.coolSoft;
        ctx.fill();
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(X(needle[0][0]), Y(needle[0][1]));
        ctx.lineTo(X(needle[1][0]), Y(needle[1][1]));
        ctx.stroke();
        ctx.fillStyle = '#fff7ed';
        ctx.beginPath();
        ctx.arc(X(needle[0][0]), Y(needle[0][1]), 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.lineCap = 'butt';
        ctx.fillStyle = INK.text;
        ctx.font = '12px ui-sans-serif, system-ui';
        ctx.textAlign = 'center';
        fillMathText(ctx, `${label} — area ${area.toFixed(4)}`, cx, height - 16);
        ctx.textAlign = 'left';
      };
      panel(half * 0.5, height * 0.48, [A, B, C], triangleNeedle(s), 'Triangle', TRIANGLE_AREA);
      const deltoid: [number, number][] = [];
      for (let i = 0; i < 240; i++) deltoid.push(deltoidPoint((i / 240) * 2 * Math.PI));
      panel(half * 1.5, height * 0.46, deltoid, deltoidNeedle(s * Math.PI), 'Deltoid', DELTOID_AREA);
    },
    [s]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="A unit needle turning around inside a triangle and inside a deltoid" />
      <DemoControls>
        <LabeledSlider
          label="Half-turn progress"
          value={s}
          min={0}
          max={0.999}
          step={0.001}
          onValueChange={(v) => {
            setPlaying(false);
            setS(v);
          }}
          displayValue={`${Math.round(s * 180)}°`}
        />
        <ToggleButton pressed={playing} onPressedChange={setPlaying}>
          {playing ? 'Pause' : 'Play'}
        </ToggleButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={(Math.PI / 4).toFixed(4)} label="disc of diameter 1" />
          <DemoStat value={TRIANGLE_AREA.toFixed(4)} label="triangle, height 1" />
          <DemoStat value={DELTOID_AREA.toFixed(4)} label="deltoid, π/8" />
        </div>
        <DemoNote>
          The white dot marks one end of the needle: after a half-turn it is at the other end. Kakeya
          suspected the deltoid was optimal. Besicovitch showed in 1928 that the answer is: no
          minimum at all.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
