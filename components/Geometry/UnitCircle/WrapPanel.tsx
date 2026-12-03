'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, DEG, add, polar, toDegrees, vec } from '@/lib/geometry/core';
import { arcLength, formatDegrees, formatPiMultiple, leftoverAfterSixRadii, measuredArcLength } from '@/lib/geometry/trig';
import { type Board, useBoard } from '../shared/board';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * Pick up the radius and wrap it round the circle, again and again: one
 * radius of arc is one radian, π radii reach halfway, and 2π (a little over
 * six) go all the way round. An angle handle measures arc against radius.
 */

const VIEW = { xMin: -4, xMax: 4, yMin: -3.9, yMax: 3.9 };
/** Of each radius's turn, the share spent lifting it to stand on the circle; the rest is wrapping. */
const LIFT = 0.35;
const WRAP = 1 - LIFT;
/** Whole radii fit six times; the seventh only covers the leftover 2π − 6. */
const LEFTOVER = 2 * Math.PI - 6;
const END = 6 + LIFT + WRAP * LEFTOVER;
/** Seconds per radius when playing. */
const SECONDS_PER_RADIUS = 1.8;
const ROD_COLOURS = [INK.result, INK.other];

const ease = (t: number) => t * t * (3 - 2 * t);

/** The stages Back and Next stop at: before anything, after each whole radius, and the end. */
const STOPS = [0, 1, 2, 3, 4, 5, 6, END];

/** How many radii of arc have been laid on the circle at progress p. */
function wrappedRadii(p: number): number {
  const k = Math.min(6, Math.floor(p));
  const f = p - k;
  const u = f < LIFT ? 0 : Math.min(k === 6 ? LEFTOVER : 1, (f - LIFT) / WRAP);
  return k + u;
}

/** Points of the rod being moved: a radius lifting to stand on the circle, then wrapping round it. */
function movingRod(r: number, p: number): Vec[] {
  const k = Math.min(6, Math.floor(p));
  const f = p - k;
  const base = polar(r, k);
  if (f < LIFT) {
    // Swing about the point on the circle, from lying along the radius to standing along the tangent.
    const phi = k + Math.PI - (Math.PI / 2) * ease(f / LIFT);
    return [base, add(base, polar(r, phi))];
  }
  const u = Math.min(k === 6 ? LEFTOVER : 1, (f - LIFT) / WRAP);
  const n = Math.max(2, Math.ceil(u * 40));
  const pts: Vec[] = [];
  for (let i = 0; i <= n; i++) pts.push(polar(r, k + (u * i) / n));
  const end = polar(r, k + u);
  pts.push(add(end, polar(r * (1 - u), k + u + Math.PI / 2)));
  return pts;
}

function arcPath(r: number, a0: number, a1: number): Vec[] {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * 30));
  return Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + ((a1 - a0) * i) / n));
}

function stageText(p: number): string {
  const w = wrappedRadii(p);
  if (p <= 0) return 'The radius, lying from the centre to the edge. Press Play or Next to pick it up and wrap it round the circle.';
  if (p >= END - 1e-9)
    return 'Six radii, and a gap of 2π − 6 ≈ 0.283 of a radius is left. All the way round is 2π ≈ 6.283 radii: the circumference is 2π times the radius, which is the definition of π.';
  if (w >= 6) return 'Six radii fit. The seventh covers the gap and sticks out: a full turn is a little over six radians.';
  if (w >= Math.PI) return 'Halfway round, at the far side, is π ≈ 3.14 radii: just past the third. So 180° = π radians.';
  if (w >= 3) return 'Three radii reach almost halfway round. Halfway is π ≈ 3.14 radii.';
  if (w >= 1) return 'One radius of arc: the angle it makes at the centre is one radian, about 57.3°, whatever the size of the circle.';
  return 'The radius is picked up and bent round the edge, without stretching.';
}

export function WrapPanel() {
  const [radius, setRadius] = useState(1.8);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [degrees, setDegrees] = useState(120);
  const radiusRef = useRef(radius);
  radiusRef.current = radius;

  const { ref, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { A: polar(1.8, 120 * DEG) },
    constrain: (_id, p) => {
      if (Math.hypot(p.x, p.y) < 1e-6) return polar(radiusRef.current, degrees * DEG);
      let d = toDegrees(Math.atan2(p.y, p.x));
      if (d < 0) d += 360;
      setDegrees(d);
      return polar(radiusRef.current, d * DEG);
    },
    deps: [radius, progress, degrees],
    draw: (b) => drawWrap(b, radius, progress, degrees),
  });

  useEffect(() => {
    setPoints({ A: polar(radius, degrees * DEG) });
  }, [radius, degrees, setPoints]);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  useAnimationLoop((dt) => {
    const next = Math.min(END, progressRef.current + dt / SECONDS_PER_RADIUS);
    progressRef.current = next;
    setProgress(next);
    if (next >= END) setRunning(false);
  }, running);

  const next = () => {
    setRunning(false);
    setProgress((p) => STOPS.find((s) => s > p + 1e-9) ?? END);
  };
  const back = () => {
    setRunning(false);
    setProgress((p) => [...STOPS].reverse().find((s) => s < p - 1e-9) ?? 0);
  };
  const play = () => {
    if (running) setRunning(false);
    else {
      if (progress >= END - 1e-9) setProgress(0);
      setRunning(true);
    }
  };

  const radians = degrees * DEG;
  const s = arcLength(radius, radians);
  const measured = measuredArcLength(radius, radians);
  const pi = formatPiMultiple(radians);
  const wrapped = wrappedRadii(progress);
  const done = progress >= END - 1e-9;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[360px] w-full touch-none sm:h-[400px]"
          aria-label={`A circle of radius ${fixed(radius, 1)} units with ${fixed(wrapped, 2)} radii wrapped round its edge, and an angle of ${formatDegrees(degrees, 0)} marked. Drag the blue point to change the angle, or focus the picture and use the arrow keys.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={back} disabled={progress <= 0}>
            Back
          </ActionButton>
          <ActionButton onClick={next} disabled={done}>
            Next radius
          </ActionButton>
          <ActionButton onClick={play} primary={!running}>
            {running ? 'Pause' : done ? 'Play again' : 'Play'}
          </ActionButton>
        </div>
        <DemoCallout>{stageText(progress)}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label="radii wrapped round the edge" value={fixed(wrapped, 3)} tone="emerald" />
          <DemoStat label="angle they make at the centre" value={formatDegrees(toDegrees(wrapped), 1)} tone="violet" />
          <DemoStat
            label="gap left after six radii, in radii"
            value={wrapped >= 6 ? fixed(leftoverAfterSixRadii(radius) / radius, 3) : '—'}
            tone="amber"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Radius"
            value={radius}
            displayValue={`${fixed(radius, 1)} units`}
            min={0.5}
            max={3}
            step={0.1}
            onValueChange={setRadius}
          />
          <LabeledSlider
            label="Angle θ"
            value={degrees}
            displayValue={formatDegrees(degrees, 0)}
            min={0}
            max={360}
            step={1}
            tone="violet"
            onValueChange={(d) => setDegrees(clamp(d, 0, 360))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label="θ in degrees" value={formatDegrees(degrees, 1)} tone="violet" />
          <DemoStat label={pi ? `θ in radians = ${pi}` : 'θ in radians'} value={fixed(radians, 3)} tone="violet" />
          <DemoStat label="fraction of a turn" value={fixed(degrees / 360, 3)} />
          <DemoStat label="arc s = rθ (formula)" value={`${fixed(s, 3)} units`} tone="teal" />
          <DemoStat label="arc measured along the circle" value={`${fixed(measured, 3)} units`} />
          <DemoStat label="measured arc ÷ radius" value={fixed(measured / radius, 3)} tone="violet" />
        </div>
        <Legend>
          <Key colour={INK.result}>radii laid round the edge (alternate colours)</Key>
          <Key colour={INK.area}>the gap after six</Key>
          <Key colour={INK.angle}>the angle θ and its arc s</Key>
          <Key colour={INK.exact} dashed>
            π radii, halfway round
          </Key>
        </Legend>
        <DemoNote>
          Change the radius and nothing about the angles changes: the radii still fit six times with the same gap, and arc
          ÷ radius stays the same. That ratio is the angle in radians. The measured arc is the total length of thousands of
          tiny chords along the drawn circle.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function drawWrap(b: Board, r: number, progress: number, degrees: number) {
  const O = vec(0, 0);
  const theta = degrees * DEG;
  const k = Math.min(6, Math.floor(progress));
  const wrapped = wrappedRadii(progress);

  // The angle θ: a soft wedge, and its arc just outside the circle.
  const out = r + 12 / b.scale;
  if (theta > 1e-6) {
    b.polygon([O, ...arcPath(r, 0, theta)], { fill: INK.angleSoft, colour: 'none' });
    b.path(arcPath(out, 0, theta), { colour: INK.angle, width: 2.5 });
    const m = polar(out + 16 / b.scale, theta / 2);
    b.text(m, 's', { colour: INK.angle, align: 'center', dy: 4 });
  }

  b.circle(O, r, { colour: INK.measured, width: 1.5 });

  // Spokes to the end of each whole radius laid so far, and the first radian marked at the centre.
  for (let j = 1; j <= Math.min(6, Math.floor(wrapped + 1e-9)); j++) {
    b.segment(O, polar(r, j), { colour: INK.construct, width: 1, dash: [3, 4] });
    b.text(polar(r, j - 0.5), String(j), { colour: ROD_COLOURS[(j - 1) % 2], align: 'center', dx: Math.cos(j - 0.5) * 16, dy: -Math.sin(j - 0.5) * 16 + 4 });
  }
  if (wrapped >= 1) {
    b.segment(O, polar(r, 0), { colour: INK.construct, width: 1, dash: [3, 4] });
    b.arc(O, Math.min(0.45, r * 0.35), 0, 1, { colour: INK.angle, width: 1.5 });
    b.text(polar(Math.min(0.45, r * 0.35), 0.5), '1 rad', { colour: INK.angle, dx: 6, dy: 2 });
  }

  // Halfway round: π radii.
  if (wrapped >= 3) {
    b.segment(polar(r - 0.25, Math.PI), polar(r + 0.25, Math.PI), { colour: INK.exact, width: 2, dash: [4, 3] });
    b.text(polar(r + 0.3, Math.PI), 'π ≈ 3.14', { colour: INK.exact, align: 'right', dx: -2, dy: 4 });
  }

  // Radii already laid round the edge.
  for (let j = 0; j < Math.min(k, 6); j++) b.path(arcPath(r, j, j + 1), { colour: ROD_COLOURS[j % 2], width: 5 });
  // The radius on the move, and, before anything moves, the radius itself.
  const rod = movingRod(r, progress);
  b.path(rod, { colour: ROD_COLOURS[k % 2], width: 5 });
  if (progress <= 0) b.text(polar(r / 2, 0), 'r', { colour: ROD_COLOURS[0], align: 'center', dy: -8 });
  if (progress >= END - 1e-9) {
    b.path(arcPath(r, 6, 2 * Math.PI), { colour: INK.area, width: 7 });
    b.text(polar(r, 6 + LEFTOVER / 2), '0.283 r', { colour: INK.area, dx: 10, dy: -4 });
  }

  b.point(O, INK.text, 3);
  b.handle(polar(r, theta), 'θ');
}
