'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { CLOUD_STEP, SUN_MASS, blackHoleEntropy, cloudEnergy, cloudEntropy, createCloud, stepCloud } from '@/lib/thermo/reversal';
import { fitFrame, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, heatColour, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useRedraw } from './shared';

/** A smooth cloud with gravity switched on clumps and heats: evenness is not always the likely state. */

const COUNT = 200;
const WINDOW = 4;
const PULLS = [
  { value: 0, label: 'No gravity' },
  { value: 0.5, label: 'Weak' },
  { value: 1, label: 'Strong' },
];
const SPREADS = [
  { value: 0.05, label: 'Cold' },
  { value: 0.12, label: 'Cool' },
  { value: 0.6, label: 'Warm' },
];

function makeSim(gravity: number, spread: number, seed: number) {
  const cloud = createCloud(COUNT, gravity, seed, spread);
  const s = cloudEntropy(cloud);
  return { cloud, energy: cloudEnergy(cloud), first: s, course: [{ t: 0, ...s }], clock: 0, steps: 0 };
}

export function CloudPanel() {
  const [gravity, setGravity] = useState(1);
  const [spread, setSpread] = useState(0.12);
  const [mass, setMass] = useState(0);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const seed = useRef(5);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(gravity, spread, seed.current);
  const s = ref.current;
  const { cloud } = s;

  const rebuild = (over: Partial<{ gravity: number; spread: number }> = {}) => {
    const next = { gravity, spread, ...over };
    seed.current++;
    ref.current = makeSim(next.gravity, next.spread, seed.current);
    setRunning(true);
    redraw();
  };
  const advance = (dt: number) => {
    s.clock += 0.35 * dt;
    const deadline = performance.now() + 9;
    while (s.clock >= CLOUD_STEP && performance.now() < deadline) {
      s.clock -= CLOUD_STEP;
      stepCloud(cloud);
      if (++s.steps % 10 === 0) {
        s.course.push({ t: cloud.t, ...cloudEntropy(cloud) });
        if (s.course.length > 400) s.course.shift();
      }
    }
    s.clock = Math.min(s.clock, CLOUD_STEP);
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const now = s.course[s.course.length - 1];
  const dPosition = now.position - s.first.position;
  const dVelocity = now.velocity - s.first.velocity;
  const energy = cloudEnergy(cloud);

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const f = fitFrame(cloud.width, cloud.height, 8, 8, w - 16, h - 16);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(f.x, f.y - cloud.height * f.scale, cloud.width * f.scale, cloud.height * f.scale);
      for (let i = 0; i < cloud.n; i++) {
        disc(ctx, f.x + cloud.x[i] * f.scale, f.y - cloud.y[i] * f.scale, 2.6, heatColour(Math.hypot(cloud.vx[i], cloud.vy[i]) / 3.2));
      }
    },
    [tick, gravity, spread],
  );
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(1, cloud.t * 1.02);
      const t0 = Math.max(0, t1 - WINDOW);
      const plot = makePlot(w, h, [t0, t1], [0, 9], { left: 50, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 4), [0, 2, 4, 6, 8], { xLabel: 'time', yLabel: 'S per particle, k', fmtX: (v) => fixed(v, 1) });
      drawCurve(ctx, plot, s.course.map((p) => [p.t, p.position]), INK.measured, 2);
      drawCurve(ctx, plot, s.course.map((p) => [p.t, p.velocity]), INK.hot, 2);
      drawCurve(ctx, plot, s.course.map((p) => [p.t, p.position + p.velocity]), INK.entropy, 3);
    },
    [tick, gravity, spread],
  );

  const hole = blackHoleEntropy(10 ** mass * SUN_MASS);
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={boxRef} className="h-[250px] w-full sm:h-[320px]" role="img" aria-label={`${COUNT} particles ${gravity > 0 ? 'attracting one another' : 'with no gravity'}, coloured by speed.`} />
        <canvas ref={chartRef} className="h-[250px] w-full sm:h-[320px]" role="img" aria-label="Entropy per particle of positions, of velocities, and their sum, against time." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.06)} onReset={() => rebuild()} resetLabel="Smooth it out again" />
          <OptionGroup
            options={PULLS}
            value={gravity}
            onValueChange={(value) => {
              setGravity(value);
              rebuild({ gravity: value });
            }}
            aria-label="Strength of gravity"
          />
          <OptionGroup
            options={SPREADS}
            value={spread}
            onValueChange={(value) => {
              setSpread(value);
              rebuild({ spread: value });
            }}
            aria-label="How warm the cloud starts"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(dPosition, 2)} k`} label="change in entropy of positions, per particle" />
          <DemoStat value={`${fixed(dVelocity, 2)} k`} label="change in entropy of velocities, per particle" tone="rose" />
          <DemoStat value={`${fixed(dPosition + dVelocity, 2)} k`} label="the two together" tone="purple" />
          <DemoStat value={fixed(energy.kinetic + energy.potential, 3)} label={`total energy (began at ${fixed(s.energy.kinetic + s.energy.potential, 3)})`} tone="orange" />
        </div>
        <DemoCallout>
          {gravity === 0
            ? 'Without gravity an even spread is the most likely spread, and stays. Now switch gravity on.'
            : cloud.t < 0.3
              ? 'A smooth, cool cloud. Watch what gravity makes of it.'
              : dPosition > -0.25
                ? 'Still nearly smooth. A warm cloud holds itself up against a weak pull; make it cooler, or the pull stronger.'
                : 'The cloud has fallen together, and that was the likely thing to do. The particles have fewer places to be, but falling has made them fast, and there are many more ways to be fast. With gravity, smooth was the special state and clumped is the ordinary one.'}
        </DemoCallout>
        <LabeledSlider
          label="Take it to the limit: a black hole of this mass"
          value={mass}
          displayValue={mass === 0 ? '1 Sun' : `10^{${fixed(mass, 1)}} Suns`}
          min={0}
          max={10}
          step={0.2}
          onValueChange={setMass}
          tone="purple"
        />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`10^{${fixed(Math.log10(hole), 1)}} k`} label="entropy of the black hole (Bekenstein and Hawking)" tone="purple" />
          <DemoStat value={`about 10^{${fixed(58 + mass, 1)}} k`} label="the same mass as ordinary stars like the Sun, very roughly" />
        </div>
        <Legend>
          <Key colour={INK.measured}>positions</Key>
          <Key colour={INK.hot}>velocities</Key>
          <Key colour={INK.entropy}>sum</Key>
        </Legend>
        <DemoNote>
          A flat cartoon: {COUNT} particles attracting by a softened inverse-square law, total mass and G set to 1, in a box with mirror walls; positions are counted in 96 cells and
          velocities in squares of side 0.2, and the sum leaves out any connection between the two. Nothing is radiated here. A real cloud also shines as it shrinks: its own entropy then falls, and the light carries off more than it lost. That bookkeeping, and
          the number of ways a gravitational field itself can be, are not fully understood.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
