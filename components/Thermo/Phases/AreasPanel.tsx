'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { coexistence, loopAreas, loopRange, vdwGibbs, vdwPressure, volumesAt } from '@/lib/thermo/van-der-waals';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { PHASE, fillPolygon, heading } from './shared';
import { P_TICKS, T_MAX, T_MIN, V_TICKS, drawDome, isotherm, pvPlot } from './vdwPicture';

/** Van der Waals's loop, a level line to drag until it cuts off equal areas, and the crossing of the free energies. */

export function AreasPanel() {
  const [t, setT] = useState(0.88);
  const [p, setP] = useState(0.45);
  const [spin, setSpin] = useState(true);
  const c = useMemo(() => coexistence(t), [t]);
  const range = useMemo(() => loopRange(t), [t]);
  const line_ = range ? clamp(p, range[0] + 1e-4 * (range[1] - range[0]), range[1] - 1e-4 * (range[1] - range[0])) : p;
  const areas = useMemo(() => loopAreas(line_, t), [line_, t]);
  const curve = useMemo(() => isotherm(t), [t]);
  const balanced = areas && Math.abs(areas.below - areas.above) < 0.004;

  const pvRef = useCanvas(
    (ctx, w, h) => {
      const plot = pvPlot(w, h);
      drawAxes(ctx, plot, V_TICKS, P_TICKS, { xLabel: 'volume ÷ critical volume', yLabel: 'pressure ÷ critical', fmtY: (v) => fixed(v, 1) });
      heading(ctx, plot, 'drag the level line until the two areas match');
      drawDome(ctx, plot, spin);
      if (areas) {
        const part = (a: number, b: number): [number, number][] => [
          [a, line_],
          ...Array.from({ length: 81 }, (_, i): [number, number] => {
            const v = a + ((b - a) * i) / 80;
            return [v, vdwPressure(v, t)];
          }),
          [b, line_],
        ];
        fillPolygon(ctx, plot, part(areas.liquid, areas.middle), INK.coldSoft);
        fillPolygon(ctx, plot, part(areas.middle, areas.gas), INK.hotSoft);
      }
      drawCurve(ctx, plot, curve, INK.pressure, 2.5);
      if (range) {
        line(ctx, plot.left, plot.y(line_), plot.left + plot.width, plot.y(line_), balanced ? INK.free : INK.work, 2);
        if (areas) {
          disc(ctx, plot.x(areas.liquid), plot.y(line_), 5, PHASE.liquid);
          disc(ctx, plot.x(areas.middle), plot.y(line_), 4, INK.entropy);
          disc(ctx, plot.x(areas.gas), plot.y(line_), 5, PHASE.gas);
        }
      } else label(ctx, 'above the critical temperature: no loop', plot.left + plot.width - 8, plot.top + 14, INK.dim, 'right');
    },
    [t, line_, areas, curve, spin, balanced, range],
  );
  const drag = useDrag((_x, y) => {
    const el = pvRef.current;
    if (!el || !range) return;
    const plot = pvPlot(el.clientWidth, el.clientHeight);
    const at = -0.2 + ((plot.top + plot.height - y) / plot.height) * 2;
    setP(clamp(Math.round(at * 1000) / 1000, range[0], range[1]));
  });

  const g = useMemo(() => {
    const centre = c ? c.p : vdwPressure(1, t);
    const p0 = Math.max(0.02, centre - 0.32);
    const p1 = centre + 0.32;
    // Free energies measured from that of the balance point (or of the same volume, where there is none).
    const zero = vdwGibbs(c ? c.gas : 1, t);
    const points: [number, number][] = [];
    for (let i = 0; i <= 900; i++) {
      const u = i / 900;
      const v = 0.42 + 22 * u ** 3;
      points.push([vdwPressure(v, t), vdwGibbs(v, t) - zero]);
    }
    const on = points.filter(([x]) => x >= p0 && x <= p1).map(([, y]) => y);
    const lo = Math.min(...on);
    const hi = Math.max(...on);
    return { p0, p1, zero, points, lo: lo - 0.06 * (hi - lo), hi: hi + 0.06 * (hi - lo) };
  }, [t, c]);
  const gRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [g.p0, g.p1], [g.lo, g.hi], { left: 52, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(g.p0, g.p1, 4), niceTicks(g.lo, g.hi, 4), { xLabel: 'pressure ÷ critical', yLabel: 'Gibbs free energy', fmtX: (v) => fixed(v, 1), fmtY: (v) => fixed(v, 1) });
      heading(ctx, plot, 'the lowest branch wins');
      drawCurve(ctx, plot, g.points, INK.free, 2);
      if (!range) return;
      line(ctx, plot.x(line_), plot.top, plot.x(line_), plot.top + plot.height, balanced ? INK.free : INK.work, 1.25, [4, 4]);
      const v = volumesAt(line_, t);
      if (v.length === 3) {
        const colours = [PHASE.liquid, INK.entropy, PHASE.gas];
        v.forEach((vol, i) => {
          const y = vdwGibbs(vol, t) - g.zero;
          if (y > g.lo && y < g.hi && line_ > g.p0 && line_ < g.p1) disc(ctx, plot.x(line_), plot.y(y), 5, colours[i]);
        });
      }
    },
    [g, line_, range, balanced, t],
  );
  const gap = areas ? areas.above - areas.below : NaN;

  return (
    <div>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={pvRef} className="h-[320px] w-full cursor-ns-resize touch-none" role="img" aria-label={`Van der Waals isotherm at ${t} of the critical temperature, with a level line at pressure ${fixed(line_, 3)}.`} {...drag} />
        <canvas ref={gRef} className="h-[320px] w-full" role="img" aria-label="Gibbs free energy against pressure along the same isotherm, a swallowtail below the critical temperature." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => c && setP(c.p)} disabled={!c}>
            Put it at the balance
          </ActionButton>
          <ToggleButton pressed={spin} onPressedChange={setSpin}>
            Show the spinodal
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature ÷ critical temperature" value={t} displayValue={fixed(t, 3)} min={T_MIN} max={T_MAX} step={0.005} onValueChange={setT} tone="rose" />
          <LabeledSlider label="Pressure of the level line ÷ critical" value={line_} displayValue={range ? fixed(line_, 3) : '—'} min={range ? range[0] : 0} max={range ? range[1] : 1.5} step={0.001} onValueChange={setP} disabled={!range} tone="amber" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={areas ? fixed(areas.below, 4) : '—'} label="area of the dip below the line" tone="blue" />
          <DemoStat value={areas ? fixed(areas.above, 4) : '—'} label="area of the hump above the line" tone="rose" />
          <DemoStat value={c ? fixed(c.p, 4) : 'none'} label="pressure of equal areas, exactly" tone="teal" />
          <DemoStat value={c ? `${sig(c.gas / c.liquid, 3)} times` : 'one phase'} label="as much room in the gas as in the liquid" />
        </div>
        <DemoCallout>
          {!range
            ? 'Above the critical temperature the isotherm always slopes down. There is one volume for every pressure, the free-energy curve has one branch, and no amount of squeezing makes drops.'
            : balanced
              ? 'The areas match, and the free energies of liquid and gas cross at this very pressure. Here, and only here at this temperature, the two can live together: it is the vapour pressure.'
              : gap > 0
                ? 'The line is too low: more is cut off above it than below. At this pressure the gas branch of the free energy lies lowest, so all of it is gas. Raise the line.'
                : 'The line is too high: the dip is the larger. The liquid branch lies lowest, so all of it is liquid. Lower the line.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pressure}>van der Waals isotherm</Key>
          <Key colour={INK.exact} dashed>
            edge of the two-phase region
          </Key>
          <Key colour={INK.entropy} dashed>
            spinodal: where the isotherm turns
          </Key>
          <Key colour={INK.free}>Gibbs free energy</Key>
          <Key colour={PHASE.liquid}>liquid</Key>
          <Key colour={PHASE.gas}>gas</Key>
        </Legend>
        <DemoNote>
          Van der Waals’s equation in units of the critical pressure, volume and temperature: p = 8t/(3v − 1) − 3/v². Between the turning points more volume would mean more pressure, so any
          piece that swelled a little would go on swelling: no uniform fluid can be there (violet). Free energies are per mole in units of the critical pressure times the critical volume, measured from the balance point. Balance is called within 0.004.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
