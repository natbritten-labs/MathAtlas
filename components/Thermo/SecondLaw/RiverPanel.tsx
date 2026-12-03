'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { ZERO_C } from '@/lib/thermo/constants';
import { osmoticPressure, saltWork } from '@/lib/thermo/entropy';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { SCATTER } from './ledgerPictures';
import { SMALL, useRedraw } from './shared';

/** The work thrown away where a river runs into the sea: osmotic pressure through a membrane that stops salt. */

const LAWS = [
  { value: 0.9, label: 'Real seawater, about 0.9 of ideal' },
  { value: 1, label: 'Ideal' },
];
const DENSITY = 1000; // kg/m³
const G = 9.80665;
const KWH = 3.6e6;

export function RiverPanel() {
  const [salt, setSalt] = useState(35);
  const [celsius, setCelsius] = useState(25);
  const [ratioPower, setRatioPower] = useState(1);
  const [flow, setFlow] = useState(1000);
  const [law, setLaw] = useState(0.9);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const clock = useRef(0);
  useAnimationLoop((dt) => {
    clock.current = (clock.current + dt) % 1000;
    redraw();
  }, visible);

  const ratio = 10 ** ratioPower; // cubic metres of sea for each of river
  const pressure = osmoticPressure(salt, celsius + ZERO_C, law);
  const height = pressure / (DENSITY * G);
  const perCubic = saltWork(1, ratio, pressure);

  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const left = w * 0.1;
      const right = w * 0.9;
      const middle = w / 2;
      const bottom = h - 34;
      const span = h - 90;
      // Heights on the scale of a 400 m column.
      const river = bottom - span * 0.12;
      const sea = river - (span * 0.88 * Math.min(height, 400)) / 400;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.fillRect(left, river, middle - left, bottom - river);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.22)';
      ctx.fillRect(middle, sea, right - middle, bottom - sea);
      SCATTER.forEach(([u, v], i) => {
        if (i % 2 === 0 && i < 2 * salt) disc(ctx, middle + 6 + u * (right - middle - 12), sea + 4 + v * (bottom - sea - 8), 2.6, INK.energy);
      });
      line(ctx, middle, river - 22, middle, bottom, INK.measured, 4, [5, 4]);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left, 26);
      ctx.lineTo(left, bottom);
      ctx.lineTo(right, bottom);
      ctx.lineTo(right, 26);
      ctx.stroke();
      line(ctx, middle, 26, middle, river - 22, INK.axis, 2);
      const slide = ((clock.current * 40) % 24) - 12;
      arrow(ctx, middle - 18 + slide, (river + bottom) / 2, 22, 0, INK.cold, 2);
      label(ctx, 'river', (left + middle) / 2, bottom + 16, INK.cold, 'center', SMALL);
      label(ctx, 'sea', (right + middle) / 2, bottom + 16, INK.exact, 'center', SMALL);
      label(ctx, 'membrane', middle, bottom + 16, INK.measured, 'center', SMALL);
      label(ctx, 'stops salt, passes water', (left + middle) / 2, river - 30, INK.dim, 'center', SMALL);
      line(ctx, right + 8, river, right + 8, sea, INK.pressure, 2);
      label(ctx, `${fixed(height, 0)} m`, right - 4, sea - 12, INK.pressure, 'right');
    },
    [tick, salt, celsius, law],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const top = Math.max(0.1, (1.25 * pressure) / KWH);
      const plot = makePlot(w, h, [-1, 2], [0, top], { left: 52, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [-1, 0, 1, 2], niceTicks(0, top, 4), {
        xLabel: 'seawater for each m³ of river, m³',
        yLabel: 'kWh for each m³ of river',
        fmtX: (v) => ['0.1', '1', '10', '100'][v + 1] ?? '',
        fmtY: (v) => fixed(v, 1),
      });
      line(ctx, plot.left, plot.y(pressure / KWH), plot.left + plot.width, plot.y(pressure / KWH), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, Array.from({ length: 91 }, (_, i) => [-1 + i / 30, saltWork(1, 10 ** (-1 + i / 30), pressure) / KWH]), INK.work, 2.5);
      disc(ctx, plot.x(ratioPower), plot.y(perCubic / KWH), 6, INK.work);
      label(ctx, 'into an endless sea', plot.left + 8, plot.y(pressure / KWH) - 10, INK.exact, 'left', SMALL);
    },
    [salt, celsius, law, ratioPower],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[260px] w-full" role="img" aria-label={`Fresh water and seawater either side of a membrane. The sea side would stand ${fixed(height, 0)} metres higher before the flow stopped.`} />
        <canvas ref={chartRef} className="h-[260px] w-full" role="img" aria-label={`Greatest work for each cubic metre of river against the amount of seawater it meets, now ${sig(perCubic / KWH, 2)} kilowatt hours`} />
      </div>
      <DemoControls>
        <OptionGroup options={LAWS} value={law} onValueChange={setLaw} aria-label="Osmotic pressure law" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Salt in the sea" value={salt} displayValue={`${salt} g per litre`} min={1} max={45} step={1} onValueChange={setSalt} tone="orange" />
          <LabeledSlider label="Temperature" value={celsius} displayValue={`${celsius} °C`} min={0} max={35} step={1} onValueChange={setCelsius} tone="rose" />
          <LabeledSlider label="Seawater for each cubic metre of river" value={ratioPower} displayValue={`${sig(ratio, 2)} m³`} min={-1} max={2} step={0.1} onValueChange={setRatioPower} />
          <LabeledSlider label="Flow of the river" value={flow} displayValue={`${flow} m³/s`} min={10} max={5000} step={10} onValueChange={setFlow} tone="blue" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`≈ ${fixed(pressure / 1e5, 1)} bar`} label="osmotic pressure of the sea against fresh water" tone="fuchsia" />
          <DemoStat value={`≈ ${fixed(height, 0)} m`} label="height of water that presses as hard" />
          <DemoStat value={`≈ ${sig(perCubic / KWH, 2)} kWh`} label="greatest work for each cubic metre of river" tone="amber" />
          <DemoStat value={`≈ ${sig((perCubic * flow) / 1e6, 2)} MW`} label="the whole river, thrown away where it meets the sea" tone="amber" />
        </div>
        <DemoCallout>
          A river running into the sea does no work, but it could. Every cubic metre spreads its water among the salt, and the entropy of mixing would pay for as much
          work as a waterfall of up to {fixed(height, 0)} metres. The salt water at the end looks the same either way; what is gone is the chance.
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>salt</Key>
          <Key colour={INK.work}>greatest work</Key>
          <Key colour={INK.exact} dashed>
            pressure × 1 m³
          </Key>
          <Key colour={INK.pressure}>osmotic pressure, as a height of water</Key>
        </Legend>
        <DemoNote>
          Approximate. All the salt is taken as sodium chloride, the river as pure, and the salt as dilute: van ’t Hoff’s law, two ions per unit of salt, gives 30 bar at 35 g per litre and 25 °C. Measured values for seawater are nearer 27 bar, which the factor
          of 0.9 stands for. The work is the integral of the pressure as the sea is diluted, with perfect slow machinery; real plants get a fraction of it. The picture’s heights are to scale with one another, its widths are not.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
