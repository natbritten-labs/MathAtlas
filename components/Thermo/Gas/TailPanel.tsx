'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { ZERO_C } from '@/lib/thermo/constants';
import { REAL_GASES, fractionFaster, logFractionFaster, realGas, speedDensity3D, speeds3D, thermalSquare } from '@/lib/thermo/kinetic';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from './shared';

/** Maxwell's curve for real molecules, its three speeds, and the fast tail that evaporation and reactions live on. */

const OPTIONS = REAL_GASES.map((g) => ({ value: g.id, label: g.name }));
const MARGIN = { left: 22, right: 24, top: 18, bottom: 36 };

/** The right-hand end of the speed axis for a gas: four r.m.s. speeds at 300 K, rounded. */
const reach = (mass: number) => {
  const v = 4 * speeds3D(thermalSquare(300, mass)).rms;
  const unit = 10 ** Math.floor(Math.log10(v));
  return Math.ceil((2 * v) / unit) * (unit / 2);
};

export function TailPanel() {
  const [id, setId] = useState('n2');
  const [kelvin, setKelvin] = useState(300);
  const [warmer, setWarmer] = useState(30);
  const [share, setShare] = useState(0.4); // threshold, as a fraction of the axis
  const [dragging, setDragging] = useState(false);
  const gas = realGas(id);
  const vMax = reach(gas.mass);
  const threshold = Math.round(share * vMax);
  const s2 = thermalSquare(kelvin, gas.mass);
  const s2Warm = thermalSquare(kelvin + warmer, gas.mass);
  const speeds = speeds3D(s2);
  const ratio = 10 ** (logFractionFaster(threshold, s2Warm) - logFractionFaster(threshold, s2));
  const meanRatio = Math.sqrt((kelvin + warmer) / kelvin);

  const ref = useCanvas(
    (ctx, w, h) => {
      const peak = speedDensity3D(speeds.mostLikely, s2);
      const plot = makePlot(w, h, [0, vMax], [0, peak * 1.35], MARGIN);
      drawAxes(ctx, plot, niceTicks(0, vMax, 4), [], { xLabel: 'speed (m/s)', fmtX: (v) => String(Math.round(v)) });
      const curve = (t2: number) => Array.from({ length: 260 }, (_, i): [number, number] => [(vMax * i) / 259, speedDensity3D((vMax * i) / 259, t2)]);
      const shade = (t2: number, colour: string) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(plot.x(threshold), plot.y(0));
        for (let i = 0; i <= 100; i++) {
          const v = threshold + ((vMax - threshold) * i) / 100;
          ctx.lineTo(plot.x(v), plot.y(speedDensity3D(v, t2)));
        }
        ctx.lineTo(plot.x(vMax), plot.y(0));
        ctx.closePath();
        ctx.fill();
      };
      if (warmer > 0) shade(s2Warm, INK.hotSoft);
      shade(s2, 'rgba(45, 212, 191, 0.45)');
      if (warmer > 0) drawCurve(ctx, plot, curve(s2Warm), INK.hot, 2);
      drawCurve(ctx, plot, curve(s2), INK.exact, 3);
      [
        { v: speeds.mostLikely, name: 'most likely' },
        { v: speeds.mean, name: 'mean' },
        { v: speeds.rms, name: 'r.m.s.' },
      ].forEach(({ v, name }, k) => {
        const y = plot.y(peak * (1.28 - 0.09 * k));
        line(ctx, plot.x(v), y, plot.x(v), plot.y(0), INK.measured, 1.25, [4, 4]);
        label(ctx, name, plot.x(v) + 5, y + 4, INK.measured, 'left');
      });
      const x = plot.x(threshold);
      line(ctx, x, plot.top, x, plot.y(0), dragging ? INK.text : INK.accent, 2.5);
      ctx.fillStyle = dragging ? INK.text : INK.accent;
      ctx.beginPath();
      ctx.roundRect(x - 6, plot.top + plot.height * 0.45, 12, 28, 4);
      ctx.fill();
      label(ctx, `faster than ${threshold} m/s`, x + (share > 0.6 ? -10 : 10), plot.top + plot.height * 0.45 - 12, INK.accent, share > 0.6 ? 'right' : 'left');
    },
    [id, kelvin, warmer, share, dragging],
  );

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const span = e.currentTarget.clientWidth - MARGIN.left - MARGIN.right;
    setShare(clamp((px - MARGIN.left) / Math.max(1, span), 0.02, 0.98));
  };
  const fraction = (t2: number) => {
    const f = fractionFaster(threshold, t2);
    return f > 0.001 ? `${sig(100 * f, 3)}%` : `1 in ${sig(1 / f, 2)}`;
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[300px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label={`Maxwell’s distribution of speeds of ${gas.name} at ${kelvin} kelvin, with its most likely, mean and r.m.s. speeds and the tail beyond ${threshold} metres per second shaded.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            move(e);
          }}
          onPointerMove={(e) => {
            if (dragging) move(e);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        />
      </div>
      <DemoControls>
        <OptionGroup options={OPTIONS} value={id} onValueChange={setId} aria-label="Which gas" />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Temperature" value={kelvin} displayValue={`${kelvin} K = ${fixed(kelvin - ZERO_C, 0)} °C`} min={150} max={900} step={5} onValueChange={setKelvin} tone="teal" />
          <LabeledSlider label="Compare with a gas warmer by" value={warmer} displayValue={`${warmer} K`} min={0} max={300} step={5} onValueChange={setWarmer} tone="rose" />
          <LabeledSlider label="Chosen speed (or drag on the chart)" value={share} displayValue={`${threshold} m/s`} min={0.02} max={0.98} step={0.005} onValueChange={setShare} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${Math.round(speeds.mostLikely)} m/s`} label="most likely speed, √(2kT/m)" tone="teal" />
          <DemoStat value={`${Math.round(speeds.mean)} m/s`} label="mean speed, √(8kT/πm)" tone="teal" />
          <DemoStat value={`${Math.round(speeds.rms)} m/s`} label="r.m.s. speed, √(3kT/m)" tone="teal" />
          <DemoStat value={fraction(s2)} label={`faster than ${threshold} m/s at ${kelvin} K`} tone="teal" />
          <DemoStat value={fraction(s2Warm)} label={`faster than that at ${kelvin + warmer} K`} tone="rose" />
          <DemoStat value={`× ${ratio < 1e4 ? fixed(ratio, ratio < 10 ? 2 : 0) : sig(ratio, 2)}`} label={`while the mean speed rises × ${fixed(meanRatio, 3)}`} tone="rose" />
        </div>
        <DemoCallout>
          Warming a gas a little moves the hump hardly at all, but the far tail grows out of all proportion, and the further
          out you look the more it grows. A molecule can leave a drop of water, or break a bond when it hits, only if it happens to have far more than
          the average energy. That is why a puddle dries below boiling point, why evaporation cools what is left behind, and why many reactions near room temperature
          go roughly twice as fast when they are ten degrees warmer.
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>the gas, and its fast fraction</Key>
          {warmer > 0 && <Key colour={INK.hot}>the same gas, warmer</Key>}
          <Key colour={INK.measured} dashed>
            three averages
          </Key>
        </Legend>
        <DemoNote>
          Real molecules in three dimensions, SI units, from Maxwell’s formula; the fractions are computed areas under the curve. In three dimensions the curve begins
          as v², because there are more ways to be moving fast than slow; in the flat gas it begins in proportion to v. In a liquid the molecules attract each other, but their speeds
          follow this same curve.
        </DemoNote>
      </DemoControls>
    </>
  );
}
