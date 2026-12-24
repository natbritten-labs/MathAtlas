'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bandEnergy, bands, type Step } from '@/lib/quantum-mechanics/barriers';
import { H2M, HBAR } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, line, makePlot, tick, useCanvas } from '../shared/kit';

/** Energy against wave number in an endless row of barriers. */

const PERIOD = 0.4;
const WALL = 0.05;
const TOP = 22;

export function BandsDemo() {
  const [height, setHeight] = useState(10);
  const [ka, setKa] = useState(0.8);
  const [band, setBand] = useState(1);
  const cell = useMemo<Step[]>(() => [{ w: PERIOD - WALL, V: 0 }, { w: WALL, V: Math.max(height, 0.001) }], [height]);
  const { found, curves } = useMemo(() => {
    const f = bands(cell, 3);
    return { found: f, curves: f.map((b) => Array.from({ length: 61 }, (_, i): [number, number] => [i / 60, bandEnergy(cell, b, (Math.PI * i) / 60)])) };
  }, [cell]);
  const at = (k: number) => bandEnergy(cell, found[band - 1], Math.abs(k) * Math.PI);
  const E = at(ka);
  // v = dE/ħdk, by a central difference inside the zone.
  const d = 0.002;
  const [a, b] = [Math.max(-1, ka - d), Math.min(1, ka + d)];
  const speed = Math.abs(ka) > 0.999 ? 0 : (at(b) - at(a)) / (((b - a) * Math.PI) / PERIOD) / HBAR;
  const gap = found[1][0] - found[0][1];

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = makePlot(w, h, [-1, 1], [0, TOP], { left: 46, right: 14, top: 14, bottom: 42 });
      found.forEach(([lo, hi]) => {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.12)';
        ctx.fillRect(p.left, p.y(Math.min(TOP, hi)), p.width, p.y(lo) - p.y(Math.min(TOP, hi)));
      });
      drawAxes(ctx, p, [-1, -0.5, 0, 0.5, 1], [0, 5, 10, 15, 20], { xLabel: 'wave number k, as a share of π/a', yLabel: 'energy (eV)', fmtX: tick });
      // A free electron with the row's average potential, folded into the same range of k.
      const mean = (height * WALL) / PERIOD;
      for (let n = -2; n <= 2; n++) {
        drawCurve(ctx, p, Array.from({ length: 81 }, (_, i): [number, number] => {
          const x = -1 + i / 40;
          return [x, Math.min(TOP + 5, mean + H2M * (((x + 2 * n) * Math.PI) / PERIOD) ** 2)];
        }), INK.exact, 1.2, [4, 4]);
      }
      curves.forEach((c, i) => {
        const both = [...c.map(([x, y]): [number, number] => [-x, y]).reverse(), ...c];
        drawCurve(ctx, p, both, i === band - 1 ? INK.energy : INK.energySoft, i === band - 1 ? 2.6 : 2);
      });
      const step = Math.sign(speed) * Math.min(40, Math.abs(speed) * 60);
      if (Math.abs(step) > 2) line(ctx, p.x(ka), p.y(E), p.x(ka) + step, p.y(E), INK.potential, 2.6);
      disc(ctx, p.x(ka), p.y(E), 6, INK.energy);
    },
    [found, curves, ka, E, band, height, speed],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[360px] w-full" role="img" aria-label={`Three bands; the gap above the lowest is ${fmt(gap, 2)} electronvolts. An electron in band ${band} at this wave number moves at ${fmt(speed, 2)} nanometres per femtosecond`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Height of the barriers" value={height} displayValue={`${fmt(height, 0)} eV`} min={0} max={30} onValueChange={setHeight} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Wave number of the electron" value={ka} displayValue={`${fmt(ka, 2)} π/a`} min={-1} max={1} step={0.01} onValueChange={setKa} />
          <LabeledSlider label="Band" value={band} min={1} max={3} onValueChange={setBand} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(E, 2)} eV`} label="its energy" />
          <DemoStat value={fmt(speed, 2)} label="its average speed, dE/ħdk, nm/fs" />
          <DemoStat value={gap < 0.005 ? 'none' : `${fmt(gap, 2)} eV`} label="gap above the first band" />
        </div>
        <DemoCallout>
          {height === 0 ? (
            <>No barriers: a free electron, whose one curve has been cut up and folded into this range of k. There are no gaps.</>
          ) : Math.abs(ka) > 0.985 ? (
            <>At the edge of the range the wavelength is two cells. Waves scattered back from successive barriers all add up, and the result is a standing wave that goes nowhere. The two ways to place it, humps on the barriers or between them, differ in energy. That is the gap.</>
          ) : ka !== 0 && Math.sign(speed) !== Math.sign(ka) && Math.abs(speed) > 0.01 ? (
            <>In this band the energy falls as |k| grows, so the electron moves opposite to its wave number.</>
          ) : (
            <>An electron with this k runs through the row at {fmt(Math.abs(speed), 2)} nm/fs and is not slowed by the barriers at all. Only a flaw in the pattern, or its shaking, can stop it. Slide k to the edge.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>energy in the row</Key>
          <Key colour={INK.exact} dashed>free electron, folded</Key>
          <Key colour={INK.potential}>speed of the electron</Key>
        </Legend>
        <DemoNote>A row with period a = {PERIOD} nm and barriers {WALL} nm thick, the model of Ralph Kronig and William Penney (1931), solved exactly. Shaded energies are allowed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
