'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH, verletStep } from '@/lib/mechanics/integrators';
import {
  type CoupledPendulums,
  type Pair,
  beatPeriod,
  coupledAcceleration,
  coupledEnergies,
  coupledModes,
  maxTransfer,
  modeAmplitudes,
  newPeriodTimer,
  timePeriod,
} from '@/lib/mechanics/oscillators';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, MODE_INK, SimButtons, Trace, clamp, drawBars, drawSpring, drawStrip, line, useRedraw, useStepBudget } from './shared';

/**
 * Two pendulums joined by a weak spring, for small swings. The motion is
 * split, live, into its two normal modes; each mode is timed by a stopwatch
 * and the beat period worked out from the two timings is set beside
 * 2π/(ω₂ − ω₁). Conservative, so stepped with velocity Verlet.
 */

const H = 1 / 480;
const PPM = 140;
const GAP = 110; // pixels between the pivots
const BEAM_Y = 18;
const X_MAX = 0.25;
const WINDOW = 40;
const AMPLITUDE = 0.2;

type Start = 'one' | 'together' | 'mirror';

const begin = (x: Pair, start: Start | 'drag') => ({
  q: [x[0], x[1]],
  v: [0, 0],
  t: 0,
  x0: x,
  start,
  size: Math.hypot(x[0], x[1]),
  peakOther: 0,
  slow: newPeriodTimer(),
  fast: newPeriodTimer(),
});

export function PairPanel() {
  const [stiffness, setStiffness] = useState(1.2);
  const [length2, setLength2] = useState(1);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();

  const sim = useRef(begin([AMPLITUDE, 0], 'one'));
  const trace = useRef(new Trace(4));
  const dragging = useRef(-1);
  const sampled = useRef(0);
  const budget = useStepBudget(H);

  const p: CoupledPendulums = { g: G_EARTH, l1: 1, l2: length2, k: stiffness, m: 1 };
  const modes = coupledModes(p);
  const beat = beatPeriod(modes.omega[0], modes.omega[1]);

  const restart = (x: Pair, start: Start | 'drag') => {
    sim.current = begin(x, start);
    trace.current.clear();
    redraw();
  };
  const preset = (start: Start, params: CoupledPendulums = p) => {
    const shapes = coupledModes(params).shapes;
    const scale = (shape: Pair): Pair => {
      const top = Math.max(Math.abs(shape[0]), Math.abs(shape[1]));
      return [(shape[0] / top) * AMPLITUDE, (shape[1] / top) * AMPLITUDE];
    };
    restart(start === 'one' ? [AMPLITUDE, 0] : scale(shapes[start === 'together' ? 0 : 1]), start);
  };

  const step = (steps: number) => {
    const s = sim.current;
    const a = coupledAcceleration(p);
    // The index of the pendulum that started at rest, if exactly one did.
    const other = s.x0[0] !== 0 && s.x0[1] === 0 ? 1 : s.x0[1] !== 0 && s.x0[0] === 0 ? 0 : -1;
    // Time a mode only if the motion contains it.
    const present = modeAmplitudes(modes, s.x0).map((amount) => Math.abs(amount) > 1e-6 * s.size);
    for (let i = 0; i < steps; i++) {
      verletStep(a, s.q, s.v, H);
      s.t += H;
      const [slow, fast] = modeAmplitudes(modes, s.q);
      if (present[0]) timePeriod(s.slow, s.t, slow);
      if (present[1]) timePeriod(s.fast, s.t, fast);
      if (other >= 0) s.peakOther = Math.max(s.peakOther, Math.abs(s.q[other]));
      if (++sampled.current % 8 === 0) trace.current.push(s.t, s.q[0], s.q[1], slow, fast);
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    if (dragging.current < 0) step(budget(dt));
  }, running);

  const s = sim.current;
  const energy = coupledEnergies(p, s.q, s.v);
  const lengths = [p.l1, p.l2];
  const bob = (i: number, width: number) => {
    const px = width / 2 + (i === 0 ? -GAP / 2 : GAP / 2);
    const theta = s.q[i] / lengths[i];
    return { px, x: px + lengths[i] * PPM * Math.sin(theta), y: BEAM_Y + lengths[i] * PPM * Math.cos(theta) };
  };
  const timedSlow = s.slow.period;
  const timedFast = s.fast.period;
  const timedBeat = 1 / (1 / timedFast - 1 / timedSlow);
  const oneStarted = (s.x0[0] === 0) !== (s.x0[1] === 0);
  const handed = oneStarted ? (s.peakOther / s.size) ** 2 : NaN;
  const predicted = maxTransfer(p);

  const sceneRef = useCanvas(
    (ctx, width) => {
      line(ctx, width / 2 - GAP / 2 - 40, BEAM_Y, width / 2 + GAP / 2 + 40, BEAM_Y, INK.axis, 3);
      const a = bob(0, width);
      const b = bob(1, width);
      drawSpring(ctx, a.x + 10, a.y, b.x - 10, b.y, 12, 5, INK.potential);
      const pull = -p.k * (s.q[0] - s.q[1]); // force of the spring on pendulum 1
      [a, b].forEach((at, i) => {
        line(ctx, at.px, BEAM_Y, at.px, BEAM_Y + lengths[i] * PPM + 14, INK.muted, 1, [3, 4]);
        line(ctx, at.px, BEAM_Y, at.x, at.y, INK.text, 1.5);
        arrow(ctx, at.x, at.y - 16, clamp(s.v[i] * 60, -70, 70), 0, INK.velocity, 2);
        arrow(ctx, at.x, at.y + 16, clamp((i === 0 ? pull : -pull) * 110, -60, 60), 0, INK.force, 3);
        disc(ctx, at.x, at.y, 10, i === 0 ? INK.body : INK.other);
        label(ctx, `${i + 1}`, at.x, at.y, INK.background, 'center');
      });
      drawBars(
        ctx,
        14,
        228,
        width - 28,
        [
          { name: 'pendulum 1', value: energy.first * 1000, colour: INK.body },
          { name: 'pendulum 2', value: energy.second * 1000, colour: INK.other },
          { name: 'spring', value: energy.spring * 1000, colour: INK.potential },
          { name: 'total', value: energy.total * 1000, colour: INK.conserved },
        ],
        Math.max(energy.total * 1000, 1e-9) * 1.02,
        'mJ',
        2,
        76,
      );
      label(ctx, `t = ${fixed(s.t, 1)} s`, 10, 12, INK.text, 'left');
    },
    [tick, stiffness, length2],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const lane = (height - 30) / 4;
      const scale = Math.max(s.size, 1e-6) * 1.05;
      const tEnd = Math.max(WINDOW, s.t);
      const rows = [
        { channel: 0, colour: INK.body, name: 'pendulum 1' },
        { channel: 1, colour: INK.other, name: 'pendulum 2' },
        { channel: 2, colour: MODE_INK.together, name: 'how much of the “together” mode' },
        { channel: 3, colour: MODE_INK.mirror, name: 'how much of the “mirror” mode' },
      ];
      rows.forEach((row, i) => {
        drawStrip(ctx, { x: 10, y: 6 + i * lane, w: width - 20, h: lane - 4 }, trace.current, tEnd, WINDOW, [{ ...row, scale, width: 1.25 }], {
          tick: 5,
          timeLabels: i === 3,
        });
      });
    },
    [tick, stiffness, length2],
  );

  const pointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const width = e.currentTarget.clientWidth;
    const near = [0, 1].map((i) => Math.hypot(x - bob(i, width).x, y - bob(i, width).y));
    const which = near[0] <= near[1] ? 0 : 1;
    return { which: near[which] < 36 ? which : -1, x };
  };
  const dragTo = (i: number, x: number, width: number) => {
    const value = clamp((x - (width / 2 + (i === 0 ? -GAP / 2 : GAP / 2))) / PPM, -X_MAX, X_MAX);
    restart(i === 0 ? [value, 0] : [0, value], 'drag');
  };

  const hz = (omega: number) => `${fixed(omega / (2 * Math.PI), 4)} Hz`;
  const identical = length2 === 1;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[300px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`Two pendulums hanging from a beam, joined at the bobs by a spring of stiffness ${fixed(stiffness, 1)} newtons per metre, with bars for the energy of each. Drag either bob aside and release it.`}
          onPointerDown={(e) => {
            const hit = pointer(e);
            if (hit.which < 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = hit.which;
            dragTo(hit.which, hit.x, e.currentTarget.clientWidth);
          }}
          onPointerMove={(e) => {
            if (dragging.current >= 0) dragTo(dragging.current, pointerPos(e)[0], e.currentTarget.clientWidth);
          }}
          onPointerUp={() => {
            if (dragging.current < 0) return;
            dragging.current = -1;
            setRunning(true);
          }}
          onPointerCancel={() => {
            dragging.current = -1;
          }}
        />
        <canvas
          ref={stripRef}
          className="h-[290px] w-full"
          role="img"
          aria-label="Four strip charts over 40 seconds: the positions of pendulum 1 and pendulum 2, whose swings grow and shrink in turn, and the amounts of the two normal modes, each a steady sine wave"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => preset('one')} primary={s.start !== 'one'}>
            Pull one aside
          </ActionButton>
          <ActionButton onClick={() => preset('together')}>Both the same way</ActionButton>
          <ActionButton onClick={() => preset('mirror')}>Opposite ways</ActionButton>
        </div>
        <SimButtons running={running} onToggle={() => setRunning((value) => !value)} onStep={() => step(16)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Stiffness of the joining spring"
            value={stiffness}
            displayValue={`${fixed(stiffness, 1)} N/m`}
            min={0.3}
            max={4}
            step={0.1}
            onValueChange={(value) => {
              setStiffness(value);
              if (s.start === 'drag') restart(s.x0, 'drag');
              else preset(s.start, { ...p, k: value });
            }}
          />
          <LabeledSlider
            label="Length of pendulum 2 (pendulum 1 is 1.00 m)"
            value={length2}
            displayValue={`${fixed(length2, 2)} m`}
            min={1}
            max={1.3}
            step={0.01}
            onValueChange={(value) => {
              setLength2(value);
              if (s.start === 'drag') restart(s.x0, 'drag');
              else preset(s.start, { ...p, l2: value });
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(timedSlow) ? hz(2 * Math.PI / timedSlow) : '—'} label="“together” mode, timed" tone="orange" />
          <DemoStat value={hz(modes.omega[0])} label={identical ? 'formula: √(g/l) ÷ 2π' : 'formula (lower eigenvalue)'} tone="teal" />
          <DemoStat value={Number.isFinite(timedFast) ? hz(2 * Math.PI / timedFast) : '—'} label="“mirror” mode, timed" tone="orange" />
          <DemoStat value={hz(modes.omega[1])} label={identical ? 'formula: √(g/l + 2k/m) ÷ 2π' : 'formula (upper eigenvalue)'} tone="teal" />
          <DemoStat
            value={Number.isFinite(timedBeat) && timedBeat > 0 ? `${fixed(timedBeat, 2)} s` : '—'}
            label="there-and-back time of the energy, from the two timed modes"
            tone="orange"
          />
          <DemoStat value={`${fixed(beat, 2)} s`} label="formula: 2π/(ω_2 − ω_1)" tone="teal" />
          <DemoStat
            value={Number.isFinite(handed) ? `${fixed(handed * 100, 1)}%` : '—'}
            label="largest share the resting pendulum has taken so far"
            tone="orange"
          />
          <DemoStat value={`${fixed(predicted * 100, 1)}%`} label="predicted largest share" tone="teal" />
          <DemoStat value={`${fixed(energy.total * 1000, 3)} mJ`} label="total energy" tone="emerald" />
        </div>
        <DemoCallout>
          {s.start === 'together' ? (
            <>
              A normal mode: both pendulums keep the same rhythm for ever and no energy passes between them.{' '}
              {identical
                ? 'They move together, the spring never stretches, and each swings exactly as it would alone.'
                : 'Because the pendulums now differ, the mode is lopsided: the longer one swings further.'}
            </>
          ) : s.start === 'mirror' ? (
            <>
              The other normal mode: mirror images, again for ever. The spring is stretched and squeezed on every
              swing, which adds to the restoring force, so this mode is a little faster.
            </>
          ) : identical ? (
            <>
              Pulling one aside starts both modes at once, in equal amounts (the lower two charts). They run at slightly
              different frequencies, so they drift out of step and back. When they are in step the motions add up on
              pendulum 1 and cancel on pendulum 2; half a beat later it is the other way round. That is all the
              sloshing is.
            </>
          ) : (
            <>
              With different lengths the pendulums no longer share a frequency and the hand-over is incomplete: at most{' '}
              {fixed(predicted * 100, 0)}% crosses. Strengthen the spring and more gets across.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>pendulum 1</Key>
          <Key colour={INK.other}>pendulum 2</Key>
          <Key colour={INK.potential}>spring</Key>
          <Key colour={INK.force}>force of the spring</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={MODE_INK.together}>“together” mode</Key>
          <Key colour={MODE_INK.mirror}>“mirror” mode</Key>
        </Legend>
        <DemoNote>
          Two 1 kg bobs on rigid, massless rods; energies in millijoules. The equations are the small-swing ones (the
          restoring force is taken as proportional to the displacement), which is accurate to about 1% at these angles,
          and there is no friction. The “share” is the square of the resting pendulum’s largest swing over the square
          of the other’s starting swing. Stepped with velocity Verlet at 480 steps a second.
        </DemoNote>
      </DemoControls>
    </>
  );
}
