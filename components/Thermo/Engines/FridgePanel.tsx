'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { ZERO_C } from '@/lib/thermo/constants';
import { idealFridge, idealHeatPump, kitchen, refrigerator } from '@/lib/thermo/cycles';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { flow, useFrames, useRedraw } from './shared';
import { ParticleFridge } from './ParticleFridge';

/** The loop run backwards: heat pumps, refrigerators, and a refrigerator with its door open. */

type Use = 'house' | 'larder' | 'door' | 'particles';

const USES: { value: Use; label: string }[] = [
  { value: 'house', label: 'Heat a house' },
  { value: 'larder', label: 'Cool a larder' },
  { value: 'door', label: 'Fridge with its door open' },
  { value: 'particles', label: 'A refrigerator of particles' },
];

export function FridgePanel() {
  const [use, setUse] = useState<Use>('house');
  return (
    <div>
      <div className="border-b p-3">
        <OptionGroup options={USES} value={use} onValueChange={setUse} aria-label="What the machine is for" />
      </div>
      {(use === 'house' || use === 'larder') && <PumpPanel key={use} use={use} />}
      {use === 'door' && <DoorPanel />}
      {use === 'particles' && <ParticleFridge />}
    </div>
  );
}

function PumpPanel({ use }: { use: 'house' | 'larder' }) {
  const house = use === 'house';
  const [coldC, setColdC] = useState(house ? -5 : 4);
  const [hotC, setHotC] = useState(20);
  const [gap, setGap] = useState(10);
  const [quality, setQuality] = useState(0.5);
  const [tick, redraw] = useRedraw();
  const phase = useRef(0);
  useFrames((dt) => {
    phase.current = (phase.current + dt) % 1000;
    redraw();
  }, true);

  const hot = hotC + ZERO_C;
  const cold = coldC + ZERO_C;
  const real = refrigerator({ hot, cold, gap, quality });
  const ideal = house ? idealHeatPump(hot, cold) : idealFridge(hot, cold);
  const achieved = house ? real.heatPump : real.fridge;

  const flowRef = useCanvas(
    (ctx, width, height) => {
      const mid = height / 2;
      const boxW = Math.min(110, width * 0.27);
      const leftX = 10;
      const rightX = width - 10 - boxW;
      ctx.fillStyle = INK.coldSoft;
      ctx.fillRect(leftX, 34, boxW, height - 68);
      ctx.fillStyle = INK.hotSoft;
      ctx.fillRect(rightX, 34, boxW, height - 68);
      label(ctx, house ? 'outside' : 'larder', leftX + boxW / 2, 50, INK.cold, 'center');
      label(ctx, `${fixed(coldC, 0)} °C`, leftX + boxW / 2, 68, INK.cold, 'center');
      label(ctx, house ? 'inside' : 'kitchen', rightX + boxW / 2, 50, INK.hot, 'center');
      label(ctx, `${fixed(hotC, 0)} °C`, rightX + boxW / 2, 68, INK.hot, 'center');
      const cx = width / 2;
      const r = 26;
      const scale = Math.min(6, 52 / Math.max(1, real.heatPump));
      const p = phase.current;
      flow(ctx, leftX + boxW, mid, cx - r, mid, real.fridge * scale, INK.cold, p);
      flow(ctx, cx + r, mid, rightX, mid, real.heatPump * scale, INK.hot, p);
      flow(ctx, cx, height - 12, cx, mid + r, Math.max(1, scale), INK.work, p);
      disc(ctx, cx, mid, r, '#1e293b');
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, mid, r, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, 'pump', cx, mid, INK.text, 'center');
      label(ctx, '1 J of work', cx + 12, height - 20, INK.work);
      label(ctx, `${fixed(real.fridge, 2)} J`, (leftX + boxW + cx - r) / 2, mid - 34, INK.cold, 'center');
      label(ctx, `${fixed(real.heatPump, 2)} J`, (rightX + cx + r) / 2, mid - 34, INK.hot, 'center');
    },
    [tick, hotC, coldC, gap, quality],
  );

  const loopRef = useCanvas(
    (ctx, width, height) => {
      const lo = real.fluidCold - 14;
      const hi = real.fluidHot + 14;
      const plot = makePlot(width, height, [0, 1], [lo - ZERO_C, hi - ZERO_C], { left: 50, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [], niceTicks(lo - ZERO_C, hi - ZERO_C, 5), { xLabel: 'entropy of the fluid', yLabel: 'temperature (°C)', fmtY: (v) => fixed(v, 0) });
      const box = (a: number, b: number): [number, number][] => [
        [0.2, a - ZERO_C],
        [0.8, a - ZERO_C],
        [0.8, b - ZERO_C],
        [0.2, b - ZERO_C],
        [0.2, a - ZERO_C],
      ];
      ctx.fillStyle = INK.workSoft;
      ctx.fillRect(plot.x(0.2), plot.y(real.fluidHot - ZERO_C), plot.x(0.8) - plot.x(0.2), plot.y(real.fluidCold - ZERO_C) - plot.y(real.fluidHot - ZERO_C));
      drawCurve(ctx, plot, box(cold, hot), INK.exact, 1.75, [6, 4]);
      const path = box(real.fluidCold, real.fluidHot);
      drawCurve(ctx, plot, [path[0], path[1]], INK.cold, 2.5);
      drawCurve(ctx, plot, [path[1], path[2]], INK.text, 2);
      drawCurve(ctx, plot, [path[2], path[3]], INK.hot, 2.5);
      drawCurve(ctx, plot, [path[3], path[4]], INK.text, 2);
      // Anticlockwise: cold side left to right, up, hot side right to left, down.
      const f = ((phase.current / 5) % 1) * 4;
      const k = Math.min(3, Math.floor(f));
      const [a, b] = [path[k], path[k + 1]];
      disc(ctx, plot.x(a[0] + (b[0] - a[0]) * (f - k)), plot.y(a[1] + (b[1] - a[1]) * (f - k)), 6, INK.accent);
      label(ctx, 'heat given out', plot.x(0.5), plot.y(real.fluidHot - ZERO_C) - 9, INK.hot, 'center');
      label(ctx, 'heat taken in', plot.x(0.5), plot.y(real.fluidCold - ZERO_C) + 11, INK.cold, 'center');
      label(ctx, 'work', plot.x(0.5), plot.y((hot + cold) / 2 - ZERO_C), INK.work, 'center');
    },
    [tick, hotC, coldC, gap, quality],
  );

  return (
    <div>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={flowRef} className="h-[240px] w-full" role="img" aria-label={`For each joule of work, ${fixed(real.fridge, 2)} joules leave the cold side and ${fixed(real.heatPump, 2)} reach the hot side`} />
        <canvas ref={loopRef} className="h-[240px] w-full" role="img" aria-label="The fluid’s loop in the temperature–entropy plane, traced anticlockwise, outside the dashed ideal loop" />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label={house ? 'Outside' : 'Larder'}
            value={coldC}
            displayValue={`${fixed(coldC, 0)} °C`}
            min={-25}
            max={12}
            tone="blue"
            onValueChange={setColdC}
          />
          <LabeledSlider
            label={house ? 'Inside' : 'Kitchen'}
            value={hotC}
            displayValue={`${fixed(hotC, 0)} °C`}
            min={15}
            max={35}
            tone="rose"
            onValueChange={setHotC}
          />
          <LabeledSlider
            label="Temperature gap between fluid and air, each side"
            value={gap}
            displayValue={`${fixed(gap, 0)} K`}
            min={0}
            max={20}
            onValueChange={setGap}
          />
          <LabeledSlider
            label="Ideal work ÷ actual work inside the machine"
            value={quality}
            displayValue={`${fixed(100 * quality, 0)}%`}
            min={0.3}
            max={1}
            step={0.01}
            onValueChange={setQuality}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fixed(ideal, 1)} label={house ? 'ideal heat delivered per joule of work, T_h/(T_h − T_c)' : 'ideal heat removed per joule of work, T_c/(T_h − T_c)'} tone="teal" />
          <DemoStat value={fixed(achieved, 1)} label={house ? 'this machine: heat delivered per joule' : 'this machine: heat removed per joule'} />
          <DemoStat value={`${fixed(real.fluidCold - ZERO_C, 0)} and ${fixed(real.fluidHot - ZERO_C, 0)} °C`} label="the fluid’s own cold and hot temperatures" />
        </div>
        <DemoCallout>
          {gap === 0 && quality === 1
            ? 'With no gaps and a perfect machine you reach the ideal, but with no temperature difference no heat would flow into or out of the fluid: an ideal heat pump is infinitely slow or infinitely large.'
            : house
              ? `Each joule of electricity brings ${fixed(real.heatPump, 1)} J of heat indoors, ${fixed(real.fridge, 1)} J of it taken from the cold air outside. Nothing is created: the rest is heat that was already there, pushed uphill. An electric heater gives 1 J.`
              : `Each joule of electricity lifts ${fixed(real.fridge, 1)} J out of the larder, and the kitchen receives that and the joule as well. The smaller the difference in temperature, the less work it takes.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            ideal loop between the two air temperatures
          </Key>
          <Key colour={INK.cold}>heat taken in, cold</Key>
          <Key colour={INK.hot}>heat given out, hot</Key>
          <Key colour={INK.work}>work put in</Key>
        </Legend>
        <DemoNote>
          The fluid must be colder than the cold air to take heat in, and hotter than the hot air to give it out, so its loop is taller
          than the ideal one, and the machine’s own losses come on top. With the starting settings a house at 20 °C on a day at −5 °C has an
          ideal figure of 11.7 and this model gives 3.9; real heat pumps manage roughly 3 to 4. The loop is drawn as a Carnot cycle for simplicity.
        </DemoNote>
      </DemoControls>
    </div>
  );
}

const LEAK = 60; // W through the walls of a closed refrigerator

function DoorPanel() {
  const [open, setOpen] = useState(true);
  const [motor, setMotor] = useState(120);
  const [cop, setCop] = useState(2);
  const [tick, redraw] = useRedraw();
  const phase = useRef(0);
  useFrames((dt) => {
    phase.current = (phase.current + dt) % 1000;
    redraw();
  }, true);
  const k = kitchen(motor, cop, LEAK, open);

  const ref = useCanvas(
    (ctx, width, height) => {
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 14, width - 28, height - 28);
      label(ctx, 'kitchen', 26, 30, INK.dim);
      const w = Math.min(130, width * 0.32);
      const x = (width - w) / 2;
      const y = 56;
      const h = height - 96;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      if (!open) ctx.lineTo(x, y);
      else {
        ctx.moveTo(x, y);
        ctx.lineTo(x - w * 0.35, y + 18);
        ctx.lineTo(x - w * 0.35, y + h + 14);
        ctx.lineTo(x, y + h);
      }
      ctx.stroke();
      const size = (q: number) => clamp(q * 0.1, 2, 44);
      const p = phase.current;
      const mid = y + h * 0.4;
      flow(ctx, 30, mid, x + 8, mid, size(k.fromRoom), INK.cold, p);
      flow(ctx, x + w, mid, width - 24, mid, size(k.toRoom), INK.hot, p);
      flow(ctx, width / 2, height - 18, width / 2, y + h - 12, size(k.power), INK.work, p);
      label(ctx, `${fixed(k.fromRoom, 0)} W`, (30 + x) / 2, mid - 32, INK.cold, 'center');
      label(ctx, `${fixed(k.toRoom, 0)} W`, (x + w + width - 24) / 2, mid - 32, INK.hot, 'center');
      label(ctx, `${fixed(k.power, 0)} W from the wall socket`, width / 2 + 14, height - 26, INK.work);
      label(ctx, open ? 'door open' : 'door shut', x + w / 2, y + 16, INK.text, 'center');
    },
    [tick, open, motor, cop],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[260px] w-full" role="img" aria-label={`A refrigerator in a kitchen: ${fixed(k.fromRoom, 0)} watts taken from the room, ${fixed(k.toRoom, 0)} watts given back`} />
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'open', label: 'Door open' },
            { value: 'shut', label: 'Door shut' },
          ]}
          value={open ? 'open' : 'shut'}
          onValueChange={(v) => setOpen(v === 'open')}
          aria-label="Refrigerator door"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Motor power while running" value={motor} displayValue={`${motor} W`} min={50} max={250} step={10} tone="amber" onValueChange={setMotor} />
          <LabeledSlider label="Heat lifted per joule of work" value={cop} displayValue={fixed(cop, 1)} min={1} max={5} step={0.1} tone="blue" onValueChange={setCop} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(k.fromRoom, 0)} W`} label={open ? 'taken from the kitchen through the open door' : 'leaking in through the walls'} tone="blue" />
          <DemoStat value={`${fixed(k.toRoom, 0)} W`} label="given back by the coils at the rear" tone="rose" />
          <DemoStat value={`+${fixed(k.toRoom - k.fromRoom, 0)} W`} label="net heating of the kitchen" />
          <DemoStat value={`${fixed(100 * k.duty, 0)}%`} label="of the time the motor runs" tone="amber" />
        </div>
        <DemoCallout>
          {open
            ? 'Whatever the open fridge takes from the kitchen it gives straight back, together with every joule of electricity it used. The kitchen warms exactly as if you had left on an electric heater of the motor’s power.'
            : 'Shut, it does the same thing more gently: it runs only long enough to pump out the heat that leaks in, so the kitchen is warmed by a smaller average power.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.cold}>heat out of the room</Key>
          <Key colour={INK.hot}>heat into the room</Key>
          <Key colour={INK.work}>electrical work</Key>
        </Legend>
        <DemoNote>
          Average powers once things have settled down. Illustrative figures: {LEAK} W leaks through the shut walls, and the open fridge is taken never
          to get cold enough for its motor to stop, with the heat lifted per joule unchanged.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
