'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  acceleratedWorldline,
  detectorRate,
  inertialWorldline,
  planckRate,
  restWorldline,
  signalArrival,
  unruhTemperature,
  type Worldline,
} from '@/lib/qft/bogoliubov';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { fixed, sig, verticalMarker } from '../Vacuum/plot';
import { HorizonPairs } from './HorizonPairs';
import { UnruhCalculator } from './UnruhCalculator';
import { Legend, PanelHeading } from './shared';

/**
 * A detector carried through the vacuum along a chosen worldline. Its
 * excitation rate is integrated numerically from the vacuum two-point function
 * and compared with zero (inertial) or the Planck form (accelerated).
 */

type Motion = 'rest' | 'velocity' | 'acceleration';

const MOTIONS: Array<{ value: Motion; label: string }> = [
  { value: 'rest', label: 'At rest' },
  { value: 'velocity', label: 'Uniform velocity' },
  { value: 'acceleration', label: 'Uniform acceleration' },
];

const T_VIEW = 5;
const X_CENTRE = 2;
const GAP_MAX = 3;
const GAPS = Array.from({ length: 30 }, (_, i) => 0.1 * (i + 1));
const RATE_TOP = 0.08;

export function TheUnruhEffect() {
  const [motion, setMotion] = useState<Motion>('acceleration');
  const [velocity, setVelocity] = useState(0.5);
  const [acceleration, setAcceleration] = useState(1);
  const [gap, setGap] = useState(1);
  const [event, setEvent] = useState<[number, number]>([-1.5, 0.5]);

  const worldline: Worldline = useMemo(
    () =>
      motion === 'rest'
        ? restWorldline
        : motion === 'velocity'
          ? inertialWorldline(velocity)
          : acceleratedWorldline(acceleration),
    [motion, velocity, acceleration],
  );
  const accelerated = motion === 'acceleration';
  const scale = accelerated ? 1 / acceleration : 1;
  const tauMax = accelerated ? 30 / acceleration : 200;

  const arrival = useMemo(() => signalArrival(worldline, event, tauMax), [worldline, event, tauMax]);

  // --- the spacetime diagram
  const diagramRef = useCanvas(
    (ctx, width, height) => {
      const unit = height / (2 * T_VIEW);
      const X = (x: number) => width / 2 + (x - X_CENTRE) * unit;
      const Y = (t: number) => height / 2 - t * unit;
      const xLeft = X_CENTRE - width / (2 * unit);
      const xRight = X_CENTRE + width / (2 * unit);

      // The region that can never signal the accelerated observer: t > x.
      if (accelerated) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.13)';
        ctx.beginPath();
        ctx.moveTo(X(xLeft), Y(xLeft));
        ctx.lineTo(X(T_VIEW), Y(T_VIEW));
        ctx.lineTo(X(xLeft), Y(T_VIEW));
        ctx.closePath();
        ctx.fill();
      }
      // Grid and axes.
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let x = Math.ceil(xLeft); x <= xRight; x++) {
        ctx.beginPath();
        ctx.moveTo(X(x), 0);
        ctx.lineTo(X(x), height);
        ctx.stroke();
      }
      for (let t = -T_VIEW; t <= T_VIEW; t++) {
        ctx.beginPath();
        ctx.moveTo(0, Y(t));
        ctx.lineTo(width, Y(t));
        ctx.stroke();
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(X(0), 0);
      ctx.lineTo(X(0), height);
      ctx.moveTo(0, Y(0));
      ctx.lineTo(width, Y(0));
      ctx.stroke();
      label(ctx, 'time t', X(0) + 6, 10, INK.dim);
      label(ctx, 'space x', width - 6, Y(0) - 9, INK.dim, 'right');

      // Horizons of the accelerated observer.
      if (accelerated) {
        ctx.save();
        ctx.strokeStyle = INK.open;
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(X(-T_VIEW), Y(-T_VIEW));
        ctx.lineTo(X(T_VIEW), Y(T_VIEW));
        ctx.stroke();
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(X(-T_VIEW), Y(T_VIEW));
        ctx.lineTo(X(T_VIEW), Y(-T_VIEW));
        ctx.stroke();
        ctx.restore();
        label(ctx, 'horizon', X(3.6) - 8, Y(3.6) - 8, INK.open, 'right');
        label(ctx, 'hidden for good', 8, 28, INK.dim);
      }

      // The worldline, with a tick every unit of proper time.
      const reach = accelerated ? Math.asinh(acceleration * (T_VIEW + 1)) / acceleration : T_VIEW + 1;
      ctx.strokeStyle = INK.particle;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const [t, x] = worldline(-reach + (2 * reach * i) / 200);
        if (i === 0) ctx.moveTo(X(x), Y(t));
        else ctx.lineTo(X(x), Y(t));
      }
      ctx.stroke();
      for (let tau = -Math.floor(reach); tau <= reach; tau++) {
        const [t, x] = worldline(tau);
        disc(ctx, X(x), Y(t), tau === 0 ? 4.5 : 2.5, INK.particle);
      }
      const [t0, x0] = worldline(0);
      label(ctx, 'detector', X(x0) + 9, Y(t0) + 2, INK.particle);

      // The reader's event and its light rays.
      const [te, xe] = event;
      ctx.save();
      ctx.strokeStyle = INK.gauge;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(X(xe), Y(te));
      ctx.lineTo(X(xe + 3 * T_VIEW), Y(te + 3 * T_VIEW));
      ctx.moveTo(X(xe), Y(te));
      ctx.lineTo(X(xe - 3 * T_VIEW), Y(te + 3 * T_VIEW));
      ctx.stroke();
      ctx.restore();
      disc(ctx, X(xe), Y(te), 5, INK.gauge);
      if (arrival !== null) {
        const [ta, xa] = worldline(arrival);
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(xa), Y(ta), 7, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    [worldline, accelerated, acceleration, event, arrival],
  );

  const place = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const [px, py] = pointerPos(e);
    const unit = canvas.clientHeight / (2 * T_VIEW);
    const x = X_CENTRE + (px - canvas.clientWidth / 2) / unit;
    const t = (canvas.clientHeight / 2 - py) / unit;
    setEvent([Math.round(t * 10) / 10, Math.round(x * 10) / 10]);
  };

  // --- the detector's response
  const rates = useMemo(() => GAPS.map((g) => detectorRate(worldline, g, scale)), [worldline, scale]);
  const rateNow = useMemo(() => detectorRate(worldline, gap, scale), [worldline, gap, scale]);
  const expected = accelerated ? planckRate(gap, acceleration) : 0;
  const temperature = accelerated ? unruhTemperature(acceleration) : 0;

  const rateRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, GAP_MAX], [-0.006, RATE_TOP], { left: 52, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3], [0, 0.02, 0.04, 0.06, 0.08], {
        xLabel: 'energy gap of the detector Ω',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => (v === 0 ? '0' : fixed(v, 2)),
      });
      const curve: [number, number][] = [];
      for (let i = 1; i <= 150; i++) {
        const g = (GAP_MAX * i) / 150;
        curve.push([g, accelerated ? planckRate(g, acceleration) : 0]);
      }
      if (accelerated) curve.unshift([0, acceleration / (4 * Math.PI * Math.PI)]);
      else curve.unshift([0, 0]);
      drawCurve(ctx, plot, curve, INK.exact, 2);
      GAPS.forEach((g, i) => disc(ctx, plot.x(g), plot.y(rates[i]), 2.8, INK.sampled));
      verticalMarker(ctx, plot, gap, INK.accent);
      disc(ctx, plot.x(gap), plot.y(rateNow), 4.5, INK.accent);
      label(ctx, 'clicks per unit proper time', plot.left + 6, plot.top + 9, INK.dim);
      if (accelerated) {
        label(ctx, `Planck spectrum, T = ${fixed(temperature, 3)}`, plot.left + plot.width - 6, plot.top + 9, INK.exact, 'right');
      } else {
        label(ctx, 'never clicks', plot.left + plot.width - 6, plot.y(0) - 12, INK.exact, 'right');
      }
    },
    [rates, rateNow, gap, accelerated, acceleration, temperature],
  );

  return (
    <DemoFrame>
      <PanelHeading step="1" title="Choose a worldline">
        Time runs upwards and light travels at 45°. Tap anywhere to place an event and see whether its light can ever
        reach the detector. For the accelerating detector, everything in the shaded region is hidden for good.
      </PanelHeading>
      <canvas
        ref={diagramRef}
        className="block h-[320px] w-full cursor-crosshair"
        role="img"
        aria-label="Spacetime diagram with the detector’s worldline, its horizon, and an event with its light rays"
        onPointerDown={place}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' && e.buttons === 1) place(e);
        }}
      />
      <DemoControls>
        <OptionGroup options={MOTIONS} value={motion} onValueChange={setMotion} aria-label="Motion of the detector" />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Velocity (fraction of light speed)"
            value={velocity}
            min={-0.9}
            max={0.9}
            step={0.05}
            displayValue={fixed(velocity, 2)}
            onValueChange={setVelocity}
            disabled={motion !== 'velocity'}
          />
          <LabeledSlider
            label="Proper acceleration a"
            value={acceleration}
            min={0.3}
            max={3}
            step={0.05}
            displayValue={fixed(acceleration, 2)}
            onValueChange={setAcceleration}
            disabled={!accelerated}
          />
          <LabeledSlider
            label="Detector’s energy gap Ω"
            value={gap}
            min={0.1}
            max={GAP_MAX}
            step={0.05}
            displayValue={fixed(gap, 2)}
            onValueChange={setGap}
          />
        </div>
        <DemoCallout tone={arrival === null ? 'rose' : 'emerald'}>
          {arrival === null ? (
            <>
              <strong>Light from the event at t = {fixed(event[0], 1)}, x = {fixed(event[1], 1)} never arrives.</strong>{' '}
              The detector keeps accelerating away and the light, always gaining, never closes the gap. The dashed line
              is the edge of everything the detector can ever be told about: a horizon, made by nothing but its own
              motion.
            </>
          ) : (
            <>
              <strong>
                Light from the event at t = {fixed(event[0], 1)}, x = {fixed(event[1], 1)} reaches the detector at
                proper time τ = {fixed(arrival, 2)}.
              </strong>{' '}
              {accelerated
                ? 'Move the event above the dashed line and it never will.'
                : 'An inertial detector has no horizon: sooner or later it hears from every event.'}
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="2" title="Carry a detector along it">
        The detector is a two-level system with energy gap Ω, coupled weakly to a massless field in its vacuum state.
        Each lime point is its rate of excitation, integrated numerically along the worldline chosen above.
      </PanelHeading>
      <canvas
        ref={rateRef}
        className="block h-[280px] w-full"
        role="img"
        aria-label="Excitation rate of the detector against its energy gap: numerical points on the analytic curve"
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Math.abs(rateNow) < 5e-7 ? '0.000000' : sig(rateNow, 4)} label={`integrated rate at Ω = ${fixed(gap, 2)}`} />
          <DemoStat value={expected === 0 ? '0' : sig(expected, 4)} label={accelerated ? 'Planck formula' : 'exact value'} tone="emerald" />
          <DemoStat value={accelerated ? fixed(temperature, 4) : '0'} label="temperature read by the detector, a/2π" tone="emerald" />
          <DemoStat
            value={accelerated ? fixed((2 * Math.PI * gap) / acceleration, 2) : '—'}
            label="gap in units of that temperature, Ω/T"
          />
        </div>
        <DemoCallout tone={accelerated ? 'amber' : 'cyan'}>
          {accelerated ? (
            <>
              <strong>The accelerated detector finds the vacuum warm.</strong> Its clicks follow (Ω/2π)/(e
              <sup>2πΩ/a</sup> − 1), the spectrum of a body in a bath of radiation at temperature T = a/2π, although
              the field is in the state every inertial observer calls empty. Raise the acceleration and the bath heats
              up in proportion.
            </>
          ) : motion === 'velocity' ? (
            <>
              <strong>Moving at {fixed(Math.abs(velocity), 2)} of the speed of light changes nothing.</strong> The
              integrated rate is zero to six decimal places at every gap. The vacuum looks the same to all inertial
              observers, so speed alone cannot make a detector click.
            </>
          ) : (
            <>
              <strong>An inertial detector in the vacuum never clicks.</strong> There is nothing to absorb: the
              integrated rate is zero to six decimal places at every gap.
            </>
          )}
        </DemoCallout>
        <Legend
          items={[
            { colour: INK.particle, label: 'detector’s worldline, a dot per unit of proper time' },
            { colour: INK.gauge, label: 'light from the chosen event' },
            { colour: INK.open, label: 'horizon', dashed: true },
            { colour: INK.sampled, label: 'rate from numerical integration' },
            { colour: INK.exact, label: 'analytic result' },
          ]}
        />
        <DemoNote>
          Natural units ħ = c = k<sub>B</sub> = 1; a massless scalar field in 3+1 dimensions, with the motion along one
          axis. The rate is per unit proper time and per unit coupling squared, to first order in the coupling: the
          Fourier transform of the vacuum two-point function −1/(4π²[Δt² − Δx²]) along the worldline. The singular
          1/s² part, identical on every worldline, is done exactly; the remainder is integrated by the midpoint rule
          over 100/a of proper time with 5,000 or more points. The result is deterministic and lies within 10⁻⁵ of
          the Planck formula everywhere in this range, which is better than 0.1% wherever the rate is large enough to
          see on the chart.
        </DemoNote>
      </DemoControls>

      <HorizonPairs gap={gap} acceleration={accelerated ? acceleration : null} />
      <UnruhCalculator />
    </DemoFrame>
  );
}
