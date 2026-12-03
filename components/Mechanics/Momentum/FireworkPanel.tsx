'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { fireworkAt, makeFirework, projectile } from '@/lib/mechanics/collisions';
import type { Vec2 } from '@/lib/mechanics/vec';
import { INK, SERIES, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, ground, useRedraw } from '../Newton/shared';
import { SLOW, tiny } from './shared';

/**
 * A 1 kg firework shell bursts in flight. Every fragment follows its own
 * exact parabola (`fireworkAt`); the centre of mass is computed from the
 * fragments and compared with the path the unexploded shell would take.
 */

const BURST_SPEED = 9; // typical extra speed given to a fragment, m/s
const ORIGIN = { x: 0, y: 0 };

export function FireworkPanel() {
  const [angle, setAngle] = useState(65);
  const [speed, setSpeed] = useState(30);
  const [fuse, setFuse] = useState(2.2);
  const [count, setCount] = useState(6);
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();
  const time = useRef(0);

  // The shell must burst before it comes down: a long fuse is cut to 85% of the flight.
  const flight = (2 * speed * Math.sin((angle * Math.PI) / 180)) / G_EARTH;
  const burstTime = Math.min(fuse, Math.round(8.5 * flight) / 10);
  const fw = useMemo(() => makeFirework(speed, angle, burstTime, count, BURST_SPEED, seed), [speed, angle, burstTime, count, seed]);
  const end = flight + 2.5;

  const advance = (dt: number) => {
    time.current = Math.min(end, time.current + dt * (slow ? SLOW : 1));
    if (time.current >= end || fireworkAt(fw, time.current).landed === count) setRunning(false);
    redraw();
  };
  useAnimationLoop(advance, running);

  const restart = () => {
    time.current = 0;
    setRunning(true);
    redraw();
  };

  const t = time.current;
  const snap = fireworkAt(fw, t);
  const off = Math.hypot(snap.centre.x - snap.ideal.x, snap.centre.y - snap.ideal.y);
  const burst = t >= burstTime;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const range = fw.launch.x * flight;
      const apex = (fw.launch.y * fw.launch.y) / (2 * G_EARTH);
      const xMin = -0.2 * range - 12;
      const xMax = 1.2 * range + 12;
      const floor = height - 22;
      const ppm = Math.min(width / (xMax - xMin), (floor - 12) / (apex + 18));
      const left = (width - (xMax - xMin) * ppm) / 2;
      const X = (p: Vec2) => left + (p.x - xMin) * ppm;
      const Y = (p: Vec2) => floor - p.y * ppm;
      ground(ctx, 0, width, floor);

      // The path the unexploded shell would follow.
      ctx.strokeStyle = INK.exact;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const q = projectile(ORIGIN, fw.launch, (flight * i) / 80);
        if (i === 0) ctx.moveTo(X(q), Y(q));
        else ctx.lineTo(X(q), Y(q));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Trails: the fragments since the burst, and the centre of mass from the start.
      const frames: ReturnType<typeof fireworkAt>[] = [];
      for (let tau = 0; tau < t; tau += 0.05) frames.push(fireworkAt(fw, tau));
      frames.push(snap);
      fw.fragments.forEach((_, i) => {
        ctx.strokeStyle = SERIES[i % SERIES.length];
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        let pen = false;
        frames.forEach((f, j) => {
          if (j * 0.05 < burstTime && f !== snap) return;
          const q = f.fragments[i].p;
          if (pen) ctx.lineTo(X(q), Y(q));
          else ctx.moveTo(X(q), Y(q));
          pen = true;
        });
        ctx.stroke();
        ctx.globalAlpha = 1;
      });
      ctx.strokeStyle = INK.conserved;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      frames.forEach((f, j) => (j === 0 ? ctx.moveTo(X(f.centre), Y(f.centre)) : ctx.lineTo(X(f.centre), Y(f.centre))));
      ctx.stroke();

      if (!burst) {
        disc(ctx, X(snap.centre), Y(snap.centre), 6, INK.body);
      } else {
        snap.fragments.forEach((f, i) => disc(ctx, X(f.p), Y(f.p), 2.5 + 9 * Math.sqrt(f.m), SERIES[i % SERIES.length]));
        const b = projectile(ORIGIN, fw.launch, burstTime);
        label(ctx, 'burst', X(b), Y(b) - 12, INK.dim, 'center');
      }
      ctx.strokeStyle = INK.conserved;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X(snap.centre), Y(snap.centre), 7, 0, 2 * Math.PI);
      ctx.moveTo(X(snap.centre) - 10, Y(snap.centre));
      ctx.lineTo(X(snap.centre) + 10, Y(snap.centre));
      ctx.moveTo(X(snap.centre), Y(snap.centre) - 10);
      ctx.lineTo(X(snap.centre), Y(snap.centre) + 10);
      ctx.stroke();
      label(ctx, `t = ${fixed(t, 2)} s`, 10, 13, INK.dim);
    },
    [tick, fw],
  );

  const change = (set: (v: number) => void) => (v: number) => {
    set(v);
    restart();
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[320px] w-full"
          role="img"
          aria-label={`A firework shell launched at ${angle} degrees bursts into ${count} fragments after ${fixed(burstTime, 1)} seconds. The centre of mass of the fragments is ${fixed(off, 3)} metres from the path the unexploded shell would have followed`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => (t >= end || snap.landed === count ? restart() : setRunning((r) => !r))} onStep={() => advance(1 / 30)} onReset={restart} resetLabel="Launch again" slow={slow} onSlow={setSlow} />
          <ActionButton onClick={() => change(setSeed)(seed + 1)}>A different burst</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LabeledSlider label="Launch angle" value={angle} displayValue={`${angle}°`} min={45} max={80} step={1} onValueChange={change(setAngle)} />
          <LabeledSlider label="Launch speed" value={speed} displayValue={`${speed} m/s`} min={20} max={40} step={1} onValueChange={change(setSpeed)} />
          <LabeledSlider label="Fuse: time until the burst" value={fuse} displayValue={`${fixed(burstTime, 1)} s`} min={0.5} max={4} step={0.1} onValueChange={change(setFuse)} />
          <LabeledSlider label="Fragments" value={count} min={2} max={8} step={1} onValueChange={change(setCount)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat className="col-span-2" value={`(${fixed(snap.centre.x, 2)}, ${fixed(snap.centre.y, 2)}) m`} label="centre of mass of the fragments: across, up" tone="emerald" />
          <DemoStat className="col-span-2" value={`(${fixed(snap.momentum.x, 2)}, ${fixed(snap.momentum.y, 2)})`} label="total momentum, kg·m/s (for 1 kg, also the centre of mass’s velocity in m/s)" tone="fuchsia" />
          <DemoStat value={`${tiny(off)} m`} label="distance of the centre of mass from the shell’s parabola" tone={snap.landed > 0 ? 'rose' : 'teal'} />
          <DemoStat value={`${snap.landed} of ${count}`} label="fragments on the ground" />
        </div>
        <DemoCallout>
          {snap.landed > 0 ? (
            <>
              A fragment has landed. The ground is now pushing on part of the system, and that is an outside force: the
              centre of mass leaves the parabola, by {fixed(off, 1)} m so far. Up to that moment the only outside force
              was gravity, exactly as for the unexploded shell.
            </>
          ) : burst ? (
            <>
              The fragments fly apart, but their centre of mass (the green cross) is still on the dashed parabola,{' '}
              within {tiny(off)} m. The burst pushed the fragments on one another with forces that cancel in pairs, so it
              could not change the momentum of the whole.
            </>
          ) : (
            <>Before the burst the shell is an ordinary projectile, following a parabola under gravity alone.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.conserved}>centre of mass of all the fragments</Key>
          <Key colour={INK.exact} dashed>
            path of the shell had it not burst
          </Key>
          <Key colour={SERIES[1]}>fragments (larger discs are heavier)</Key>
        </Legend>
        <DemoNote>
          The shell has a mass of 1 kg and the fragments are of unequal, randomly chosen masses, thrown out at around{' '}
          {BURST_SPEED} m/s. Idealised: no air resistance (which would be an outside force, and a large one for real
          firework fragments), level ground, and fragments that stop where they land.
        </DemoNote>
      </DemoControls>
    </>
  );
}
