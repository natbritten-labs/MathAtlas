'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type LeverWeight, balancePoint, leverAngularAcceleration, leverTorques, netLeverTorque } from '@/lib/mechanics/rotation';
import { INK, SERIES, label, pointerPos, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, arcArrow, clamp, useSimulation } from './shared';

/**
 * A light beam on a pivot, loaded with weights. Each weight's torque about
 * the pivot is its weight times its distance (`leverTorques`); the beam
 * balances when they add to zero. The tipping is animated from the same net
 * torque with heavy damping and stops at ±12°; the beam hangs from a point
 * just above its own line, so that it settles level when the torques cancel.
 */

const HALF = 1; // the beam runs from −1 m to +1 m
const LIMIT = 12 * DEG;
const SNAP = 0.05;
const RESTORE = 0.6; // N·m per radian, from the pivot sitting just above the beam
const snap = (x: number) => Math.round(x / SNAP) * SNAP;

const START: LeverWeight[] = [
  { x: -0.8, mass: 1 },
  { x: 0.2, mass: 4 },
];

type Grab = { kind: 'weight'; index: number } | { kind: 'pivot' } | null;

export function Lever() {
  const [weights, setWeights] = useState<LeverWeight[]>(START);
  const [pivot, setPivot] = useState(0);
  const [selected, setSelected] = useState(0);
  const tilt = useRef({ angle: 0, rate: 0 });
  const grab = useRef<Grab>(null);
  const geometry = useRef({ cx: 0, cy: 0, ppm: 1 });

  const torques = leverTorques(weights, pivot);
  const net = netLeverTorque(weights, pivot);
  const anticlockwise = torques.filter((t) => t > 0).reduce((sum, t) => sum + t, 0);
  const clockwise = -torques.filter((t) => t < 0).reduce((sum, t) => sum + t, 0);
  const balanced = Math.abs(net) < 1e-6;

  const { tick } = useSimulation((h) => {
    const t = tilt.current;
    // Semi-implicit Euler with strong damping: this only animates the tipping, and no readout depends on it.
    const inertia = 0.2 + weights.reduce((sum, w) => sum + w.mass * (w.x - pivot) ** 2, 0);
    const alpha = leverAngularAcceleration(weights, pivot, t.angle) - (RESTORE * Math.sin(t.angle) + 4 * inertia * t.rate) / inertia;
    t.rate += alpha * h;
    t.angle += t.rate * h;
    if (Math.abs(t.angle) > LIMIT) {
      t.angle = Math.sign(t.angle) * LIMIT;
      t.rate = 0;
    }
  }, true);

  const place = (x: number, up = 0): [number, number] => {
    const { cx, cy, ppm } = geometry.current;
    const a = tilt.current.angle;
    const s = (x - pivot) * ppm;
    return [cx + pivot * ppm + s * Math.cos(a) + up * Math.sin(a), cy - s * Math.sin(a) + up * Math.cos(a)];
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const ppm = Math.min(250, (width - 60) / (2 * HALF));
      geometry.current = { cx: width / 2, cy: height * 0.56, ppm };
      const [px, py] = place(pivot);
      // The pivot and the ground.
      ctx.save();
      ctx.fillStyle = INK.panel;
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py + 4);
      ctx.lineTo(px - 20, py + 58);
      ctx.lineTo(px + 20, py + 58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(20, py + 58);
      ctx.lineTo(width - 20, py + 58);
      ctx.stroke();
      // The beam, with a mark every 10 cm.
      const [x0, y0] = place(-HALF);
      const [x1, y1] = place(HALF);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 1;
      for (let i = -10; i <= 10; i++) {
        const [mx, my] = place(i / 10, -3);
        const [nx, ny] = place(i / 10, 3);
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
      ctx.restore();
      label(ctx, 'drag the pivot', px, py + 70, INK.accent, 'center');

      weights.forEach((w, i) => {
        const side = 16 + 9 * Math.sqrt(w.mass);
        const [wx, wy] = place(w.x, -side / 2 - 4);
        const colour = SERIES[(i + 1) % SERIES.length];
        ctx.save();
        ctx.fillStyle = i === selected ? colour : INK.panel;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.translate(wx, wy);
        ctx.rotate(-tilt.current.angle);
        ctx.fillRect(-side / 2, -side / 2, side, side);
        ctx.strokeRect(-side / 2, -side / 2, side, side);
        ctx.restore();
        label(ctx, `${fixed(w.mass, 1)} kg`, wx, wy, INK.text, 'center');
        // Its torque about the pivot: an arc from the weight, in the sense it would turn the beam.
        const distance = Math.abs(w.x - pivot) * ppm;
        if (distance > 12 && Math.abs(torques[i]) > 1e-9) {
          const start = w.x > pivot ? tilt.current.angle : Math.PI + tilt.current.angle;
          const sweep = Math.sign(torques[i]) * clamp(Math.abs(torques[i]) / 28, 0.12, 0.9);
          arcArrow(ctx, px, py, distance, start + Math.sign(torques[i]) * 0.06, sweep, INK.force, 2);
        }
        label(ctx, `${fixed(torques[i], 2)} N·m`, wx, wy - side / 2 - 12, INK.force, 'center');
      });
      // The total.
      if (!balanced) arcArrow(ctx, px, py, 30, Math.PI / 2 - Math.sign(net) * 0.9, Math.sign(net) * 1.8, INK.force, 4);
      label(ctx, balanced ? 'balanced: the torques add to zero' : net > 0 ? 'tips anticlockwise: left side down' : 'tips clockwise: right side down', 10, 14, balanced ? INK.conserved : INK.force);
    },
    [tick, weights, pivot, selected],
  );

  const toBeam = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x] = pointerPos(e);
    const { cx, ppm } = geometry.current;
    return (x - cx) / ppm;
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    let best = 34;
    let index = -1;
    weights.forEach((w, i) => {
      const side = 16 + 9 * Math.sqrt(w.mass);
      const [wx, wy] = place(w.x, -side / 2 - 4);
      const d = Math.hypot(x - wx, y - wy);
      if (d < best) {
        best = d;
        index = i;
      }
    });
    const [px, py] = place(pivot);
    if (index >= 0) {
      grab.current = { kind: 'weight', index };
      setSelected(index);
    } else if (Math.abs(x - px) < 30 && y > py - 4 && y < py + 84) {
      grab.current = { kind: 'pivot' };
    } else {
      grab.current = null;
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = grab.current;
    if (!g) return;
    const x = toBeam(e);
    if (g.kind === 'pivot') setPivot(clamp(snap(x), -0.8, 0.8));
    else setWeights((ws) => ws.map((w, i) => (i === g.index ? { ...w, x: clamp(snap(x), -HALF, HALF) } : w)));
  };

  const current = weights[selected];
  const leftmost = torques.findIndex((t) => t > 0);
  const rightmost = torques.findIndex((t) => t < 0);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[300px] w-full cursor-grab touch-none"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (grab.current = null)}
          onPointerCancel={() => (grab.current = null)}
          role="img"
          aria-label={`A beam on a pivot at ${fixed(pivot, 2)} metres carrying ${weights.length} weights. Total anticlockwise torque ${fixed(anticlockwise, 2)} newton metres, total clockwise torque ${fixed(clockwise, 2)} newton metres. ${balanced ? 'The beam balances' : 'The beam tips'}`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            onClick={() => {
              setWeights((ws) => [...ws, { x: snap(-0.5 + 0.25 * ws.length), mass: 1 }]);
              setSelected(weights.length);
            }}
            disabled={weights.length >= 5}
          >
            Add a weight
          </ActionButton>
          <ActionButton
            onClick={() => {
              setWeights((ws) => ws.filter((_, i) => i !== selected));
              setSelected(0);
            }}
            disabled={weights.length <= 1}
          >
            Remove the selected weight
          </ActionButton>
          <ActionButton onClick={() => setPivot(clamp(balancePoint(weights), -0.8, 0.8))}>Move the pivot to the balance point</ActionButton>
          <ActionButton
            onClick={() => {
              setWeights(START);
              setPivot(0);
              setSelected(0);
            }}
          >
            Reset
          </ActionButton>
        </div>
        {current && (
          <div className="grid gap-4 sm:grid-cols-3">
            <LabeledSlider
              label="Mass of the selected weight"
              value={current.mass}
              displayValue={`${fixed(current.mass, 1)} kg`}
              min={0.5}
              max={8}
              step={0.5}
              onValueChange={(v) => setWeights((ws) => ws.map((w, i) => (i === selected ? { ...w, mass: v } : w)))}
            />
            <LabeledSlider
              label="Position of the selected weight"
              value={current.x}
              displayValue={`${fixed(current.x, 2)} m`}
              min={-HALF}
              max={HALF}
              step={SNAP}
              onValueChange={(v) => setWeights((ws) => ws.map((w, i) => (i === selected ? { ...w, x: snap(v) } : w)))}
            />
            <LabeledSlider label="Position of the pivot" value={pivot} displayValue={`${fixed(pivot, 2)} m`} min={-0.8} max={0.8} step={SNAP} onValueChange={(v) => setPivot(snap(v))} />
          </div>
        )}
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">Weight</th>
                <th className="py-1 pr-3 font-normal">Force, mg</th>
                <th className="py-1 pr-3 font-normal">Distance from the pivot</th>
                <th className="py-1 pr-3 font-normal">Force × distance</th>
                <th className="py-1 font-normal">Turns the beam</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {weights.map((w, i) => (
                <tr key={i} className={i === selected ? 'text-foreground' : 'text-muted-foreground'}>
                  <td className="py-1 pr-3">{fixed(w.mass, 1)} kg</td>
                  <td className="py-1 pr-3">{fixed(w.mass * G_EARTH, 2)} N</td>
                  <td className="py-1 pr-3">
                    {fixed(Math.abs(w.x - pivot), 2)} m {w.x < pivot - 1e-9 ? 'left' : w.x > pivot + 1e-9 ? 'right' : ''}
                  </td>
                  <td className="py-1 pr-3">{fixed(Math.abs(torques[i]), 3)} N·m</td>
                  <td className="py-1">{torques[i] > 1e-9 ? 'anticlockwise' : torques[i] < -1e-9 ? 'clockwise' : 'not at all'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fixed(anticlockwise, 3)} N·m`} label="total anticlockwise torque" tone="rose" />
          <DemoStat value={`${fixed(clockwise, 3)} N·m`} label="total clockwise torque" tone="rose" />
          <DemoStat value={`${fixed(net, 3)} N·m`} label="net torque (anticlockwise positive)" tone={balanced ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={balanced ? 'emerald' : undefined}>
          {balanced && weights.length === 2 && leftmost >= 0 && rightmost >= 0 ? (
            <>
              Balanced, though one weight is {fixed(Math.max(weights[0].mass, weights[1].mass) / Math.min(weights[0].mass, weights[1].mass), 1)}{' '}
              times the other. What matches is force × distance: {fixed(weights[leftmost].mass * G_EARTH, 2)} N ×{' '}
              {fixed(Math.abs(weights[leftmost].x - pivot), 2)} m = {fixed(anticlockwise, 3)} N·m on one side and{' '}
              {fixed(weights[rightmost].mass * G_EARTH, 2)} N × {fixed(Math.abs(weights[rightmost].x - pivot), 2)} m ={' '}
              {fixed(clockwise, 3)} N·m on the other.
            </>
          ) : balanced ? (
            <>The torques cancel exactly, so nothing turns the beam. The pivot is under the centre of mass of the weights.</>
          ) : (
            <>
              The beam turns the way the larger total says. To balance it, move a weight, change a mass, or slide the pivot
              until the two totals match: a small weight far out can balance a large one close in.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.force}>torque of each weight about the pivot; the thick arc is the total</Key>
          <Key colour={INK.accent}>pivot</Key>
        </Legend>
        <DemoNote>
          Torque is in newton metres (N·m): force times the distance from the pivot, measured at right angles to the force.
          Idealised: the beam itself has no weight, and the weights are points. Positions snap to 5 cm so that an exact balance
          can be found.
        </DemoNote>
      </DemoControls>
    </>
  );
}
