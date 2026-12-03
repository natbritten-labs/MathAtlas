'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { rk4Step } from '@/lib/mechanics/integrators';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { areal, ellipseFromFradkin, fradkin, springsDerivative } from '@/lib/mechanics/noether';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, drawStrip, line, strokePath, toX, toY, useRedraw } from './shared';

/**
 * A 1 kg mass held by two springs, one along each axis. With equal springs the
 * orbit is a closed ellipse and the Fradkin tensor is constant; with unequal
 * ones the two energies survive but the cross term does not. RK4.
 */

const K = 4; // N/m
const H = 1 / 400; // s
const REACH = 1.6; // m
const ARROW = 0.25; // m of arrow per m/s
const MAX_TRAIL = 5000;
const WINDOW = 400; // samples in the strip charts
const START = [1.1, 0.25, -0.3, 1.3];

interface Sim {
  y: number[];
  y0: number[];
  t: number;
  steps: number;
  trail: Vec2[];
  ex: number[];
  ey: number[];
  cross: number[];
  l: number[];
}

function begin(y: number[]): Sim {
  return { y, y0: y, t: 0, steps: 0, trail: [vec2(y[0], y[1])], ex: [], ey: [], cross: [], l: [] };
}

const PRESETS = [
  { value: 1, label: 'equal springs' },
  { value: 1.05, label: '5% stiffer in y' },
  { value: 2, label: 'twice as stiff' },
  { value: 4, label: 'four times as stiff' },
];

export function OscillatorPanel() {
  const [ratio, setRatio] = useState(1);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [tick, redraw] = useRedraw();
  const sim = useRef<Sim>(begin(START));
  const owed = useRef(0);
  const drag = useRef<'place' | 'velocity' | null>(null);

  const ky = K * ratio;
  const equal = ratio === 1;

  const restart = (y: number[] = sim.current.y0) => {
    sim.current = begin(y);
    redraw();
  };

  const advance = (seconds: number) => {
    const s = sim.current;
    const f = springsDerivative(K, ky);
    owed.current += seconds / H;
    let steps = Math.floor(owed.current);
    owed.current -= steps;
    while (steps-- > 0) {
      s.y = rk4Step(f, s.t, s.y, H);
      s.t += H;
      if (++s.steps % 4 === 0) {
        s.trail.push(vec2(s.y[0], s.y[1]));
        if (s.trail.length > MAX_TRAIL) s.trail.shift();
      }
      if (s.steps % 12 === 0) {
        const T = fradkin(K, ky, s.y);
        for (const [list, value] of [
          [s.ex, T.xx],
          [s.ey, T.yy],
          [s.cross, T.xy],
          [s.l, areal(s.y)],
        ] as [number[], number][]) {
          list.push(value);
          if (list.length > WINDOW) list.shift();
        }
      }
    }
    redraw();
  };

  useAnimationLoop((dt) => advance(dt * rate * 1.2), running);

  const s = sim.current;
  const T = fradkin(K, ky, s.y);
  const T0 = fradkin(K, ky, s.y0);
  const boxX = Math.sqrt((2 * T0.xx) / K);
  const boxY = Math.sqrt((2 * T0.yy) / ky);
  const shape = ellipseFromFradkin(T, K);

  const makeView = (width: number, height: number) => ({ cx: width / 2, cy: height / 2, scale: Math.min(width, height) / 2 / REACH });

  const tableRef = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height);
      const sim_ = sim.current;
      line(ctx, 0, view.cy, width, view.cy, INK.grid);
      line(ctx, view.cx, 0, view.cx, height, INK.grid);
      ctx.save();
      ctx.strokeStyle = INK.exact;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(view.cx - boxX * view.scale, view.cy - boxY * view.scale, 2 * boxX * view.scale, 2 * boxY * view.scale);
      ctx.restore();
      strokePath(ctx, view, sim_.trail, 'rgba(251, 146, 60, 0.5)', 1.25);
      if (equal) {
        for (const [len, angle] of [
          [shape.a, shape.angle],
          [shape.b, shape.angle + Math.PI / 2],
        ]) {
          const dx = len * Math.cos(angle) * view.scale;
          const dy = len * Math.sin(angle) * view.scale;
          line(ctx, view.cx - dx, view.cy + dy, view.cx + dx, view.cy - dy, INK.conserved, 2.5);
        }
      }
      disc(ctx, view.cx, view.cy, 4, INK.text);
      const p = vec2(sim_.y[0], sim_.y[1]);
      const px = toX(view, p);
      const py = toY(view, p);
      arrow(ctx, px, py, -K * p.x * 0.09 * view.scale, 0, INK.force, 2);
      arrow(ctx, px, py, 0, ky * p.y * 0.09 * view.scale, INK.force, 2);
      arrow(ctx, px, py, sim_.y[2] * ARROW * view.scale, -sim_.y[3] * ARROW * view.scale, INK.velocity, 2.5);
      disc(ctx, px, py, 9, INK.body);
      label(ctx, 'drag the mass, or the tip of the blue arrow', 10, height - 12, INK.dim);
      label(ctx, `${fixed(sim_.t, 1)} s`, 10, 14, INK.text);
    },
    [tick, ratio],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const sim_ = sim.current;
      const gap = 8;
      const h = (height - 30 - 3 * gap) / 4;
      const strips = [
        { name: 'energy of the x motion', unit: 'J', values: sim_.ex, colour: INK.conserved, halfRange: 0.8 },
        { name: 'energy of the y motion', unit: 'J', values: sim_.ey, colour: INK.conserved, halfRange: 0.8 },
        { name: 'cross term', unit: 'J', values: sim_.cross, colour: equal ? INK.conserved : INK.momentum, halfRange: 0.8 },
        { name: 'angular momentum', unit: 'kg m²/s', values: sim_.l, colour: equal ? INK.conserved : INK.momentum, halfRange: 0.8 },
      ];
      strips.forEach((strip, i) => drawStrip(ctx, 12, 8 + i * (h + gap), width - 24, h, strip, 1));
      label(ctx, `the last ${fixed(Math.min(sim_.t, WINDOW * 12 * H), 0)} s`, width - 12, height - 10, INK.dim, 'right');
    },
    [tick, ratio],
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = makeView(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [mx, my] = pointerPos(e);
    const { y } = sim.current;
    const tip = vec2(y[0] + y[2] * ARROW, y[1] + y[3] * ARROW);
    const body = Math.hypot(mx - toX(view, vec2(y[0], y[1])), my - toY(view, vec2(y[0], y[1])));
    const toTip = Math.hypot(mx - toX(view, tip), my - toY(view, tip));
    if (Math.min(body, toTip) > 34) return;
    drag.current = toTip < body ? 'velocity' : 'place';
    setRunning(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return;
    const view = makeView(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [mx, my] = pointerPos(e);
    const x = (mx - view.cx) / view.scale;
    const yy = (view.cy - my) / view.scale;
    const y = sim.current.y.slice();
    if (drag.current === 'place') {
      y[0] = clamp(x, -1.2, 1.2);
      y[1] = clamp(yy, -1.2, 1.2);
    } else {
      y[2] = clamp((x - y[0]) / ARROW, -2, 2);
      y[3] = clamp((yy - y[1]) / ARROW, -2, 2);
    }
    restart(y);
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    setRunning(true);
  };

  const change = (r: number) => {
    setRatio(r);
    restart();
  };

  return (
    <>
      <div style={{ background: INK.background }} className="grid md:grid-cols-2">
        <canvas
          ref={tableRef}
          className="h-[360px] w-full touch-none cursor-crosshair"
          role="img"
          aria-label="A mass moving under two springs at right angles, with the rectangle it cannot leave and, for equal springs, the axes of its ellipse. Drag the mass or its velocity arrow."
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <canvas
          ref={stripRef}
          className="h-[360px] w-full"
          role="img"
          aria-label="Charts of the energies of the two motions, the cross term and the angular momentum"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={PRESETS} value={ratio} onValueChange={change} aria-label="How stiff the y spring is compared with the x spring" />
        </div>
        <LabeledSlider
          label="Stiffness of the y spring ÷ stiffness of the x spring"
          value={ratio}
          displayValue={fixed(ratio, 2)}
          min={0.5}
          max={4}
          step={0.01}
          onValueChange={change}
        />
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.05)} rate={rate} onRate={setRate}>
          <ActionButton
            onClick={() => {
              setRatio(1);
              restart(START);
              setRunning(true);
            }}
          >
            Reset
          </ActionButton>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(T.xx, 5)} J`} label={`energy of the x motion (at the start ${fixed(T0.xx, 5)})`} tone="emerald" />
          <DemoStat value={`${fixed(T.yy, 5)} J`} label={`energy of the y motion (at the start ${fixed(T0.yy, 5)})`} tone="emerald" />
          <DemoStat value={`${fixed(T.xy, 5)} J`} label={`cross term (at the start ${fixed(T0.xy, 5)})`} tone={equal ? 'emerald' : 'rose'} />
          <DemoStat
            value={equal ? `${fixed(shape.a, 4)} × ${fixed(shape.b, 4)} m` : 'no fixed axes'}
            label="half-axes of the ellipse, from the three numbers on the left"
            tone="teal"
          />
        </div>
        <DemoCallout>
          {equal
            ? 'Each direction keeps its own energy, as two separate springs must. The surprise is the third constant, the cross term: it fixes how the two motions keep step, and the three together are enough to draw the ellipse’s axes (green) at any instant. Make one spring slightly stiffer.'
            : ratio === 4
              ? 'Four times the stiffness means exactly twice the frequency, so the curve closes after all, but it is no ellipse. The cross term is not constant.'
              : 'The two energies still hold, so the mass never leaves the dashed rectangle. But the motions drift out of step, the cross term and the angular momentum change, and the curve wanders over the rectangle (a Lissajous figure). It closes only if the ratio of frequencies, the square root of the stiffness ratio, is a fraction.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>mass and its path</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>the pulls of the two springs</Key>
          <Key colour={INK.conserved}>conserved; axes of the ellipse</Key>
          <Key colour={INK.exact} dashed>
            as far as the two energies allow
          </Key>
        </Legend>
        <DemoNote>
          A 1 kg mass without friction, an x spring of {K} N/m, and ideal springs that pull only along their own axis. The cross term is ½p
          <sub>x</sub>p<sub>y</sub>/m + ½√(k<sub>x</sub>k<sub>y</sub>) xy. Stepped with RK4 at 1/400 s.
        </DemoNote>
      </DemoControls>
    </>
  );
}
