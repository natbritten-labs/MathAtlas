'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { WATER, cellVoltage, waterFree } from '@/lib/thermo/free-energy';
import { ZERO_C } from '@/lib/thermo/constants';
import { line } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/** Hydrogen and oxygen: how much of the energy can be work, in a fuel cell and by burning it. */

const WAYS = [
  { value: 'cell', label: 'Fuel cell' },
  { value: 'burn', label: 'Burn it in an engine' },
] as const;
type Way = (typeof WAYS)[number]['value'];
/** Resistance inside the cell, so that a current of 1 (full) uses up half the voltage. */
const LOSS = 0.5;

export function CellPanel() {
  const [way, setWay] = useState<Way>('cell');
  const [celsius, setCelsius] = useState(25);
  const [current, setCurrent] = useState(0.2);
  const [hot, setHot] = useState(900);
  const T = ZERO_C + celsius;
  const H = -WATER.H;
  const G = -waterFree(T);
  const volts = cellVoltage(-G, WATER.electrons);
  const cell = way === 'cell';
  const used = cell ? 1 - LOSS * current : 1;
  const carnot = Math.max(0, 1 - T / (hot + ZERO_C));
  // On these figures ΔG is zero at this temperature (°C), and no hydrogen fire can be hotter.
  const limit = WATER.H / WATER.S - ZERO_C;
  const work = cell ? G * used : Math.min(G, H * carnot);
  const power = current * used * volts;

  const barsRef = useCanvas(
    (ctx, w, h) => {
      const base = h - 30;
      const unit = (h - 64) / H;
      const bw = Math.min(70, w / 5);
      const block = (x: number, from: number, to: number, colour: string, name: string, alpha = 0.8) => {
        if (to - from < 0.5) return;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colour;
        ctx.fillRect(x - bw / 2, base - to * unit, bw, (to - from) * unit);
        ctx.globalAlpha = 1;
        if ((to - from) * unit > 14) {
          // Dark figures on the block itself.
          ctx.fillStyle = INK.background;
          ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(name, x, base - ((from + to) / 2) * unit);
        }
      };
      line(ctx, 10, base, w - 10, base, INK.axis, 1.5);
      const [a, b, c] = [w * 0.2, w * 0.5, w * 0.8];
      block(a, 0, H, INK.energy, `${fixed(H, 0)}`);
      label(ctx, 'energy let go', a, base + 14, INK.energy, 'center');
      block(b, 0, G, INK.free, `${fixed(G, 0)}`);
      block(b, G, H, INK.hot, `${fixed(H - G, 0)}`);
      label(ctx, 'free energy', b, base + 14, INK.free, 'center');
      block(c, 0, work, INK.work, `${fixed(work, 0)}`);
      block(c, work, H, INK.hot, `${fixed(H - work, 0)}`);
      label(ctx, 'work got', c, base + 14, INK.work, 'center');
      label(ctx, 'must go as heat', b, base - H * unit - 11, INK.hot, 'center');
    },
    [way, T, current, hot],
  );

  const chartPlot = (w: number, h: number) => makePlot(w, h, [0, 1], [0, 1.4], { left: 46, right: 14, top: 14, bottom: 38 });
  const chartRef = useCanvas(
    (ctx, w, h) => {
      if (cell) {
        const plot = chartPlot(w, h);
        drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, 0.4, 0.8, 1.2], { xLabel: 'current drawn (drag)', yLabel: 'volts', fmtY: (v) => fixed(v, 1), fmtX: (v) => fixed(v, 2) });
        line(ctx, plot.left, plot.y(volts), plot.left + plot.width, plot.y(volts), INK.exact, 1.75, [6, 4]);
        label(ctx, `−ΔG/2F = ${fixed(volts, 3)} V`, plot.left + 8, plot.y(volts) - 10, INK.exact);
        drawCurve(ctx, plot, [[0, volts], [1, volts * (1 - LOSS)]], INK.work, 2.25);
        drawCurve(ctx, plot, Array.from({ length: 41 }, (_, i) => [i / 40, (i / 40) * volts * (1 - (LOSS * i) / 40)]), INK.other, 2);
        label(ctx, 'power', plot.x(0.9), plot.y(0.9 * volts * (1 - 0.9 * LOSS)) + 14, INK.other, 'center');
        disc(ctx, plot.x(current), plot.y(volts * used), 6, INK.accent);
        disc(ctx, plot.x(current), plot.y(power), 5, INK.accent);
        return;
      }
      const plot = makePlot(w, h, [100, 2000], [0, 1], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [500, 1000, 1500, 2000], [0, 0.5, 1], { xLabel: 'temperature of the fire in the engine, °C (drag)', yLabel: 'share that can be work' });
      drawCurve(ctx, plot, Array.from({ length: 80 }, (_, i) => {
        const c = 100 + (1900 * i) / 79;
        return [c, Math.max(0, 1 - T / (c + ZERO_C))];
      }), INK.work, 2.25);
      line(ctx, plot.left, plot.y(G / H), plot.left + plot.width, plot.y(G / H), INK.exact, 1.75, [6, 4]);
      label(ctx, 'free energy', plot.left + 8, plot.y(G / H) - 10, INK.exact);
      line(ctx, plot.x(limit), plot.top, plot.x(limit), plot.top + plot.height, INK.muted, 1.25, [2, 4]);
      disc(ctx, plot.x(hot), plot.y(carnot), 6, INK.accent);
    },
    [way, T, current, hot],
  );
  const drag = useDrag((px) => {
    const el = chartRef.current;
    if (!el) return;
    if (cell) setCurrent(Math.round(clamp(chartPlot(el.clientWidth, el.clientHeight).xInv(px), 0, 1) * 50) / 50);
    else setHot(Math.round(clamp(makePlot(el.clientWidth, el.clientHeight, [100, 2000], [0, 1], { left: 46, right: 14, top: 14, bottom: 38 }).xInv(px), 100, 2000) / 10) * 10);
  });

  return (
    <div>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={barsRef} className="h-[280px] w-full" role="img" aria-label="Energy let go by the reaction, the part that is free, and the work got, in kilojoules per mole." />
        <canvas ref={chartRef} className="h-[280px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={cell ? 'Voltage and power of the fuel cell against the current drawn. Drag to set the current.' : 'Share of the heat that can become work against the temperature of the fire. Drag to set it.'} {...drag} />
      </div>
      <DemoControls>
        <OptionGroup options={WAYS} value={way} onValueChange={setWay} aria-label="How the hydrogen is used" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature of the surroundings (and of the cell)" value={celsius} displayValue={`${celsius} °C`} min={5} max={95} onValueChange={setCelsius} tone="rose" />
          {cell ? (
            <LabeledSlider label="Current drawn" value={current} displayValue={`${fixed(100 * current, 0)}% of full`} min={0} max={1} step={0.02} onValueChange={setCurrent} tone="amber" />
          ) : (
            <LabeledSlider label="Temperature of the fire in the engine" value={hot} displayValue={`${hot} °C`} min={100} max={2000} step={10} onValueChange={setHot} tone="rose" />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(H, 1)} kJ/mol`} label="let go when hydrogen and oxygen make water, −ΔH" tone="orange" />
          <DemoStat value={`${fixed(G, 1)} kJ/mol`} label="of that, free to be work: −ΔG = −ΔH + TΔS" tone="emerald" />
          <DemoStat value={cell ? `${fixed(volts * used, 3)} V` : `${fixed(100 * carnot, 1)}%`} label={cell ? `voltage now; ${fixed(volts, 3)} V with no current` : 'Carnot’s limit for that fire and these surroundings'} tone="teal" />
          <DemoStat value={`${fixed(work, 1)} kJ/mol`} label={`work, ${fixed((100 * work) / H, 0)}% of the energy let go`} tone="amber" />
        </div>
        <DemoCallout>
          {cell
            ? current < 0.04
              ? 'With next to no current every joule of free energy comes out as work, and it takes for ever. Even so some of the energy must go as heat, for the gases had more entropy than the water.'
              : 'Draw a current and the voltage sags: part of the free energy is spent on hurrying, and turns into heat. The most power comes at the highest current here, the most work at the lowest.'
            : carnot < G / H
              ? 'Burnt, the hydrogen’s energy is first all turned into heat, and an engine then gets only Carnot’s share of it, which is less than the free energy was worth.'
              : `Past ${fixed(limit, 0)} °C Carnot’s share would be more than the free energy, and that cannot be had. On the same figures ΔG is zero at that very temperature: hydrogen so hot would no longer burn, and nothing would feed the fire.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>energy let go</Key>
          <Key colour={INK.free}>free energy</Key>
          <Key colour={INK.work}>work</Key>
          <Key colour={INK.hot}>heat to the surroundings</Key>
          {cell && <Key colour={INK.other}>power, volts × share of full current</Key>}
        </Legend>
        <DemoNote>
          Per mole of hydrogen, gases at 1 bar, liquid water, with the standard ΔH and ΔS at 25 °C taken not to change over this range. Real cells lose voltage in several ways; here one resistance takes half of it at full current. The engine is a perfect Carnot
          engine working from a source that stays at the fire’s temperature, which no real flame does.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
