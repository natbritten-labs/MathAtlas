'use client';

import React, { useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  kineticEnergy,
  springEnergy,
  springForce,
  springLaunchSpeed,
  stepLauncher,
  type LauncherState,
} from '@/lib/mechanics/energy';
import {
  INK,
  arrow,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { Key, Legend, clamp, dashedLine, useStepBudget } from './shared';

/**
 * Compress a spring by dragging the ball against it and let go. The work of
 * compressing is the triangle under F = kx; on release it becomes the ball's
 * kinetic energy, and the launch speed is measured from the run (`stepLauncher`).
 */

const NATURAL = 0.5; // metres from the wall to the spring's free end
const X_MAX = 1.1; // right-hand edge of the view, metres
const C_MAX = 0.4; // largest compression, metres
const DT = 1e-4;
const MARGIN = { left: 46, right: 14, top: 16, bottom: 38 };

type Phase = 'held' | 'flying' | 'gone';

export function SpringPanel() {
  const [stiffness, setStiffness] = useState(200);
  const [mass, setMass] = useState(0.5);
  const [compression, setCompression] = useState(0.25);
  const [phase, setPhase] = useState<Phase>('held');
  const [slow, setSlow] = useState(true);
  const [measured, setMeasured] = useState<number | null>(null);
  const [frame, setFrame] = useState(0);
  const ball = useRef<LauncherState>({ x: -0.25, v: 0, t: 0 });
  const dragging = useRef(false);
  const budget = useStepBudget(DT);

  const hold = (c: number) => {
    ball.current = { x: -c, v: 0, t: 0 };
    setCompression(c);
    setPhase('held');
    setMeasured(null);
    setFrame((f) => f + 1);
  };

  useAnimationLoop((dt) => {
    const b = ball.current;
    const steps = budget(dt * (slow ? 0.1 : 1));
    for (let i = 0; i < steps; i++) {
      const before = b.x;
      stepLauncher(b, stiffness, mass, DT);
      if (before < 0 && b.x >= 0) setMeasured(b.v);
    }
    if (b.x > X_MAX - NATURAL + 0.1) setPhase('gone');
    setFrame((f) => f + 1);
  }, phase === 'flying');

  const b = ball.current;
  const squeezed = Math.max(0, -b.x);
  const stored = springEnergy(stiffness, squeezed);
  const kinetic = kineticEnergy(mass, b.v);
  const total = springEnergy(stiffness, compression);
  const predicted = springLaunchSpeed(stiffness, mass, compression);

  const scale = (width: number) => (width - 24) / X_MAX;

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const s = scale(width);
      const px = (x: number) => 12 + s * (x + NATURAL);
      const floor = height - 34;
      const r = Math.max(9, 0.045 * s);
      const cy = floor - r;
      // Wall and floor.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.fillRect(0, 12, 12, floor - 12);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, floor);
      ctx.lineTo(width, floor);
      ctx.stroke();
      // Ruler: compression measured from the spring's natural length.
      dashedLine(ctx, px(0), 16, px(0), floor, INK.muted, 1, [3, 4]);
      label(ctx, 'natural length', px(0), 12, INK.dim, 'center');
      const every = Math.abs(px(-0.1) - px(0)) < 44 ? 20 : 10; // fewer marks where they would collide
      for (let cm = every; cm <= 40; cm += every) {
        const x = px(-cm / 100);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, floor);
        ctx.lineTo(x, floor + 5);
        ctx.stroke();
        label(ctx, `${cm} cm`, x, floor + 16, INK.dim, 'center');
      }
      // The spring: a zigzag from the wall to its free end.
      const end = px(-squeezed) - r;
      const coils = 12;
      ctx.strokeStyle = INK.potential;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(12, cy);
      for (let i = 1; i < coils * 2; i++) {
        ctx.lineTo(12 + ((end - 12) * i) / (coils * 2), cy + (i % 2 ? -1 : 1) * Math.min(12, r));
      }
      ctx.lineTo(end, cy);
      ctx.stroke();
      // The ball, the spring's push on it and its velocity.
      const bx = px(b.x);
      if (bx < width + r) {
        const push = springForce(stiffness, squeezed);
        if (push > 0) arrow(ctx, bx, cy, Math.min(push * 0.45, width * 0.3), 0, INK.force, 3);
        if (b.v > 0) arrow(ctx, bx, cy - r - 8, Math.min(b.v * 0.03 * s, width * 0.3), 0, INK.velocity, 2.5);
        disc(ctx, bx, cy, r, INK.body);
        if (phase === 'held') label(ctx, 'drag the ball, then let go', bx + r + 8, cy - r - 12, INK.dim);
      } else {
        label(ctx, `gone, at ${fixed(b.v, 3)} m/s`, width - 10, cy - 14, INK.body, 'right');
      }
    },
    [frame, stiffness, mass, phase],
  );

  const graphRef = useCanvas(
    (ctx, width, height) => {
      const split = Math.max(170, width * 0.6);
      const fMax = springForce(500, C_MAX);
      const plot = makePlot(split, height, [0, C_MAX * 100], [0, fMax], MARGIN);
      drawAxes(ctx, plot, [0, 10, 20, 30, 40], [0, 50, 100, 150, 200], { xLabel: 'compression, cm', yLabel: 'force, N' });
      // The triangle of work stored now, and the outline of what was put in.
      const tri = (c: number) => {
        ctx.beginPath();
        ctx.moveTo(plot.x(0), plot.y(0));
        ctx.lineTo(plot.x(c * 100), plot.y(springForce(stiffness, c)));
        ctx.lineTo(plot.x(c * 100), plot.y(0));
        ctx.closePath();
      };
      tri(squeezed);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.fill();
      tri(compression);
      ctx.strokeStyle = INK.potential;
      ctx.lineWidth = 1;
      ctx.stroke();
      drawCurve(ctx, plot, [[0, 0], [C_MAX * 100, springForce(stiffness, C_MAX)]], INK.force, 2.5);
      label(ctx, 'F = kx', plot.x(C_MAX * 100) - 6, plot.y(springForce(stiffness, C_MAX)) - 10, INK.force, 'right');
      // Two bars that trade places.
      const left = split + 12;
      const top = 30;
      const bottom = height - 40;
      const slot = (width - left - 8) / 2;
      const yOf = (joules: number) => bottom - (joules / Math.max(total, 1e-9)) * (bottom - top);
      const bars = [
        { name: 'spring', value: stored, colour: INK.potential },
        { name: 'kinetic', value: kinetic, colour: INK.kinetic },
      ];
      bars.forEach((bar, i) => {
        const cx = left + slot * (i + 0.5);
        const w = Math.min(40, slot * 0.6);
        ctx.fillStyle = bar.colour;
        ctx.fillRect(cx - w / 2, yOf(bar.value), w, Math.max(1, bottom - yOf(bar.value)));
        label(ctx, bar.name, cx, bottom + 14, bar.colour, 'center');
        label(ctx, `${fixed(bar.value, 2)} J`, cx, bottom + 29, INK.text, 'center');
      });
      dashedLine(ctx, left, yOf(stored + kinetic), width - 8, yOf(stored + kinetic), INK.conserved, 1.5);
      label(ctx, `total ${fixed(stored + kinetic, 3)} J`, left + slot, 14, INK.conserved, 'center');
    },
    [frame, stiffness, mass, phase],
  );

  const dragTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [mx] = pointerPos(e);
    const x = (mx - 12) / scale(e.currentTarget.clientWidth) - NATURAL;
    hold(clamp(Math.round(-x * 200) / 200, 0, C_MAX));
  };

  return (
    <>
      <canvas
        ref={sceneRef}
        className="h-[150px] w-full cursor-grab touch-none"
        role="img"
        aria-label={`A spring fixed to a wall, compressed by ${fixed(squeezed * 100, 1)} centimetres, with a ${fixed(mass, 2)} kilogram ball resting against it`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          dragTo(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) dragTo(e);
        }}
        onPointerUp={() => {
          if (dragging.current && compression > 0) setPhase('flying');
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      />
      <canvas
        ref={graphRef}
        className="h-[230px] w-full border-t"
        role="img"
        aria-label={`Force against compression for the spring, a straight line, with the triangle under it shaded: ${fixed(stored, 2)} joules stored, ${fixed(kinetic, 2)} joules of kinetic energy`}
      />

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPhase('flying')} disabled={phase !== 'held' || compression === 0}>
            Let go
          </ActionButton>
          <ActionButton onClick={() => hold(compression)} disabled={phase === 'held'}>
            Compress again
          </ActionButton>
          <ToggleButton pressed={slow} onPressedChange={setSlow}>
            Slow motion ×⅒
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Compression x"
            value={compression * 100}
            displayValue={`${fixed(compression * 100, 1)} cm`}
            min={0}
            max={C_MAX * 100}
            step={0.5}
            onValueChange={(v) => hold(v / 100)}
            tone="cyan"
          />
          <LabeledSlider
            label="Stiffness of the spring k"
            value={stiffness}
            displayValue={`${stiffness} N/m`}
            min={50}
            max={500}
            step={10}
            onValueChange={(v) => {
              setStiffness(v);
              hold(compression);
            }}
            tone="rose"
          />
          <LabeledSlider
            label="Mass of the ball m"
            value={mass}
            displayValue={`${fixed(mass, 2)} kg`}
            min={0.1}
            max={2}
            step={0.05}
            onValueChange={(v) => {
              setMass(v);
              hold(compression);
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(springForce(stiffness, compression), 1)} N`} label="force to hold it there, kx" tone="rose" />
          <DemoStat value={`${fixed(total, 3)} J`} label="work stored: the triangle, ½kx²" tone="cyan" />
          <DemoStat value={`${fixed(predicted, 4)} m/s`} label="launch speed predicted, √(k/m)·x" tone="teal" />
          <DemoStat
            value={measured === null ? '—' : `${fixed(measured, 4)} m/s`}
            label="launch speed measured as the ball leaves the spring"
            tone="orange"
          />
        </div>

        <DemoCallout>
          {measured === null ? (
            <>
              Doubling the compression doubles the force (Hooke’s law) and doubles the distance too, so the stored
              work goes up four times: it is the area of a triangle, not a rectangle. Let go and that work has
              nowhere to go but into the ball.
            </>
          ) : (
            <>
              The ball left at {fixed(measured, 4)} m/s; setting ½mv² equal to ½kx² predicts {fixed(predicted, 4)}{' '}
              m/s. All {fixed(total, 3)} J that went in as work came out as kinetic energy, and the spring is back
              where it started.
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.potential}>the spring and the energy stored in it</Key>
          <Key colour={INK.force}>the spring’s push</Key>
          <Key colour={INK.kinetic}>kinetic energy</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.conserved} dashed>
            total
          </Key>
        </Legend>
        <DemoNote>
          The spring is ideal: it has no mass, obeys Hooke’s law exactly and loses nothing to friction, and the
          ball slides without rolling. The launch lasts a fraction of a second, so it plays at a tenth of real
          speed unless you switch slow motion off; it is computed in steps of 0.1 ms.
        </DemoNote>
      </DemoControls>
    </>
  );
}
