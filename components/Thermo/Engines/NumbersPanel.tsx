'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { ZERO_C } from '@/lib/thermo/constants';
import { carnotEfficiency, curzonAhlborn } from '@/lib/thermo/cycles';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from './shared';

/** Carnot's limit for real engines, beside roughly what they achieve. */

interface Plant {
  name: string;
  /** Approximate extreme temperatures, °C. */
  hot: number;
  cold: number;
  /** Approximate achieved range, as fractions. */
  achieved: [number, number];
  note: string;
}

const PLANTS: Plant[] = [
  {
    name: 'Ocean thermal',
    hot: 25,
    cold: 5,
    achieved: [0.02, 0.03],
    note: 'Warm surface water and cold water from about a kilometre down. The limit is so low that pumping the water takes much of what is made.',
  },
  {
    name: 'Nuclear (pressurised water)',
    hot: 285,
    cold: 30,
    achieved: [0.32, 0.36],
    note: 'The water must stay liquid under pressure, which keeps the steam fairly cool.',
  },
  {
    name: 'Solar tower',
    hot: 565,
    cold: 30,
    achieved: [0.38, 0.42],
    note: 'Mirrors heat molten salt, which raises steam. The figure is for the steam turbine; light lost at the mirrors and the receiver lowers the share of the sunlight that becomes electricity to well below this.',
  },
  {
    name: 'Steam power station',
    hot: 600,
    cold: 30,
    achieved: [0.33, 0.46],
    note: 'Burning coal reaches well over 1,000 °C, but the steel of the boiler tubes limits the steam. The condenser’s river or sea water sets the cold side.',
  },
  {
    name: 'Combined-cycle gas',
    hot: 1500,
    cold: 30,
    achieved: [0.55, 0.64],
    note: 'A gas turbine takes the heat first, at about 1,500 °C, and its hot exhaust then raises steam for a second turbine. Two engines in series use more of the drop.',
  },
  {
    name: 'Petrol car',
    hot: 2200,
    cold: 20,
    achieved: [0.25, 0.35],
    note: 'The flame is very hot, but the average temperature of the gas while it is heated is far lower. The ideal Otto cycle at a compression ratio of 10 gives 60%; friction, hot cylinder walls, pumping and part-throttle driving take it down to about half of that.',
  },
];

const T_TOP = 2400;

export function NumbersPanel() {
  const [chosen, setChosen] = useState(3);
  const [hot, setHot] = useState(600);
  const [cold, setCold] = useState(30);
  const plant = PLANTS[chosen];
  const limit = carnotEfficiency(hot + ZERO_C, cold + ZERO_C);

  const rowAt = (height: number, i: number) => 30 + ((height - 60) * (i + 0.5)) / PLANTS.length;
  const barsRef = useCanvas(
    (ctx, width, height) => {
      const narrow = width < 560;
      const x0 = narrow ? 14 : 190;
      const x1 = width - 46;
      const x = (f: number) => x0 + (x1 - x0) * f;
      for (let i = 0; i <= 5; i++) {
        line(ctx, x(i / 5), 20, x(i / 5), height - 26, INK.grid, 1);
        label(ctx, `${20 * i}%`, x(i / 5), height - 14, INK.dim, 'center');
      }
      PLANTS.forEach((p, i) => {
        const y = rowAt(height, i);
        const c = carnotEfficiency(p.hot + ZERO_C, p.cold + ZERO_C);
        const thick = narrow ? 12 : 16;
        const by = narrow ? y + 6 : y;
        if (i === chosen) {
          ctx.fillStyle = INK.accentSoft;
          ctx.globalAlpha = 0.5;
          ctx.fillRect(4, y - (height - 60) / PLANTS.length / 2, width - 8, (height - 60) / PLANTS.length);
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
        ctx.fillRect(x0, by - thick / 2, x(c) - x0, thick);
        line(ctx, x(c), by - thick / 2 - 3, x(c), by + thick / 2 + 3, INK.exact, 2.5);
        ctx.fillStyle = INK.work;
        ctx.fillRect(x(p.achieved[0]), by - thick / 4, Math.max(3, x(p.achieved[1]) - x(p.achieved[0])), thick / 2);
        label(ctx, `${Math.round(100 * c)}%`, x(c) + 7, by, INK.exact);
        if (narrow) label(ctx, p.name, x0, y - 11, i === chosen ? INK.text : INK.dim);
        else label(ctx, p.name, x0 - 10, y, i === chosen ? INK.text : INK.dim, 'right');
      });
    },
    [chosen],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={barsRef}
          className="h-[310px] w-full cursor-pointer"
          role="img"
          aria-label="Carnot’s limit and the approximate achieved efficiency of six kinds of engine; tap a row to choose it"
          onPointerDown={(e) => {
            const [, py] = pointerPos(e);
            const h = e.currentTarget.clientHeight;
            const i = clamp(Math.floor(((py - 30) / (h - 60)) * PLANTS.length), 0, PLANTS.length - 1);
            setChosen(i);
            setHot(PLANTS[i].hot);
            setCold(PLANTS[i].cold);
          }}
        />
      </div>
      <DemoControls>
        <DemoCallout>
          <strong>{plant.name}.</strong> {plant.note}
        </DemoCallout>
        <div className="relative overflow-x-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Approximate temperatures, Carnot limits and achieved efficiencies</caption>
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">engine</th>
                <th className="py-1 pr-3 font-normal">hot</th>
                <th className="py-1 pr-3 font-normal">cold</th>
                <th className="py-1 pr-3 font-normal">Carnot limit</th>
                <th className="py-1 font-normal">achieved (approximate)</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {PLANTS.map((p) => (
                <tr key={p.name} className="border-t">
                  <td className="py-1 pr-3 font-sans">{p.name}</td>
                  <td className="whitespace-nowrap py-1 pr-3">{p.hot.toLocaleString('en-US')} °C</td>
                  <td className="whitespace-nowrap py-1 pr-3">{p.cold} °C</td>
                  <td className="py-1 pr-3">{fixed(100 * carnotEfficiency(p.hot + ZERO_C, p.cold + ZERO_C), 1)}%</td>
                  <td className="whitespace-nowrap py-1">
                    {Math.round(100 * p.achieved[0])}–{Math.round(100 * p.achieved[1])}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h4 className="text-sm font-semibold">Your own temperatures</h4>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Hot" value={hot} displayValue={`${hot} °C`} min={10} max={T_TOP} step={5} tone="rose" onValueChange={(v) => {
            setHot(v);
            setCold(Math.min(cold, v - 5));
          }} />
          <LabeledSlider label="Cold" value={cold} displayValue={`${cold} °C`} min={-20} max={Math.min(50, hot - 5)} step={1} tone="blue" onValueChange={setCold} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(100 * limit, 1)}%`} label="Carnot’s limit, 1 − T_c/T_h, in kelvin" tone="teal" />
          <DemoStat
            value={`${fixed(100 * curzonAhlborn(hot + ZERO_C, cold + ZERO_C), 1)}%`}
            label="at greatest power, 1 − √(T_c/T_h), with the assumptions of the drawer below"
          />
          <DemoStat value={`${fixed(hot + ZERO_C, 0)} K`} label="hot" tone="rose" />
          <DemoStat value={`${fixed(cold + ZERO_C, 0)} K`} label="cold" tone="blue" />
        </div>
        <Legend>
          <Key colour={INK.exact}>Carnot’s limit</Key>
          <Key colour={INK.work}>achieved, approximate</Key>
        </Legend>
        <DemoNote>
          All temperatures and achieved figures are rounded and typical; individual plants differ. “Hot” is the hottest the
          working fluid gets, which for a turbine or a car is far above the temperature at which most of its heat goes in.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
