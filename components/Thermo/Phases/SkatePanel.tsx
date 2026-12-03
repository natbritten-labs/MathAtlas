'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { ICE_SLOPE, WATER, pressureToMelt, underTheBlade } from '@/lib/thermo/van-der-waals';
import { ATM, ZERO_C } from '@/lib/thermo/constants';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { PHASE, PHASE_SOFT, fillPolygon, heading } from './shared';

/** Does a skate melt the ice by pressing on it? Work it out. */

const MARGIN = { left: 50, right: 14, top: 26, bottom: 38 };
const C_LO = -22;

export function SkatePanel() {
  const [mass, setMass] = useState(70);
  const [area, setArea] = useState(100);
  const [ice, setIce] = useState(-8);
  const { pressure, shift } = underTheBlade(mass, area);
  const needed = pressureToMelt(ice);

  const melting = useMemo(() => {
    const points: [number, number][] = [];
    for (let c = 0; c >= C_LO + 0.02; c -= 0.1) points.push([c, Math.max(0, WATER.melting(ZERO_C + c) - ATM) / 1e6]);
    return points;
  }, []);
  const plotFor = (w: number, h: number) => makePlot(w, h, [C_LO, 2], [0, 210], MARGIN);
  const shown = Math.min(210, pressure / 1e6);
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [-20, -15, -10, -5, 0], [0, 50, 100, 150, 200], { xLabel: 'temperature (°C)', yLabel: 'pressure (MPa)', fmtX: (v) => (v < 0 ? `−${-v}` : String(v)) });
      heading(ctx, plot, 'drag the skater’s pressure and the temperature of the ice');
      fillPolygon(ctx, plot, [[C_LO, 0], [0, 0], ...melting, [C_LO, 210]], PHASE_SOFT.solid);
      fillPolygon(ctx, plot, [[0, 0], ...melting, [C_LO, 210], [2, 210], [2, 0]], PHASE_SOFT.liquid);
      drawCurve(ctx, plot, melting, PHASE.liquid, 2.5);
      label(ctx, 'ice', plot.x(-17), plot.y(60), PHASE.solid, 'center');
      label(ctx, 'water', plot.x(-3), plot.y(150), PHASE.liquid, 'center');
      line(ctx, plot.x(ice), plot.y(0), plot.x(ice), plot.y(shown), INK.pressure, 3);
      if (needed !== null) disc(ctx, plot.x(ice), plot.y(needed / 1e6), 5, INK.exact);
      disc(ctx, plot.x(ice), plot.y(shown), 8, INK.accent);
      if (pressure / 1e6 > 210) label(ctx, 'off the chart', plot.x(ice), plot.top + 22, INK.accent, 'center');
    },
    [ice, shown, needed, melting, pressure],
  );
  const drag = useDrag((x, y) => {
    const el = ref.current;
    if (!el) return;
    const plot = plotFor(el.clientWidth, el.clientHeight);
    setIce(clamp(Math.round(plot.xInv(x) * 2) / 2, -20, 0));
    const p = clamp(((plot.top + plot.height - y) / plot.height) * 210, 0.5, 205) * 1e6;
    setArea(clamp(Math.round((mass * 9.80665) / p / 1e-6), 5, 1000));
  });
  const melts = needed !== null && pressure >= needed;

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[320px] w-full cursor-move touch-none" role="img" aria-label={`Melting line of ice under pressure. The skater presses with ${sig(pressure / 1e6, 2)} megapascals on ice at ${ice} degrees.`} {...drag} />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Skater" value={mass} displayValue={`${mass} kg`} min={20} max={120} onValueChange={setMass} />
          <LabeledSlider label="Area of blade that touches" value={area} displayValue={`${area} mm²`} min={5} max={1000} onValueChange={setArea} tone="purple" />
          <LabeledSlider label="Temperature of the ice" value={ice} displayValue={`${fixed(ice, 1)} °C`} min={-20} max={0} step={0.5} onValueChange={setIce} tone="blue" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(pressure / 1e6, 3)} MPa`} label={`pressure under the blade, ${sig(pressure / ATM, 3)} atmospheres`} tone="purple" />
          <DemoStat value={shift === null ? 'beyond ice I' : `${fixed(shift, 2)} K`} label="shift of the melting point" tone="rose" />
          <DemoStat value={needed !== null ? `${sig(needed / 1e6, 3)} MPa` : '—'} label="pressure it would take to melt this ice" tone="teal" />
          <DemoStat value={`${fixed(ICE_SLOPE * ATM, 4)} K`} label="shift per atmosphere at 0 °C, from Clausius and Clapeyron" tone="teal" />
        </div>
        <DemoCallout>
          {melts
            ? area < 40
              ? 'Only by making the contact absurdly small, or the ice almost melted already, can pressure do it. And ice would be crushed flat before it had to carry so much on so little.'
              : 'So close to 0 °C a little pressure is enough. But people skate at −10 °C, and ski at −20.'
            : 'Not nearly. The line is so steep that a whole atmosphere moves the melting point by less than a hundredth of a degree. Pressure is not why skates slide, though many books have said so.'}
        </DemoCallout>
        <Legend>
          <Key colour={PHASE.liquid}>melting line of ice, measured</Key>
          <Key colour={INK.pressure}>pressure under the blade</Key>
          <Key colour={INK.exact}>what it would take</Key>
        </Legend>
        <DemoNote>
          Pressure above the air’s; melting line from the IAPWS equation for ordinary ice, and the slope per atmosphere from its latent heat (333.55 kJ/kg) and the densities of ice and water (917 and 1000 kg/m³).
          Two better reasons: the surface of ice has a thin film that is already loose and liquid-like below 0 °C, as Michael Faraday proposed in 1850, and rubbing makes heat, as Bowden and Hughes argued in 1939. A
          flat-soled shoe, which hardly presses at all, slips as well.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
