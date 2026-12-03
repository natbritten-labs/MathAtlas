'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_STANDARD, WATER_C, paddleRise } from '@/lib/thermo/first-law';
import { INK, heatColour, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { line, useRedraw } from './shared';

/** Joule's experiment: a weight falls, a paddle stirs water, and the water warms by mgh divided by its heat capacity. */

const FALL = 2.6; // seconds on screen
const START = 20; // °C
const LIMIT = 75; // °C of warming after which the water is changed

export function PaddlePanel() {
  const [weight, setWeight] = useState(10);
  const [height, setHeight] = useState(42.7);
  const [water, setWater] = useState(1);
  const [tick, redraw] = useRedraw();
  // Warming already banked, and the fall in progress (0 to 1).
  const sim = useRef({ rise: 0, work: 0, falls: 0, progress: 0, falling: true, turn: 0 });
  const s = sim.current;

  const rise = paddleRise(weight, height, water);
  const work = weight * G_STANDARD * height;
  const full = s.rise + rise > LIMIT;

  const advance = (dt: number) => {
    const g = sim.current;
    if (!g.falling) return;
    g.progress = Math.min(1, g.progress + dt / FALL);
    g.turn += dt * 5;
    if (g.progress >= 1) {
      g.rise += rise;
      g.work += work;
      g.falls++;
      g.progress = 0;
      g.falling = false;
    }
    redraw();
  };
  useAnimationLoop(advance, true);

  const fresh = () => {
    sim.current = { rise: 0, work: 0, falls: 0, progress: 0, falling: false, turn: s.turn };
    redraw();
  };
  const change = (set: (v: number) => void) => (v: number) => {
    set(v);
    fresh();
  };

  const nowRise = s.rise + rise * s.progress;
  const nowWork = s.work + work * s.progress;
  const landed = !s.falling && s.falls > 0;

  const ref = useCanvas(
    (ctx, width, h) => {
      const compact = width < 480;
      const tankW = compact ? 120 : 170;
      const tankLeft = compact ? 20 : width * 0.16;
      const tankTop = 100;
      const bottom = h - 26;
      const cx = tankLeft + tankW / 2;
      const level = tankTop + 16 + (1 - water / 5) * 60;
      ctx.fillStyle = heatColour(0.15 + 0.7 * Math.min(1, (START + nowRise) / 100));
      ctx.globalAlpha = 0.5;
      ctx.fillRect(tankLeft, level, tankW, bottom - level);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tankLeft - 3, tankTop);
      ctx.lineTo(tankLeft - 3, bottom + 3);
      ctx.lineTo(tankLeft + tankW + 3, bottom + 3);
      ctx.lineTo(tankLeft + tankW + 3, tankTop);
      ctx.stroke();
      // Paddle: blades seen edge-on as the axle turns.
      line(ctx, cx, 40, cx, bottom - 14, INK.text, 3);
      for (const [y, phase] of [[level + 0.3 * (bottom - level), 0], [level + 0.7 * (bottom - level), 0.8]]) {
        for (let k = 0; k < 3; k++) {
          const reach = Math.cos(s.turn + phase + (k * Math.PI) / 3) * tankW * 0.4;
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = INK.measured;
          ctx.fillRect(Math.min(cx, cx + reach), y - 9, Math.abs(reach), 18);
          ctx.globalAlpha = 1;
        }
      }
      ctx.fillStyle = INK.work;
      ctx.fillRect(cx - 18, 34, 36, 16);
      // Cord over a pulley to the weight.
      const px = width - (compact ? 92 : width * 0.2);
      line(ctx, cx + 18, 40, px, 40, INK.work, 1.5);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, 50, 10, 0, 2 * Math.PI);
      ctx.stroke();
      const topY = 74;
      const size = 20 + 4 * Math.sqrt(weight);
      const lowY = bottom - size;
      const y = topY + (lowY - topY) * (s.falling ? s.progress : landed ? 1 : 0);
      line(ctx, px + 10, 50, px + 10, y, INK.work, 1.5);
      ctx.fillStyle = INK.work;
      ctx.fillRect(px + 10 - size / 2, y, size, size);
      label(ctx, `${fixed(weight, 0)} kg`, px + 10, y + size / 2, INK.text, 'center');
      // The fall, with its height.
      const rx = px + 10 + size / 2 + 12;
      line(ctx, rx, topY, rx, lowY, INK.muted, 1, [3, 3]);
      label(ctx, `${fixed(height, 1)} m`, rx + 4, (topY + lowY) / 2, INK.dim, 'left');
      // Thermometer.
      const tx = tankLeft + tankW + (compact ? 24 : 60);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tx, tankTop, 10, bottom - tankTop - 10);
      const scale = Math.max(2, Math.ceil((s.rise + rise) / 2) * 2);
      const fill = (bottom - tankTop - 12) * Math.min(1, nowRise / scale);
      ctx.fillStyle = INK.hot;
      ctx.fillRect(tx + 1, bottom - 11 - fill, 8, fill);
      label(ctx, `+${fixed(scale, 0)} °C`, tx + 14, tankTop + 6, INK.dim);
      label(ctx, `+${fixed(nowRise, nowRise < 1 ? 3 : 2)} °C`, tx + 14, bottom - 14 - fill, INK.hot);
    },
    [tick, weight, height, water],
  );

  return (
    <>
      <canvas
        ref={ref}
        className="h-[320px] w-full"
        role="img"
        aria-label={`A ${weight} kilogram weight falls ${fixed(height, 1)} metres, turning a paddle in ${fixed(water, 1)} kilograms of water, which has warmed by ${fixed(nowRise, 3)} degrees`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={s.falling || full}
            onClick={() => {
              s.falling = true;
              s.progress = 0;
              redraw();
            }}
          >
            {full ? 'Too hot to go on: change the water' : s.falls === 0 ? 'Let it fall' : 'Wind it up and let it fall again'}
          </ActionButton>
          <ActionButton onClick={fresh}>Fresh water at 20 °C</ActionButton>
          <ActionButton
            onClick={() => {
              setWeight(10);
              setHeight(42.7);
              setWater(1);
              fresh();
              sim.current.falling = true;
            }}
          >
            One kilogram, one degree
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Weight" value={weight} displayValue={`${fixed(weight, 0)} kg`} min={1} max={50} step={1} onValueChange={change(setWeight)} />
          <LabeledSlider label="Height of the fall" value={height} displayValue={`${fixed(height, 1)} m`} min={0.5} max={50} step={0.1} onValueChange={change(setHeight)} />
          <LabeledSlider label="Water" value={water} displayValue={`${fixed(water, 1)} kg`} min={0.1} max={5} step={0.1} onValueChange={change(setWater)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(nowWork, 0)} J`} label={`work done by the weight, mgh (${s.falls} ${s.falls === 1 ? 'fall' : 'falls'} complete)`} tone="amber" />
          <DemoStat value={`${fixed(nowRise, 3)} °C`} label="the water has warmed by" tone="rose" />
          <DemoStat value={`${fixed(WATER_C, 0)} J`} label="warms 1 kg of water by 1 °C" tone="teal" />
          <DemoStat value={`${fixed(nowWork / 100, 1)} s`} label="a 100 W heater would take this long to do the same" />
        </div>
        <DemoCallout>
          No flame, no heat at all: only work, and the water warms just as if it had been heated. One degree for one kilogram takes a 10 kg weight falling 42.7 m, the height of a fourteen-storey
          building. Once the water is warm nothing in it can tell you whether it was stirred or heated.
        </DemoCallout>
        <Legend>
          <Key colour={INK.work}>work</Key>
          <Key colour={INK.hot}>rise in temperature</Key>
        </Legend>
        <DemoNote>
          Calculated, not simulated: the rise is mgh divided by 4184 J/°C for each kilogram. All the energy is taken to reach the water: no friction in the pulley, no heat lost, no heat in the paddle, and the weight
          comes down slowly enough to land with hardly any speed. Joule had to correct for all of these, and wound the weights up and let them fall twenty times to get a rise of about half a degree Fahrenheit.
        </DemoNote>
      </DemoControls>
    </>
  );
}
