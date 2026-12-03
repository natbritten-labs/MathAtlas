'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Motion1D, advanceUniform, blocksInARow } from '@/lib/mechanics/newton';
import { INK, SERIES, arrow, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, STEP, SimButtons, box, clampLength, ground, useRedraw } from './shared';

/**
 * Three blocks touching on a frictionless surface, pushed from one end. The
 * contact forces come from `blocksInARow`: each is what the blocks beyond it
 * need for the common acceleration. Drag a block to change the order.
 */

type Side = 'left' | 'right';
const SIDES: { value: Side; label: string }[] = [
  { value: 'left', label: 'Push from the left →' },
  { value: 'right', label: '← Push from the right' },
];
const NAMES = ['A', 'B', 'C'];
const PPM = 40;
const widthOf = (mass: number) => 34 + 16 * Math.cbrt(mass);

export function BlocksInARow() {
  const [masses, setMasses] = useState([1, 2, 3]); // by name: A, B, C
  const [order, setOrder] = useState([0, 1, 2]); // which block sits in each place, left to right
  const [force, setForce] = useState(12);
  const [side, setSide] = useState<Side>('left');
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();

  const sim = useRef<Motion1D>({ x: 0, v: 0, t: 0 });
  const clock = useRef(0);
  const centres = useRef<number[]>([]);
  const grabbed = useRef<number | null>(null);
  const swappedAt = useRef(-1000); // pointer x at the last swap, so one drag does not swap back and forth

  const inPlace = order.map((i) => masses[i]);
  const row = blocksInARow(inPlace, force, side);

  const advance = (dt: number) => {
    clock.current += dt;
    while (clock.current >= STEP) {
      clock.current -= STEP;
      advanceUniform(sim.current, row.acceleration, STEP);
    }
    // Keep the speed on a human scale: start again from rest past 12 m/s.
    if (Math.abs(sim.current.v) > 12) sim.current = { x: 0, v: 0, t: 0 };
    redraw();
  };
  useAnimationLoop(advance, running);

  const restart = () => {
    sim.current = { x: 0, v: 0, t: 0 };
    redraw();
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const s = sim.current;
      const floor = height - 40;
      ground(ctx, 0, width, floor, s.x * PPM);
      const widths = inPlace.map(widthOf);
      const total = widths.reduce((a, b) => a + b, 0);
      const k = Math.min(4, (width / 2 - total / 2 - 16) / Math.max(force, 1)); // pixels per newton
      let x = width / 2 - total / 2;
      const h = 54;
      const top = floor - h;
      centres.current = [];
      const edges: number[] = [x];
      inPlace.forEach((mass, place) => {
        const w = widths[place];
        const colour = SERIES[order[place]];
        box(ctx, x, top, w, h, colour, `${colour}33`, `${NAMES[order[place]]}: ${fixed(mass, 1)} kg`);
        centres.current.push(x + w / 2);
        // Net force on this block (thick) and the common acceleration, above it.
        arrow(ctx, x + w / 2, top - 16, clampLength(row.net[place] * k, 90), 0, INK.force, 4.5);
        label(ctx, `${fixed(Math.abs(row.net[place]), 2)} N`, x + w / 2, top - 30, INK.force, 'center');
        arrow(ctx, x + w / 2, top - 46, clampLength(row.acceleration * 6, 60), 0, INK.acceleration, 2);
        x += w;
        edges.push(x);
      });
      // The push, on the end block.
      const sign = side === 'left' ? 1 : -1;
      const endX = side === 'left' ? edges[0] : edges[3];
      arrow(ctx, endX - sign * force * k, top + h / 2, sign * force * k, 0, INK.force, 3);
      label(ctx, `push ${fixed(force, 1)} N`, endX - sign * (force * k) / 2, top + h / 2 - 12, INK.force, 'center');
      // Each contact: a pair of equal and opposite forces, one on each block.
      row.contacts.forEach((contact, i) => {
        const cx = edges[i + 1];
        const y = top + h / 2 + (i === 0 ? -9 : 9);
        const len = Math.max(8, Math.min(contact * k, widths[i] - 6, widths[i + 1] - 6));
        // On the block to the right of the contact the force points right; on the one to the left, left.
        arrow(ctx, cx + 1, y, len, 0, INK.force, 2.5);
        arrow(ctx, cx - 1, y, -len, 0, INK.force, 2.5);
        label(ctx, `${fixed(contact, 2)} N each way`, cx, floor + 16, INK.force, i === 0 ? 'right' : 'left');
      });
      arrow(ctx, width / 2, 14, clampLength(s.v * 12, width / 2 - 20), 0, INK.velocity, 2);
      label(ctx, `velocity ${fixed(s.v, 2)} m/s`, width / 2, 28, INK.velocity, 'center');
      label(ctx, 'drag a block to change the order', 10, height - 10, INK.dim);
    },
    [tick, masses, order, force, side],
  );

  const placeAt = (px: number) => {
    let best = 0;
    centres.current.forEach((c, i) => {
      if (Math.abs(c - px) < Math.abs(centres.current[best] - px)) best = i;
    });
    return best;
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[250px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`Three blocks in a row pushed from the ${side} with ${fixed(force, 1)} newtons. Order ${order.map((i) => NAMES[i]).join(', ')}; contact forces ${row.contacts.map((c) => fixed(c, 2)).join(' and ')} newtons; common acceleration ${fixed(Math.abs(row.acceleration), 3)} metres per second squared`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            grabbed.current = placeAt(pointerPos(e)[0]);
            swappedAt.current = -1000;
          }}
          onPointerMove={(e) => {
            const from = grabbed.current;
            if (from === null) return;
            const px = pointerPos(e)[0];
            const to = placeAt(px);
            if (to === from || Math.abs(px - swappedAt.current) < 14) return;
            swappedAt.current = px;
            const next = [...order];
            [next[from], next[to]] = [next[to], next[from]];
            grabbed.current = to;
            setOrder(next);
          }}
          onPointerUp={() => (grabbed.current = null)}
          onPointerCancel={() => (grabbed.current = null)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SIDES} value={side} onValueChange={(next) => { setSide(next); restart(); }} aria-label="Which end is pushed" />
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(1 / 30)} onReset={restart} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Push" value={force} displayValue={`${fixed(force, 1)} N`} min={1} max={30} step={0.5} onValueChange={setForce} />
          {NAMES.map((name, i) => (
            <LabeledSlider
              key={name}
              label={`Mass of block ${name}`}
              value={masses[i]}
              displayValue={`${fixed(masses[i], 1)} kg`}
              min={0.5}
              max={5}
              step={0.5}
              onValueChange={(value) => setMasses((m) => m.map((old, j) => (j === i ? value : old)))}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(Math.abs(row.acceleration), 4)} m/s²`} label="acceleration of all three: push ÷ total mass" tone="violet" />
          <DemoStat value={`${fixed(row.contacts[0], 3)} N`} label={`between ${NAMES[order[0]]} and ${NAMES[order[1]]}`} tone="rose" />
          <DemoStat value={`${fixed(row.contacts[1], 3)} N`} label={`between ${NAMES[order[1]]} and ${NAMES[order[2]]}`} tone="rose" />
          <DemoStat
            value={inPlace.map((m, i) => fixed(Math.abs(row.net[i]) / m, 3)).join(' / ')}
            label="net force ÷ mass for each block, left to right (m/s²)"
            tone="violet"
          />
        </div>
        <DemoCallout>
          Each block feels only what touches it. The block being pushed gets the full {fixed(force, 1)} N from behind and is
          pushed back by its neighbour; the block at the far end gets only what its neighbour passes on. Every contact
          force is just large enough to give the blocks beyond it the common acceleration, so the largest one is next
          to the push. Push from the other end, or reorder the blocks, and the contact forces change while the
          acceleration, {fixed(Math.abs(row.acceleration), 3)} m/s², does not.
        </DemoCallout>
        <Legend>
          <Key colour={INK.force}>forces: the push, each contact pair, and the net force on each block (thick)</Key>
          <Key colour={INK.acceleration}>acceleration</Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          Forces in newtons. Idealised: rigid blocks on a frictionless surface, so the only horizontal forces are the
          push and the contacts. The run starts again from rest when the speed passes 12 m/s.
        </DemoNote>
      </DemoControls>
    </>
  );
}
