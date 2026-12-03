'use client';

import React, { useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { liftByPulleys, liftByRamp, liftStraight, type Lift } from '@/lib/mechanics/energy';
import { INK, arrow, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, dashedLine } from './shared';

/**
 * Three ways to raise the same load through the same height: straight up, up
 * a ramp, and with pulleys. Each trades force for distance; the table shows
 * the product is the same (`liftStraight`, `liftByRamp`, `liftByPulleys`).
 */

type Machine = 'straight' | 'ramp' | 'pulleys';

const MACHINES: { value: Machine; label: string }[] = [
  { value: 'straight', label: 'Straight up' },
  { value: 'ramp', label: 'Up a ramp' },
  { value: 'pulleys', label: 'With pulleys' },
];
const STRANDS = [
  { value: 1, label: '1 strand' },
  { value: 2, label: '2 strands' },
  { value: 4, label: '4 strands' },
];
const LIFT_SECONDS = 3;

function crate(ctx: CanvasRenderingContext2D, cx: number, base: number, size: number, angle = 0) {
  ctx.save();
  ctx.translate(cx, base);
  ctx.rotate(-angle);
  ctx.fillStyle = INK.bodySoft;
  ctx.strokeStyle = INK.body;
  ctx.lineWidth = 2;
  ctx.fillRect(-size / 2, -size, size, size);
  ctx.strokeRect(-size / 2, -size, size, size);
  ctx.restore();
}

export function MachinesPanel() {
  const [machine, setMachine] = useState<Machine>('ramp');
  const [mass, setMass] = useState(50);
  const [height, setHeight] = useState(2);
  const [angle, setAngle] = useState(20);
  const [strands, setStrands] = useState(2);
  const [friction, setFriction] = useState(0);
  const [progress, setProgress] = useState(0);
  const [lifting, setLifting] = useState(true);

  useAnimationLoop((dt) => {
    const next = Math.min(1, progress + dt / LIFT_SECONDS);
    setProgress(next);
    if (next >= 1) setLifting(false);
  }, lifting);

  const again = () => {
    setProgress(0);
    setLifting(true);
  };

  const theta = (angle * Math.PI) / 180;
  const straight = liftStraight(mass, height);
  const ramp = liftByRamp(mass, height, theta, friction);
  const pulleys = liftByPulleys(mass, height, strands);
  const chosen: Lift = machine === 'straight' ? straight : machine === 'ramp' ? ramp : pulleys;

  const sceneRef = useCanvas(
    (ctx, width, heightPx) => {
      const ground = heightPx - 26;
      const size = 26;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, ground);
      ctx.lineTo(width - 8, ground);
      ctx.stroke();
      const perNewton = 70 / straight.force; // the load's weight is always 70 px of arrow

      if (machine === 'ramp') {
        const run = height / Math.tan(theta);
        const scale = Math.min((width - 70) / run, (heightPx - 90) / height);
        const x0 = 30;
        const x1 = x0 + run * scale;
        const top = ground - height * scale;
        ctx.beginPath();
        ctx.moveTo(x0, ground);
        ctx.lineTo(x1, top);
        ctx.lineTo(x1, ground);
        ctx.closePath();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.fill();
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 2;
        ctx.stroke();
        // The distance pushed so far, along the slope.
        const along = progress * ramp.distance * scale;
        const cx = x0 + along * Math.cos(theta);
        const cy = ground - along * Math.sin(theta);
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x0, ground);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        crate(ctx, cx, cy, size, theta);
        const f = ramp.force * perNewton;
        arrow(ctx, cx, cy - size * 0.6, f * Math.cos(theta), -f * Math.sin(theta), INK.force, 3);
        dashedLine(ctx, x1 + 12, ground, x1 + 12, top, INK.potential, 1.5, [4, 3]);
        label(ctx, `${fixed(height, 1)} m`, x1 + 16, (ground + top) / 2, INK.potential);
        label(ctx, `${angle}°`, x0 + 34, ground - 8, INK.dim);
        return;
      }

      const pulled = progress * chosen.distance;
      const scale = Math.min(34, (heightPx - 96) / Math.max(chosen.distance, height + 0.5));
      const beam = 16;
      const cx = width * 0.4;
      const base = ground - progress * height * scale;
      // How far the load has to rise.
      dashedLine(ctx, cx - 48, ground, cx - 48, ground - height * scale, INK.potential, 1.5, [4, 3]);
      label(ctx, `${fixed(height, 1)} m`, cx - 54, ground - (height * scale) / 2, INK.potential, 'right');
      crate(ctx, cx, base, size);

      if (machine === 'straight') {
        const f = straight.force * perNewton;
        arrow(ctx, cx, base - size - 4, 0, -f, INK.force, 3);
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx + 30, ground);
        ctx.lineTo(cx + 30, base);
        ctx.stroke();
        return;
      }

      // Pulleys: a beam, `strands` lengths of rope holding the load, and the free end pulled down.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.fillRect(cx - 70, beam - 8, Math.min(width - cx + 40, 200), 8);
      const loadTop = base - size;
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      const spread = strands === 1 ? 0 : 20;
      for (let i = 0; i < strands; i++) {
        const sx = cx + (strands === 1 ? 0 : -spread / 2 + (spread * i) / (strands - 1));
        ctx.beginPath();
        ctx.moveTo(sx, beam + 10);
        ctx.lineTo(sx, loadTop - (strands > 1 ? 8 : 0));
        ctx.stroke();
      }
      disc(ctx, cx, beam + 10, 9, INK.muted);
      if (strands > 1) disc(ctx, cx, loadTop - 8, 8, INK.muted);
      // The free end runs over a second fixed pulley and down to the hand.
      const hx = Math.min(width - 60, cx + 90);
      const handStart = beam + 34;
      const hand = handStart + pulled * scale;
      disc(ctx, hx, beam + 10, 9, INK.muted);
      ctx.beginPath();
      ctx.moveTo(cx + 9, beam + 4);
      ctx.lineTo(hx - 9, beam + 4);
      ctx.moveTo(hx + 9, beam + 10);
      ctx.lineTo(hx + 9, hand);
      ctx.stroke();
      ctx.strokeStyle = INK.exact;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx + 18, handStart);
      ctx.lineTo(hx + 18, hand);
      ctx.stroke();
      disc(ctx, hx + 9, hand, 5, INK.force);
      arrow(ctx, hx + 9, hand, 0, pulleys.force * perNewton, INK.force, 3);
    },
    [machine, mass, height, angle, strands, friction, progress],
  );

  const rows: { id: Machine; name: string; lift: Lift }[] = [
    { id: 'straight', name: 'Straight up', lift: straight },
    { id: 'ramp', name: `Ramp at ${angle}°`, lift: ramp },
    { id: 'pulleys', name: `Pulleys, ${strands} strand${strands === 1 ? '' : 's'}`, lift: pulleys },
  ];

  return (
    <>
      <canvas
        ref={sceneRef}
        className="h-[280px] w-full"
        role="img"
        aria-label={`A ${mass} kilogram load being raised ${fixed(height, 1)} metres ${machine === 'straight' ? 'straight up' : machine === 'ramp' ? `up a ramp at ${angle} degrees` : `by pulleys with ${strands} supporting strands`}: a force of ${fixed(chosen.force, 0)} newtons over ${fixed(chosen.distance, 2)} metres`}
      />

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={MACHINES}
            value={machine}
            onValueChange={(next) => {
              setMachine(next);
              again();
            }}
            aria-label="How to lift the load"
          />
          {machine === 'pulleys' && (
            <OptionGroup
              options={STRANDS}
              value={strands}
              onValueChange={(next) => {
                setStrands(next);
                again();
              }}
              aria-label="Number of supporting strands"
            />
          )}
          <ActionButton primary onClick={again}>
            Lift again
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LabeledSlider label="Load" value={mass} displayValue={`${mass} kg`} min={10} max={100} step={5} onValueChange={setMass} />
          <LabeledSlider
            label="Height to raise it"
            value={height}
            displayValue={`${fixed(height, 1)} m`}
            min={0.5}
            max={3}
            step={0.1}
            onValueChange={setHeight}
            tone="cyan"
          />
          <LabeledSlider
            label="Slope of the ramp"
            value={angle}
            displayValue={`${angle}°`}
            min={10}
            max={80}
            step={1}
            onValueChange={setAngle}
            disabled={machine !== 'ramp'}
          />
          <LabeledSlider
            label="Friction on the ramp, μ"
            value={friction}
            displayValue={friction === 0 ? 'none' : fixed(friction, 2)}
            min={0}
            max={0.5}
            step={0.05}
            onValueChange={setFriction}
            disabled={machine !== 'ramp'}
            tone="rose"
          />
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-sm">
            <caption className="sr-only">Force, distance and work for three ways of raising the same load</caption>
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">Method</th>
                <th className="py-1 pr-3 font-medium">Force needed</th>
                <th className="py-1 pr-3 font-medium">Distance moved</th>
                <th className="py-1 pr-3 font-medium">Work = force × distance</th>
                <th className="py-1 font-medium">Of which heat</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {rows.map((row) => (
                <tr key={row.id} className={row.id === machine ? 'bg-primary/10 text-foreground' : 'text-muted-foreground'}>
                  <td className="py-1 pr-3 font-sans">{row.name}</td>
                  <td className="py-1 pr-3">{fixed(row.lift.force, 1)} N</td>
                  <td className="py-1 pr-3">{fixed(row.lift.distance, 2)} m</td>
                  <td className="py-1 pr-3">{fixed(row.lift.work, 1)} J</td>
                  <td className="py-1">{fixed(row.lift.heat, 1)} J</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(chosen.force, 1)} N`} label="force you supply" tone="rose" />
          <DemoStat value={`${fixed(chosen.distance * progress, 2)} m`} label={`distance so far, of ${fixed(chosen.distance, 2)} m`} tone="teal" />
          <DemoStat value={`${fixed(chosen.work * progress, 1)} J`} label="your work so far" tone="orange" />
          <DemoStat value={`${fixed(chosen.useful * progress, 1)} J`} label="potential energy the load has gained, mgh" tone="cyan" />
        </div>

        <DemoCallout>
          {machine === 'straight' ? (
            <>
              No machine: you supply the whole weight, {fixed(straight.force, 0)} N, over the {fixed(height, 1)} m
              the load rises.
            </>
          ) : machine === 'ramp' ? (
            <>
              The ramp cuts the force to {fixed((100 * ramp.force) / straight.force, 0)}% of the weight and makes the
              path {fixed(ramp.distance / height, 2)} times as long.{' '}
              {friction === 0
                ? 'The two factors cancel exactly: the work is the same as lifting straight up.'
                : `Friction adds ${fixed(ramp.heat, 0)} J, which warms the ramp instead of raising the load: a real machine always costs a little more work than none, never less.`}
            </>
          ) : (
            <>
              {strands} strand{strands === 1 ? '' : 's'} of rope share the weight, so the pull is{' '}
              {fixed(pulleys.force, 0)} N; but each strand must shorten by the height, so you haul in{' '}
              {fixed(pulleys.distance, 1)} m of rope. {strands === 1 ? 'A single fixed pulley only changes the direction of the pull.' : 'Force down, distance up, work unchanged.'}
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.force}>the force you supply (to the same scale in each view)</Key>
          <Key colour={INK.exact}>the distance through which you supply it</Key>
          <Key colour={INK.potential} dashed>
            the height gained
          </Key>
        </Legend>
        <DemoNote>
          The load moves at constant speed, so the force shown is exactly what balances gravity (and friction on the
          ramp). The pulleys and rope are ideal: no mass, no friction, no stretch. Real ones lose a few per cent at
          every wheel, always in the direction of costing more work.
        </DemoNote>
      </DemoControls>
    </>
  );
}
