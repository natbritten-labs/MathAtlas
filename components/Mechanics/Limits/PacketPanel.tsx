'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Packet, type PacketReading, TRAP, newPacket, readPacket, stepClassical, stepPacket, trapHbar } from '@/lib/mechanics/limits';
import { INK, disc, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, plotCurve, useRedraw } from '../Action/shared';
import { LINK, NEWTON, horizontalAt, verticalAt } from './shared';

/**
 * A quantum wave packet and a classical particle released together in the same
 * well. Schrödinger's equation by split-step Fourier on 1024 points; the
 * particle by velocity Verlet with the same step.
 */

const ATOMS = [
  { value: 1, label: 'Hydrogen, 1 u' },
  { value: 4, label: 'Helium, 4 u' },
  { value: 23, label: 'Sodium, 23 u' },
  { value: 87, label: 'Rubidium, 87 u' },
];

const WELLS = [
  { value: 'spring', label: 'Perfect spring' },
  { value: 'stiff', label: 'Spring that stiffens' },
];

/** Radians of the swing per second of animation, and how many swings the chart shows. */
const PACE = 1.7;
const SWINGS = 6;
const SPAN = 2 * Math.PI * SWINGS;

interface Run {
  packet: Packet;
  q: number[];
  v: number[];
  reading: PacketReading;
  trail: { t: number; mean: number; width: number; classical: number }[];
}

function launch(mass: number, well: string, squeeze: number): Run {
  const packet = newPacket({ hbar: trapHbar(mass), beta: well === 'stiff' ? 0.5 : 0, squeeze });
  const reading = readPacket(packet);
  return { packet, q: [1], v: [0], reading, trail: [{ t: 0, mean: reading.mean, width: reading.width, classical: 1 }] };
}

export function PacketPanel() {
  const [mass, setMass] = useState(4);
  const [well, setWell] = useState('spring');
  const [squeeze, setSqueeze] = useState(1);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();
  const first = useRef<Run | null>(null);
  if (first.current === null) first.current = launch(4, 'spring', 1);
  const run = useRef(first.current);
  const carry = useRef(0);

  const restart = (m = mass, w = well, s = squeeze) => {
    run.current = launch(m, w, s);
    carry.current = 0;
    setRunning(true);
    redraw();
  };

  const step = (n: number) => {
    const r = run.current;
    for (let i = 0; i < n && r.packet.t < SPAN; i++) {
      stepPacket(r.packet);
      stepClassical(r.q, r.v, r.packet.beta, r.packet.dt);
      if (Math.round(r.packet.t / r.packet.dt) % 6 === 0) {
        r.reading = readPacket(r.packet);
        r.trail.push({ t: r.packet.t, mean: r.reading.mean, width: r.reading.width, classical: r.q[0] });
      }
    }
    if (r.packet.t >= SPAN) setRunning(false);
    redraw();
  };
  useAnimationLoop((dt) => {
    carry.current += (dt * PACE * (slow ? 0.25 : 1)) / run.current.packet.dt;
    const n = Math.min(40, Math.floor(carry.current));
    carry.current -= Math.floor(carry.current);
    step(n);
  }, running);

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const { packet, q, reading } = run.current;
      const plot = makePlot(width, height, [-2.6, 2.6], [-0.25, 3.2], { left: 12, right: 12, top: 10, bottom: 30 });
      const { beta, n, x0, dx, re, im } = packet;
      const V = (x: number) => 0.5 * x * x + 0.25 * beta * x ** 4;
      const curve: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const x = -2.6 + (5.2 * i) / 160;
        curve.push([x, V(x)]);
      }
      // The probability of being found at each place, filled, with unit area.
      const height0 = Math.min(1, 3 * Math.sqrt(packet.hbar));
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(plot.x(x0), plot.y(0));
      for (let i = 0; i < n; i++) {
        const x = x0 + i * dx;
        if (Math.abs(x) > 2.7) continue;
        ctx.lineTo(plot.x(x), plot.y((re[i] * re[i] + im[i] * im[i]) * height0 * 1.3));
      }
      ctx.lineTo(plot.x(x0 + n * dx), plot.y(0));
      ctx.closePath();
      ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
      ctx.fill();
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      plotCurve(ctx, plot, curve, INK.potential, 2);
      horizontalAt(ctx, plot, 0, INK.grid, []);
      verticalAt(ctx, plot, reading.mean, INK.body, [], 2);
      disc(ctx, plot.x(q[0]), plot.y(V(q[0])), 8, NEWTON);
      label(ctx, 'average position', plot.x(reading.mean), plot.top + 10, INK.body, reading.mean > 1 ? 'right' : reading.mean < -1 ? 'left' : 'center');
      for (const m of [-2, -1, 0, 1, 2]) label(ctx, m === 0 ? '0' : `${m < 0 ? '−' : ''}${Math.abs(m)} µm`, plot.x(m), plot.top + plot.height + 14, INK.dim, 'center');
    },
    [tick],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, SWINGS], [-2, 2], { left: 50, right: 12, top: 10, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6], [-2, -1, 0, 1, 2], {
        xLabel: 'time, in periods of a small swing (0.1 ms)',
        yLabel: 'position, µm',
        fmtY: (v) => fixed(v, 0),
      });
      const { trail } = run.current;
      const at = (t: number) => t / (2 * Math.PI);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.beginPath();
      trail.forEach((s, i) => (i ? ctx.lineTo(plot.x(at(s.t)), plot.y(s.mean + s.width)) : ctx.moveTo(plot.x(at(s.t)), plot.y(s.mean + s.width))));
      for (let i = trail.length - 1; i >= 0; i--) ctx.lineTo(plot.x(at(trail[i].t)), plot.y(trail[i].mean - trail[i].width));
      ctx.closePath();
      ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
      ctx.fill();
      ctx.restore();
      plotCurve(ctx, plot, trail.map((s): [number, number] => [at(s.t), s.mean]), INK.body, 3);
      plotCurve(ctx, plot, trail.map((s): [number, number] => [at(s.t), s.classical]), NEWTON, 1.75, [6, 5]);
    },
    [tick],
  );

  const { reading, q, packet } = run.current;
  const gap = Math.abs(reading.mean - q[0]);
  const worst = run.current.trail.reduce((m, s) => Math.max(m, Math.abs(s.mean - s.classical)), 0);

  return (
    <div>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={sceneRef} className="h-[300px] w-full" role="img" aria-label="A wave packet and a classical particle swinging in the same well" />
        <canvas ref={chartRef} className="h-[300px] w-full" role="img" aria-label="Average position of the packet with its width, and the classical particle’s position, against time" />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => (packet.t >= SPAN ? restart() : setRunning((r) => !r))} onStep={() => step(30)} slow={slow} onSlow={setSlow}>
          <ActionButton primary onClick={() => restart()}>
            Release again
          </ActionButton>
        </SimButtons>
        <OptionGroup
          options={ATOMS}
          value={mass}
          onValueChange={(m) => {
            setMass(m);
            restart(m);
          }}
          aria-label="Atoms"
        />
        <LabeledSlider
          label="Mass of the particle"
          value={Math.log10(mass)}
          displayValue={`${sig(mass, 3)} u`}
          min={0}
          max={2}
          step={0.01}
          onValueChange={(u) => {
            const m = 10 ** u;
            setMass(m);
            restart(m);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={WELLS}
            value={well}
            onValueChange={(w) => {
              setWell(w);
              restart(mass, w);
            }}
            aria-label="Shape of the well"
          />
        </div>
        <LabeledSlider
          label="Width of the packet at the start"
          value={squeeze}
          displayValue={`${fixed(squeeze, 2)} × the natural width`}
          min={0.5}
          max={2}
          step={0.05}
          onValueChange={(s) => {
            setSqueeze(s);
            restart(mass, well, s);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(reading.mean, 4)} µm`} label="average position of the wave" tone="orange" />
          <DemoStat value={`${fixed(q[0], 4)} µm`} label="Newton’s particle" tone="emerald" />
          <DemoStat value={`${fixed(reading.width, 3)} µm`} label="width of the wave" tone="amber" />
          <DemoStat value={fixed(reading.norm, 6)} label="total probability" tone="teal" />
        </div>
        <DemoCallout>
          {well === 'spring' ? (
            mass < 10 ? (
              <>
                A broad wave, smeared over much of the well, and yet its <em>average</em> follows Newton’s particle: the largest difference so far is{' '}
                {fixed(worst, 4)} µm. That is Ehrenfest’s theorem, exact for a perfect spring. Now make it heavier.
              </>
            ) : (
              <>
                Heavy enough that the wave is narrow. The average still follows Newton, and now the average <em>is</em> the particle: a dot that
                obeys Newton’s laws.
              </>
            )
          ) : (
            <>
              With a spring that stiffens, the average obeys Newton only while the packet is small enough to feel one force: the force at its
              centre is {fixed(reading.forceAtMean, 2)} and the force averaged over the packet is {fixed(reading.meanForce, 2)} (in units of
              spring constant × 1 µm). The gap between the two motions is {fixed(gap, 2)} µm now and {fixed(worst, 2)} µm at worst. Heavier particles do better.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>the wave: probability, average</Key>
          <Key colour="rgba(251, 146, 60, 0.4)">its width</Key>
          <Key colour={NEWTON} dashed>Newton’s particle</Key>
          <Key colour={INK.potential}>the well</Key>
        </Legend>
        <DemoNote>
          A trap in which small swings have a frequency of {TRAP.frequency / 1000} kHz, with the atom released at rest 1 µm from the middle. One dimension, no friction
          and nothing disturbing it. The wave obeys Schrödinger’s equation, stepped by the split-step Fourier method on 1024 points, which
          conserves probability to rounding error and is second order in time. In these units ħ is {sig(packet.hbar, 3)}. See also:{' '}
          <Link href="/quantum-mechanics/the-harmonic-oscillator" className={LINK}>
            The Harmonic Oscillator
          </Link>
          .
        </DemoNote>
      </DemoControls>
    </div>
  );
}
