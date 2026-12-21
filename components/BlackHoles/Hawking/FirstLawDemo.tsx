'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CMB_TEMPERATURE, MASS_AT_CMB_TEMPERATURE, entropyInKB, hawkingTemperature, horizonAreaSI } from '@/lib/black-holes/hawking';
import { C, G, HBAR, K_B, SIGMA_SB, sci, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, label, line, makePlot, useCanvas } from '../shared/kit';

/**
 * The first law, c² dM = T dS, checked by finite differences of the entropy; the negative heat
 * capacity; and a hole bathed in the microwave background, whose balance point is unstable.
 * Masses are in units of the hole as hot as the background, about 0.6 Moon masses.
 */

const SPAN = Math.log10(4); // a factor of four either side of the balance
const Y = 5;
/** The Moon's mass, kg (NASA Moon Fact Sheet). */
const MOON_KG = 7.346e22;

/** Net rate of mass gain, in units of σ A T_cmb⁴ / c² for the balance hole: (M/Mc)²(1 − (Mc/M)⁴). */
function netGain(x: number): number {
  return x * x - 1 / (x * x);
}

/** Heat capacity c² dM/dT, J/K: negative. */
function heatCapacity(massKg: number): number {
  return (-8 * Math.PI * G * massKg * massKg * K_B) / (HBAR * C);
}

export function FirstLawDemo() {
  const [logX, setLogX] = useState(-0.2);
  const x = 10 ** logX;
  const m = x * MASS_AT_CMB_TEMPERATURE;
  const T = hawkingTemperature(m);
  const dM = m * 1e-6;
  const lhs = C * C * dM;
  const rhs = T * K_B * (entropyInKB(m + dM / 2) - entropyInKB(m - dM / 2));
  const net = SIGMA_SB * horizonAreaSI(m) * (CMB_TEMPERATURE ** 4 - T ** 4);
  const balanced = Math.abs(logX) < 0.004;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-SPAN, SPAN], [-Y, Y], { left: 52, right: 14, top: 16, bottom: 40 });
      drawAxes(ctx, plot, [0.25, 0.5, 1, 2, 4].map(Math.log10), [-4, -2, 0, 2, 4], {
        xLabel: 'mass, in units of the hole as hot as the sky',
        yLabel: 'mass gained per second',
        fmtX: (v) => trim(10 ** v),
        fmtY: (v) => (v === 0 ? '0' : v > 0 ? `+${v}` : `−${-v}`),
      });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      const pts: [number, number][] = [];
      for (let u = -SPAN; u <= SPAN + 1e-9; u += 0.005) pts.push([u, netGain(10 ** u)]);
      drawCurve(ctx, plot, pts, INK.gr, 2.4);
      // Arrows show which way a hole drifts: away from the balance on both sides.
      ctx.save();
      ctx.fillStyle = INK.captured;
      for (const u of [-0.75, -0.4, 0.4, 0.75].map((f) => f * SPAN)) {
        const dir = Math.sign(netGain(10 ** u));
        const px = plot.x(u);
        const py = plot.y(0);
        ctx.beginPath();
        ctx.moveTo(px + dir * 9, py);
        ctx.lineTo(px - dir * 5, py - 6);
        ctx.lineTo(px - dir * 5, py + 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      disc(ctx, plot.x(0), plot.y(0), 5, INK.data);
      label(ctx, 'unstable balance', plot.x(0) + 8, plot.y(0) + 16, INK.data);
      label(ctx, 'grows: colder than the sky', plot.left + plot.width - 4, plot.top + 14, INK.dim, 'right');
      label(ctx, 'shrinks: hotter than the sky', plot.left + 6, plot.top + plot.height - 8, INK.dim);
      disc(ctx, plot.x(logX), plot.y(Math.max(-Y, Math.min(Y, netGain(x)))), 6, INK.light);
    },
    [logX],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[280px] w-full sm:h-[320px]"
          role="img"
          aria-label={`A hole of ${trim(x)} times the balance mass ${net > 0 ? 'gains' : 'loses'} mass in the microwave background`}
        />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider
          label="Mass"
          aria-label="Mass, as a power of ten in units of the hole as hot as the microwave background"
          value={logX}
          displayValue={`${trim(x)} × ${sci(MASS_AT_CMB_TEMPERATURE, 3)} kg`}
          min={-SPAN}
          max={SPAN}
          step={0.002}
          onValueChange={setLogX}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLogX(0)}>Balance exactly</ActionButton>
          <ActionButton onClick={() => setLogX(Math.log10(1.01))}>1% heavier</ActionButton>
          <ActionButton onClick={() => setLogX(Math.log10(0.99))}>1% lighter</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sci(lhs, 4)} J`} label="c² δM, for δM a millionth of M" tone="teal" />
          <DemoStat value={`${sci(rhs, 4)} J`} label="T δS, from the change in area" tone="fuchsia" />
          <DemoStat value={`${sci(T, 4)} K`} label="Hawking temperature" tone="amber" />
          <DemoStat value={sci(heatCapacity(m), 3)} label="heat capacity, J/K" alarming />
        </div>
        <DemoCallout>
          {balanced ? (
            <>
              At {sci(MASS_AT_CMB_TEMPERATURE, 3)} kg, {trim(MASS_AT_CMB_TEMPERATURE / MOON_KG)} of the Moon’s mass, the hole is exactly as hot as the sky, {CMB_TEMPERATURE} K, and absorbs what it emits. The balance cannot last:
              nudge it either way and it runs off.
            </>
          ) : net < 0 ? (
            <>
              This hole is {trim(T / CMB_TEMPERATURE)} times as hot as the sky, so it loses {sci(-net / (C * C), 2)} kg a second. Losing mass makes it hotter still, because its heat capacity is
              negative: it runs away from the balance, faster and faster.
            </>
          ) : (
            <>
              This hole is colder than the sky, at {trim(T / CMB_TEMPERATURE)} of its temperature, so it gains {sci(net / (C * C), 2)} kg a second. Gaining mass makes it colder still, so it keeps
              growing, at least until the expanding universe cools the sky below it.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>
            net gain σA(T<sub>sky</sub>⁴ − T⁴)/c², scaled to the balance hole
          </Key>
          <Key colour={INK.captured} dot>
            the way a hole drifts
          </Key>
        </Legend>
        <DemoNote>
          The two middle numbers are computed independently: c²δM directly, and TδS from the change in horizon area, S = k<sub>B</sub>A/(4ℓ<sub>P</sub>²). They agree, which is the first law of
          black-hole mechanics with T the Hawking temperature. The rates treat the hole as a perfect blackbody.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
