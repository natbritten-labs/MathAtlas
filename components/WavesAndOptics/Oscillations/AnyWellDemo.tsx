'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { WELLS, measuredPeriod, rk4, type State, type Well } from '@/lib/waves/oscillators';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A ball rolling in a potential well of the reader's choice. Near the bottom every smooth well
 * looks like a parabola, V ≈ ½V''(0)x², so small oscillations are simple harmonic with
 * ω = √V''(0). The ball's period is measured by simulation and set against that prediction.
 */

const H = 1 / 300;

export function AnyWellDemo() {
  const [wellId, setWellId] = useState<Well['id']>('morse');
  const [amp, setAmp] = useState(0.6);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const well = WELLS.find((w) => w.id === wellId)!;
  const x0 = Math.max(well.range[0], Math.min(well.range[1], amp));
  const sim = useRef({ s: [x0, 0] as State, t: 0 });
  const carry = useRef(0);

  const restart = (x: number) => {
    sim.current = { s: [x, 0], t: 0 };
    redraw();
  };

  useSimLoop(
    (dt) => {
      carry.current += dt * 2;
      const s = sim.current;
      while (carry.current >= H) {
        carry.current -= H;
        s.s = rk4((x) => -well.dV(x), s.s, s.t, H);
        s.t += H;
      }
      redraw();
    },
    true,
    box,
  );

  const period = useMemo(() => measuredPeriod(well.dV, x0, 2e-3, 400), [well, x0]);
  const predicted = well.curvature > 0 ? (2 * Math.PI) / Math.sqrt(well.curvature) : Infinity;
  const ratio = period / predicted;

  const ref = useCanvas(
    (ctx, width, height) => {
      const xr: [number, number] = wellId === 'morse' ? [-1.2, 3.2] : wellId === 'quartic' ? [-2.2, 2.2] : [-3.3, 3.3];
      const ymax = wellId === 'morse' ? 0.75 : wellId === 'quartic' ? 2.5 : wellId === 'pendulum' ? 2.4 : 4.6;
      const plot = makePlot(width, height, xr, [-0.1 * ymax, ymax], { left: 40, right: 12, top: 12, bottom: 34 });
      const ticks = (lo: number, hi: number, step: number) => {
        const out: number[] = [];
        for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(6)));
        return out;
      };
      drawAxes(ctx, plot, ticks(xr[0], xr[1], 1), ticks(0, ymax, ymax > 2 ? 1 : 0.25), { xLabel: 'position x', fmtY: (v) => fmt(v, 2) });
      const pts: [number, number][] = [];
      const fit: [number, number][] = [];
      for (let j = 0; j <= 300; j++) {
        const x = xr[0] + ((xr[1] - xr[0]) * j) / 300;
        pts.push([x, well.V(x)]);
        fit.push([x, 0.5 * well.curvature * x * x]);
      }
      drawCurve(ctx, plot, fit, INK.exact, 1.5, [5, 4]);
      drawCurve(ctx, plot, pts, INK.matter, 2.5);
      // The energy level and the turning points.
      const E = well.V(x0);
      drawCurve(ctx, plot, [[xr[0], E], [xr[1], E]], INK.energy, 1, [2, 4]);
      const [x] = sim.current.s;
      disc(ctx, plot.x(x), plot.y(well.V(x)) - 7, 7, INK.wave);
      label(ctx, 'V(x)', plot.x(xr[1]) - 6, plot.y(Math.min(ymax * 0.9, well.V(xr[1] * 0.92))), INK.matter, 'right');
      label(ctx, 'energy', plot.left + 6, plot.y(E) - 9, INK.energy);
    },
    [tick, wellId, x0],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[280px] w-full" role="img" aria-label={`A ball rolling in the well ${well.name}, released from x = ${fmt(x0, 2)}`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={WELLS.map((w) => ({ value: w.id, label: w.name }))}
          value={wellId}
          onValueChange={(id) => {
            setWellId(id);
            const w = WELLS.find((v) => v.id === id)!;
            restart(Math.max(w.range[0], Math.min(w.range[1], amp)));
          }}
          aria-label="Shape of the well"
        />
        <LabeledSlider
          label="Release from"
          value={amp}
          displayValue={`x = ${fmt(x0, 2)}`}
          min={-3}
          max={3}
          step={0.05}
          onValueChange={(v) => {
            setAmp(v === 0 ? 0.05 : v);
            restart(Math.max(well.range[0], Math.min(well.range[1], v === 0 ? 0.05 : v)));
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(period, 3)} label="period, simulated" tone="amber" />
          <DemoStat value={Number.isFinite(predicted) ? fmt(predicted, 3) : '∞'} label="2π/√V''(0), the spring at the bottom" tone="teal" />
          <DemoStat value={Number.isFinite(ratio) ? fmt(ratio, 3) : '—'} label="ratio" />
        </div>
        <DemoCallout>
          {well.id === 'quartic' ? (
            <>
              This well is flat at the bottom, V''(0) = 0, so there is no spring to fit and no fixed period: released from {fmt(Math.abs(x0), 2)} it takes {fmt(period, 2)}, and
              halving the release doubles the time. Simple harmonic motion needs a well that curves at the bottom.
            </>
          ) : well.id === 'spring' ? (
            <>A perfect parabola: the period is 2π from any release. The other wells only match it near the bottom. Choose the molecule.</>
          ) : Math.abs(ratio - 1) < 0.02 ? (
            <>
              Released from x = {fmt(x0, 2)} the ball stays where the well is almost a parabola, and its period is within {fmt(Math.abs(ratio - 1) * 100, 1)}% of 2π. Every
              smooth well looks like a spring if you swing gently enough.
            </>
          ) : (
            <>
              Released from x = {fmt(x0, 2)}, the ball reaches where the well departs from the dashed parabola, and the period is {fmt(ratio, 3)} times the spring’s. Bring the
              release closer to 0 and the ratio goes to 1.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.matter}>the well V(x)</Key>
          <Key colour={INK.exact} dashed>
            parabola with the same curvature at the bottom
          </Key>
          <Key colour={INK.energy} dashed>
            the ball’s energy
          </Key>
        </Legend>
        <DemoNote>
          Units with mass 1. The ball is stepped with fourth-order Runge–Kutta; the period is measured by a separate run, timing two turning points. The Morse curve is the
          standard model of the bond between two atoms in a molecule (Philip Morse, 1929): stiff when squeezed, soft when stretched, so wide swings are slower.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
