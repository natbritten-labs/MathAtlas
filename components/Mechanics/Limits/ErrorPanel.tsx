'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  ELECTRON_MASS,
  LIGHT,
  PROTON_MASS,
  acceleratedSpeed,
  betaFromMomentum,
  gammaFromMomentum,
  gammaMinusOne,
  kineticError,
  momentumError,
  momentumFromBeta,
  momentumFromEnergy,
  speedAtError,
} from '@/lib/mechanics/limits';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, handle, plotCurve } from '../Action/shared';
import { errorText, power, speedText, verticalAt } from './shared';

/** Newton's error in momentum and kinetic energy at any speed, with landmarks from a car to the LHC. */

const at = (v: number) => momentumFromBeta(v / LIGHT);

interface Landmark {
  id: string;
  name: string;
  x: number;
  text: string;
}

const LANDMARKS: Landmark[] = [
  { id: 'car', name: 'Car', x: at(30), text: 'A car at 30 m/s. Newton’s kinetic energy is wrong by less than one part in a hundred million million.' },
  { id: 'bullet', name: 'Rifle bullet', x: at(900), text: 'A rifle bullet at 900 m/s. Still nothing any instrument could find.' },
  { id: 'iss', name: 'Space Station', x: at(7667), text: 'The International Space Station at 7.67 km/s: off by about 5 parts in ten billion.' },
  { id: 'parker', name: 'Parker Probe', x: at(192_200), text: 'The Parker Solar Probe at its record of about 192 km/s: off by about 3 parts in ten million. This is the fastest machine people have flown.' },
  {
    id: 'tv',
    name: 'TV-tube electron',
    x: at(acceleratedSpeed(ELECTRON_MASS, 25_000)),
    text: 'An electron in an old television tube, accelerated through 25,000 volts. Newton’s kinetic energy is already 7% short.',
  },
  {
    id: 'lhc',
    name: 'LHC proton',
    x: momentumFromEnergy(6.8e12, PROTON_MASS),
    text: 'A proton in the Large Hadron Collider at 6.8 TeV. Newton’s ½mv² accounts for less than a hundredth of one per cent of its energy.',
  },
];

const X0 = -9;
const X1 = 5;
const Y0 = -18;

export function ErrorPanel() {
  const [logX, setLogX] = useState(Math.log10(LANDMARKS[4].x));
  const dragging = useRef(false);
  const x = 10 ** logX;
  const beta = betaFromMomentum(x);
  const chosen = LANDMARKS.find((l) => Math.abs(Math.log10(l.x) - logX) < 0.006);
  const onePercentEnergy = speedAtError('kinetic', 0.01);
  const onePercentMomentum = speedAtError('momentum', 0.01);

  const linearPlot = (width: number, height: number) =>
    makePlot(width, height, [0, 1.08], [0, 3], { left: 50, right: 12, top: 12, bottom: 38 });
  const logPlot = (width: number, height: number) =>
    makePlot(width, height, [X0, X1], [Y0, 1], { left: 62, right: 14, top: 12, bottom: 38 });

  const curvesRef = useCanvas(
    (ctx, width, height) => {
      const plot = linearPlot(width, height);
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, 1, 2, 3], {
        xLabel: 'speed, v/c',
        yLabel: 'p/mc and E/mc^2',
        fmtX: (v) => (v === 1 ? 'c' : String(v)),
      });
      const curve = (f: (b: number) => number, end = 1.08): [number, number][] =>
        Array.from({ length: 201 }, (_, i): [number, number] => {
          const b = (end * i) / 200;
          return [b, f(b)];
        });
      verticalAt(ctx, plot, 1, '#fde68a', [2, 3], 1.5);
      plotCurve(ctx, plot, curve((b) => b), INK.momentum, 1.75, [7, 5]);
      plotCurve(ctx, plot, curve((b) => b * b * 0.5), INK.kinetic, 1.75, [7, 5]);
      plotCurve(ctx, plot, curve((b) => momentumFromBeta(b), 0.9999), INK.momentum, 2.5);
      plotCurve(ctx, plot, curve((b) => gammaMinusOne(momentumFromBeta(b)), 0.9999), INK.kinetic, 2.5);
      verticalAt(ctx, plot, beta, INK.velocity, [], 1.5);
      const dots: [number, string][] = [
        [x, INK.momentum],
        [gammaMinusOne(x), INK.kinetic],
        [beta, INK.momentum],
        [beta * beta * 0.5, INK.kinetic],
      ];
      for (const [y, colour] of dots) if (y < 3) disc(ctx, plot.x(beta), plot.y(y), 4, colour);
    },
    [logX],
  );

  const errorRef = useCanvas(
    (ctx, width, height) => {
      const plot = logPlot(width, height);
      drawAxes(ctx, plot, [-9, -6, -3, 0, 3], [-16, -12, -8, -4, 0], {
        xLabel: 'speed (each step across is 1000 times the momentum)',
        yLabel: 'Newton is off by',
        fmtX: (v) => (width < 480 ? { '-9': '0.3 m/s', '-6': '', '-3': '0.001 c', '0': '', '3': '' }[String(v)] ?? '' : speedText(10 ** v)),
        fmtY: power,
      });
      const curve = (f: (v: number) => number): [number, number][] =>
        Array.from({ length: 281 }, (_, i): [number, number] => {
          const u = X0 + ((X1 - X0) * i) / 280;
          return [u, Math.log10(f(10 ** u))];
        });
      plotCurve(ctx, plot, curve(momentumError), INK.momentum, 2);
      plotCurve(ctx, plot, curve(kineticError), INK.kinetic, 2.5);
      const mark = Math.log10(momentumFromBeta(onePercentEnergy));
      verticalAt(ctx, plot, mark, INK.muted);
      label(ctx, '1%', plot.x(mark) + 4, plot.top + plot.height - 12, INK.dim);
      LANDMARKS.forEach((l) => {
        const u = Math.log10(l.x);
        const y = Math.log10(kineticError(l.x));
        const fast = u > -1.5;
        disc(ctx, plot.x(u), plot.y(y), 4, INK.text);
        label(ctx, l.name, plot.x(u) + (fast ? (l.id === 'lhc' ? 12 : -8) : 8), plot.y(y) + (fast ? (l.id === 'lhc' ? 16 : -10) : 10), INK.text, fast ? 'right' : 'left');
      });
      verticalAt(ctx, plot, logX, INK.velocity, [], 1.5);
      handle(ctx, plot.x(logX), plot.y(Math.max(Y0, Math.log10(kineticError(x)))), INK.velocity, 7);
    },
    [logX],
  );

  const dragLog = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { clientWidth, clientHeight } = e.currentTarget;
    const u = logPlot(clientWidth, clientHeight).xInv(pointerPos(e)[0]);
    const clamped = Math.max(X0, Math.min(X1, u));
    const near = LANDMARKS.find((l) => Math.abs(Math.log10(l.x) - clamped) < 0.12);
    setLogX(near ? Math.log10(near.x) : clamped);
  };
  const dragLinear = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { clientWidth, clientHeight } = e.currentTarget;
    const b = linearPlot(clientWidth, clientHeight).xInv(pointerPos(e)[0]);
    setLogX(Math.log10(momentumFromBeta(Math.max(0.01, Math.min(0.995, b)))));
  };
  const handlers = (drag: (e: React.PointerEvent<HTMLCanvasElement>) => void) => ({
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragging.current = true;
      drag(e);
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (dragging.current) drag(e);
    },
    onPointerUp: () => {
      dragging.current = false;
    },
    onPointerCancel: () => {
      dragging.current = false;
    },
  });

  return (
    <div>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={curvesRef}
          className="h-[300px] w-full cursor-ew-resize touch-none"
          role="img"
          aria-label="Momentum and kinetic energy against speed for Newton and Einstein. Drag across to change the speed."
          {...handlers(dragLinear)}
        />
        <canvas
          ref={errorRef}
          className="h-[300px] w-full cursor-ew-resize touch-none"
          role="img"
          aria-label="Newton’s fractional error against speed, on logarithmic scales, with landmarks. Drag across to change the speed."
          {...handlers(dragLog)}
        />
      </div>
      <DemoControls>
        <OptionGroup
          options={LANDMARKS.map((l) => ({ value: l.id, label: l.name }))}
          value={chosen?.id ?? ''}
          onValueChange={(id: string) => {
            const l = LANDMARKS.find((m) => m.id === id);
            if (l) setLogX(Math.log10(l.x));
          }}
          aria-label="Landmark speeds"
        />
        <LabeledSlider label="Speed" value={logX} displayValue={speedText(x)} min={X0} max={X1} step={0.01} onValueChange={setLogX} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={speedText(x)} label="speed v" tone="blue" />
          <DemoStat value={x > 1e-3 ? (x > 100 ? fixed(gammaFromMomentum(x), 0) : fixed(gammaFromMomentum(x), 6)) : `1 + ${sig(gammaMinusOne(x), 2)}`} label="γ = 1/√(1 − v²/c²)" tone="orange" />
          <DemoStat value={errorText(kineticError(x))} label={`Newton’s ½mv² falls short by${kineticError(x) < 0.0005 ? ' the fraction' : ''}`} tone="amber" />
          <DemoStat value={errorText(momentumError(x))} label={`Newton’s mv falls short by${momentumError(x) < 0.0005 ? ' the fraction' : ''}`} tone="fuchsia" />
        </div>
        <DemoCallout>
          {chosen
            ? chosen.text
            : beta < 0.01
              ? 'Too slow to matter. The error is about ¾ of v²/c², so ten times the speed means a hundred times the error.'
              : beta < onePercentEnergy
                ? 'The error is now within reach of careful experiments, though still under 1%.'
                : 'Newton is visibly wrong. Near c every further gain in energy buys almost no speed: the true curves climb without limit.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.momentum}>momentum (Einstein)</Key>
          <Key colour={INK.kinetic}>kinetic energy (Einstein)</Key>
          <Key colour={INK.momentum} dashed>mv (Newton)</Key>
          <Key colour={INK.kinetic} dashed>½mv² (Newton)</Key>
        </Legend>
        <DemoNote>
          Momentum is in units of mc and energy in units of mc². The kinetic energy passes 1% error at {fixed(onePercentEnergy, 3)} c and the
          momentum at {fixed(onePercentMomentum, 3)} c. In the chart of errors both axes go up by factors: equal steps multiply. The bullet’s speed is
          typical; the others are sourced in The Map of Mechanics below or computed.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
