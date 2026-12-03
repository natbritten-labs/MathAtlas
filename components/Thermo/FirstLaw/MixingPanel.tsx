'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { SUBSTANCES, WATER_C, mixedTemperature, mixingTemperatures, type Body } from '@/lib/thermo/first-law';
import { INK, arrow, drawAxes, drawCurve, heatColour, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { signed, useRedraw } from './shared';

/** A calorimeter: a hot or cold body dropped into a cup of water, heat lost by one equal to heat gained by the other. */

const CONDUCTANCE = 40; // W/K
const SECONDS = 5; // on screen, for the temperatures to meet

export function MixingPanel() {
  const [id, setId] = useState('copper');
  const [mass, setMass] = useState(0.5);
  const [hot, setHot] = useState(90);
  const [water, setWater] = useState(0.5);
  const [cool, setCool] = useState(20);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const clock = useRef(0);

  const substance = SUBSTANCES.find((x) => x.id === id)!;
  const a: Body = { mass, c: substance.c, celsius: hot };
  const b: Body = { mass: water, c: WATER_C, celsius: cool };
  const final = mixedTemperature(a, b);
  const ca = a.mass * a.c;
  const cb = b.mass * b.c;
  const tau = 1 / (CONDUCTANCE * (1 / ca + 1 / cb));
  const seconds = (s: number) => (s / SECONDS) * 6 * tau;

  const advance = (dt: number) => {
    clock.current = Math.min(SECONDS + 1, clock.current + dt);
    redraw();
  };
  useAnimationLoop(advance, running);
  const restart = () => {
    clock.current = 0;
    setRunning(true);
    redraw();
  };
  const change = (set: (v: number) => void) => (v: number) => {
    set(v);
    restart();
  };

  const [ta, tb] = mixingTemperatures(a, b, CONDUCTANCE, seconds(Math.min(SECONDS, clock.current)));
  const given = ca * (a.celsius - ta);
  const taken = cb * (tb - b.celsius);

  const cupRef = useCanvas(
    (ctx, width, height) => {
      const cw = Math.min(190, width - 70);
      const left = (width - cw) / 2;
      const bottom = height - 22;
      const deep = (height - 60) * (0.35 + 0.55 * water);
      ctx.fillStyle = heatColour(0.1 + 0.75 * (tb / 100));
      ctx.globalAlpha = 0.5;
      ctx.fillRect(left, bottom - deep, cw, deep);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(left - 4, 22);
      ctx.lineTo(left - 4, bottom + 4);
      ctx.lineTo(left + cw + 4, bottom + 4);
      ctx.lineTo(left + cw + 4, 22);
      ctx.stroke();
      const side = 26 + 46 * Math.cbrt(mass / (id === 'water' || id === 'aluminium' ? 1 : 2));
      const x = left + (cw - side) / 2;
      const y = bottom - side - 4;
      ctx.fillStyle = heatColour(0.1 + 0.75 * (ta / 100));
      ctx.fillRect(x, y, side, side);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, side, side);
      label(ctx, `${fixed(ta, 1)} °C`, x + side / 2, y + side / 2, INK.text, 'center');
      label(ctx, `water ${fixed(tb, 1)} °C`, width / 2, Math.min(y - 12, bottom - deep + 14), INK.text, 'center');
      const flow = (ta - tb) / 100;
      const direction = Math.sign(flow);
      if (Math.abs(flow) > 0.005) {
        const l = 10 + 46 * Math.abs(flow);
        arrow(ctx, direction > 0 ? x + side + 2 : x + side + 2 + l, y + side / 2, direction * l, 0, INK.hot, 3);
        arrow(ctx, direction > 0 ? x - 2 : x - 2 - l, y + side / 2, -direction * l, 0, INK.hot, 3);
      }
      label(ctx, 'insulated cup', width / 2, 10, INK.dim, 'center');
    },
    [tick, id, mass, hot, water, cool],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const end = seconds(SECONDS);
      const plot = makePlot(width, height, [0, end], [0, 105], { left: 48, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, end, 4), [0, 20, 40, 60, 80, 100], { xLabel: 'time (s)', yLabel: 'temperature (°C)', fmtX: (v) => fixed(v, end < 8 ? 1 : 0) });
      drawCurve(ctx, plot, [[0, final], [end, final]], INK.exact, 1.5, [6, 4]);
      const upto = Math.min(1, clock.current / SECONDS);
      const pa: [number, number][] = [];
      const pb: [number, number][] = [];
      for (let i = 0; i <= 100; i++) {
        const t = (end * upto * i) / 100;
        const [x, y] = mixingTemperatures(a, b, CONDUCTANCE, t);
        pa.push([t, x]);
        pb.push([t, y]);
      }
      drawCurve(ctx, plot, pa, INK.energy, 2.5);
      drawCurve(ctx, plot, pb, INK.cold, 2.5);
    },
    [tick, id, mass, hot, water, cool],
  );

  return (
    <>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={cupRef} className="h-[260px] w-full" role="img" aria-label={`${fixed(mass, 2)} kilograms of ${substance.name} in a cup of ${fixed(water, 2)} kilograms of water`} />
        <canvas ref={chartRef} className="h-[260px] w-full" role="img" aria-label="Both temperatures against time, meeting at the predicted value" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={SUBSTANCES.map((x) => ({ value: x.id, label: x.name }))}
            value={id}
            onValueChange={(v) => {
              setId(v);
              restart();
            }}
            aria-label="What goes into the cup"
          />
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(0.1)} onReset={restart} resetLabel="Drop it in again" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label={`Mass of ${substance.name}`} value={mass} displayValue={`${fixed(mass, 2)} kg`} min={0.05} max={1} step={0.05} onValueChange={change(setMass)} />
          <LabeledSlider label={`Temperature of ${substance.name}`} value={hot} displayValue={`${hot} °C`} min={1} max={99} step={1} onValueChange={change(setHot)} />
          <LabeledSlider label="Water in the cup" value={water} displayValue={`${fixed(water, 2)} kg`} min={0.1} max={1} step={0.05} onValueChange={change(setWater)} />
          <LabeledSlider label="Temperature of the water" value={cool} displayValue={`${cool} °C`} min={1} max={99} step={1} onValueChange={change(setCool)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(final, 1)} °C`} label="where they must meet" tone="teal" />
          <DemoStat value={`${fixed(ca, 0)} J/K`} label={`heat capacity of the ${substance.name}`} tone="orange" />
          <DemoStat value={`${fixed(cb, 0)} J/K`} label="heat capacity of the water" tone="blue" />
          <DemoStat value={`${signed(given / 1000, 2)} kJ`} label={`given up by the ${substance.name}; taken by the water: ${signed(taken / 1000, 2)} kJ`} tone="rose" />
        </div>
        <DemoCallout>
          {id === 'water' ? (
            <>Equal masses of water meet half-way. Now swap the hot water for the same mass of metal at the same temperature, and the mixture ends up far cooler.</>
          ) : (
            <>
              Same temperature does not mean same energy. A kilogram of {substance.name} gives up only {fixed(substance.c, 0)} J for each degree it cools, against {fixed(WATER_C, 0)} J for a kilogram of water, so the meeting point is pulled
              towards the {ca > cb ? substance.name : 'water'}.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>{substance.name}</Key>
          <Key colour={INK.cold}>water</Key>
          <Key colour={INK.hot}>heat flowing</Key>
          <Key colour={INK.exact} dashed>
            predicted: heat lost = heat gained
          </Key>
        </Legend>
        <DemoNote>
          Specific heats are constant values near room temperature (J per kg per °C): water 4184, aluminium 897, iron 449, copper 385. The cup holds no heat and leaks none. Heat flows in proportion to the
          difference in temperature, 40 W for each degree, an illustrative figure that sets only how long it takes, not where it ends.
        </DemoNote>
      </DemoControls>
    </>
  );
}
