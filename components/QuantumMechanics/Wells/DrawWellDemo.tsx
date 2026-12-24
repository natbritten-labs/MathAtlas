'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { isTunnelPair, levels, makeLine } from '@/lib/quantum-mechanics/line';
import { CanvasBox, DemoCallout, INK, Key, Legend, clamp, curve, drawArea, drawAxes, drawCurve, fmt, line, makePlot, tick, useCanvas } from '../shared/kit';
import { Handles, through, useOverlay } from '../shared/Handles';

/** A potential shaped by hand and the levels it holds. */

const HALF = 2;
const AT = Array.from({ length: 9 }, (_, i) => -HALF + (i * 2 * HALF) / 8);
const TOP = 8;
type Preset = 'well' | 'bowl' | 'vee' | 'double' | 'steps' | 'own';
const PRESETS: Record<Exclude<Preset, 'own'>, number[]> = {
  bowl: AT.map((x) => 1.6 * x * x),
  well: [6, 6, 0, 0, 0, 0, 0, 6, 6],
  vee: AT.map((x) => 3 * Math.abs(x)),
  double: [6, 0.9, 0, 0.6, 1.1, 0.6, 0, 0.9, 6],
  steps: [7, 5, 0.2, 0.2, 1.8, 1.8, 3.4, 5, 7],
};
const plotOf = (w: number, h: number) => makePlot(w, h, [-HALF, HALF], [-0.6, TOP], { left: 46, right: 14, top: 14, bottom: 42 });

export function DrawWellDemo() {
  const [preset, setPreset] = useState<Preset>('double');
  const [shape, setShape] = useState(PRESETS.double);
  const [picked, setPicked] = useState(1);
  const [squared, setSquared] = useState(false);
  const [box, width, height] = useOverlay();
  const { grid, found } = useMemo(() => {
    const f = through(AT, shape);
    const g = makeLine(-HALF, HALF, 700, (x) => clamp(f(x), -0.5, TOP * 2));
    return { grid: g, found: levels(g, 40, TOP) };
  }, [shape]);
  const n = Math.min(picked, Math.max(1, found.length));
  const chosen = found[n - 1];
  const gaps = found.slice(1).map((l, i) => l.E - found[i].E);
  const pair = isTunnelPair(grid.V, found.map((l) => l.E));

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = plotOf(w, h);
      drawAxes(ctx, p, [-2, -1, 0, 1, 2], [0, 2, 4, 6, 8], { xLabel: 'position (nm)', yLabel: 'energy (eV)', fmtX: tick });
      const V = curve(grid.x, (i) => Math.min(TOP, grid.V[i]), 2);
      drawArea(ctx, p, V, -0.6, INK.potentialSoft);
      drawCurve(ctx, p, V, INK.potential, 2);
      found.forEach((l, k) => {
        const on = k === n - 1;
        const y = p.y(l.E);
        line(ctx, p.left, y, p.left + p.width, y, on ? INK.energy : INK.energySoft, on ? 2 : 1);
        if (!on) return;
        const pts = curve(grid.x, (i) => l.E + (squared ? 0.75 * l.psi[i] ** 2 : 0.8 * l.psi[i]), 2);
        drawArea(ctx, p, pts, l.E, squared ? INK.probSoft : 'rgba(56, 189, 248, 0.22)');
        drawCurve(ctx, p, pts, squared ? INK.prob : INK.re, 2);
      });
    },
    [grid, found, n, squared],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <div ref={box} className="relative h-[400px] w-full">
          <canvas ref={ref} className="h-full w-full" role="img" aria-label={`A well holding ${found.length} levels below ${TOP} electronvolts: ${found.slice(0, 8).map((l) => fmt(l.E, 2)).join(', ')}`} />
          {width > 0 && (
            <Handles
              plot={plotOf(width, height)}
              at={AT}
              values={shape}
              min={-0.4}
              max={7.6}
              step={0.1}
              colour={INK.potential}
              name={(i) => `Potential at ${fmt(AT[i], 1)} nanometres, in electronvolts`}
              onChange={(i, v) => {
                setPreset('own');
                setShape(shape.map((s, k) => (k === i ? v : s)));
              }}
            />
          )}
        </div>
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Shape of the well"
          options={[
            { value: 'double', label: 'Double' },
            { value: 'well', label: 'Flat bottom' },
            { value: 'bowl', label: 'Bowl' },
            { value: 'vee', label: 'V' },
            { value: 'steps', label: 'Lopsided' },
            { value: 'own', label: 'Your own', disabled: preset !== 'own' },
          ]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            if (p !== 'own') setShape(PRESETS[p]);
          }}
        />
        <div className="flex flex-wrap items-end gap-4">
          <LabeledSlider className="min-w-[200px] flex-1" label="Level shown" value={n} min={1} max={Math.max(1, found.length)} onValueChange={setPicked} />
          <ToggleButton pressed={squared} onPressedChange={setSquared} aria-label="Show the chance instead of the wave">
            Show |ψ|²
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={found.length} label={`levels below ${TOP} eV`} />
          <DemoStat value={chosen ? `${fmt(chosen.E, 3)} eV` : '—'} label={`energy of level ${n}`} />
          <DemoStat value={chosen ? chosen.nodes : '—'} label="times its wave crosses zero" />
          <DemoStat value={found[n] ? found[n].E - chosen.E < 0.01 ? `${fmt(1000 * (found[n].E - chosen.E), 2)} meV` : `${fmt(found[n].E - chosen.E, 3)} eV` : '—'} label="step up to the next level" />
        </div>
        <DemoCallout>
          {!chosen ? (
            <>No level fits below {TOP} eV. Lower some of the grips to make room.</>
          ) : pair ? (
            <>
              The lowest two levels are only {gaps[0] < 1e-5 ? 'a hundredth of a millielectronvolt or less' : `${fmt(gaps[0] * 1000, gaps[0] < 0.01 ? 2 : 0)} meV`} apart. With two hollows, one wave has the same sign in both and the next has opposite signs. Raise the middle grip and the pair closes up; lower it and
              they part.
            </>
          ) : n > 1 ? (
            <>Level {n} crosses zero {chosen.nodes === 1 ? 'once' : `${chosen.nodes} times`}. Count for any level of any well you draw: it is always one fewer than the level’s number.</>
          ) : (
            <>The lowest level sits {fmt(chosen.E - Math.min(...grid.V), 2)} eV above the bottom of the well. No state is lower: a wave this narrow cannot be flat, and its curve is energy of motion.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>potential (drag the grips)</Key>
          <Key colour={INK.energy}>levels</Key>
          {squared ? <Key colour={INK.prob}>|ψ|² of the chosen level</Key> : <Key colour={INK.re}>ψ of the chosen level</Key>}
        </Legend>
        <DemoNote>
          An electron on 700 grid points with hard walls at ±2 nm. Each level is found by counting how many eigenvalues of the energy matrix lie below a trial value, and halving the interval. Where a level is above the top of the
          potential at the side, it is the outer walls that hold it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
