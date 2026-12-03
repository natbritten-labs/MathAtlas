'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { R_GAS } from '@/lib/thermo/constants';
import { SOLIDS, solidCapacity, solidMisfit } from '@/lib/thermo/quantum-gases';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { clipped, grip, power } from '../Boltzmann/shared';

/** Heat capacities of real solids: quanta of vibration, frozen out as it gets cold. */

const MARGIN = { left: 56, right: 16, top: 18, bottom: 38 };
const LIMIT = 3 * R_GAS;
/** The fraction of θ at which Debye's capacity is half of 3R, nearly. */
const HALF = 0.249;
type View = 'plain' | 'log' | 'all';
const VIEWS: { value: View; label: string }[] = [
  { value: 'plain', label: 'Against temperature' },
  { value: 'log', label: 'Very cold' },
  { value: 'all', label: 'All three, over θ' },
];
const COLOURS = [SERIES[1], SERIES[4], SERIES[0]];
const TH = { lo: Math.log10(60), hi: Math.log10(3000) };

export function SolidsPanel() {
  const [which, setWhich] = useState(1);
  const [thetas, setThetas] = useState<readonly number[]>(SOLIDS.map((s) => s.theta));
  const [view, setView] = useState<View>('plain');
  const [electrons, setElectrons] = useState(false);
  const [held, setHeld] = useState(false);
  const solid = SOLIDS[which];
  const theta = thetas[which];
  const gamma = electrons ? solid.gamma : 0;
  const setTheta = (v: number) => setThetas(thetas.map((t, i) => (i === which ? clamp(v, 10 ** TH.lo, 10 ** TH.hi) : t)));
  const limit = solid.name === 'Copper' ? 500 : solid.name === 'Lead' ? 300 : 900;
  const plain = view === 'plain';

  const chartRef = useCanvas(
    (ctx, w, h) => {
      if (view === 'log') {
        const [lo, hi] = [0, 3];
        const plot = makePlot(w, h, [lo, hi], [-4, 1.7], MARGIN);
        drawAxes(ctx, plot, [0, 1, 2, 3], [-4, -3, -2, -1, 0, 1], { xLabel: 'temperature, K', yLabel: 'heat capacity, J/(mol K)', fmtX: (v) => String(10 ** v), fmtY: power });
        const grid = Array.from({ length: 151 }, (_, i) => lo + ((hi - lo) * i) / 150);
        const curve = (f: (T: number) => number, colour: string, width: number, dash: number[] = []) =>
          drawCurve(ctx, plot, grid.map((u): [number, number] => [u, Math.max(-9, Math.log10(f(10 ** u)))]), colour, width, dash);
        line(ctx, plot.left, plot.y(Math.log10(LIMIT)), plot.left + plot.width, plot.y(Math.log10(LIMIT)), INK.other, 2);
        curve((T) => solidCapacity('einstein', T, theta, gamma), INK.entropy, 2, [3, 4]);
        curve((T) => solidCapacity('debye', T, theta, gamma), INK.exact, 2.5, [7, 4]);
        clipped(ctx, plot, () => solid.data.forEach(([T, c]) => disc(ctx, plot.x(Math.log10(T)), plot.y(Math.log10(c)), 4, INK.measured)));
        return;
      }
      const top = plain ? limit : 1.2;
      const plot = makePlot(w, h, [0, top], [0, 32], MARGIN);
      drawAxes(ctx, plot, plain ? [0, 100, 200, 300, 400, 500, 700, 900].filter((t) => t <= top) : [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2], [0, 5, 10, 15, 20, 25, 30], {
        xLabel: plain ? 'temperature, K' : 'temperature over θ',
        yLabel: 'heat capacity, J/(mol K)',
      });
      line(ctx, plot.left, plot.y(LIMIT), plot.left + plot.width, plot.y(LIMIT), INK.other, 2);
      label(ctx, 'classical: 3R', plot.left + plot.width - 6, plot.y(LIMIT) - 11, INK.other, 'right');
      const grid = Array.from({ length: 181 }, (_, i) => (top * i) / 180);
      const curve = (model: 'debye' | 'einstein', colour: string, width: number, dash: number[]) =>
        drawCurve(ctx, plot, grid.map((x): [number, number] => [x, x === 0 ? 0 : plain ? solidCapacity(model, x, theta, gamma) : solidCapacity(model, x, 1)]), colour, width, dash);
      curve('einstein', INK.entropy, 2, [3, 4]);
      curve('debye', INK.exact, 2.5, [7, 4]);
      clipped(ctx, plot, () => {
        SOLIDS.forEach((s, i) => {
          if (plain && i !== which) return;
          s.data.forEach(([T, c]) => disc(ctx, plot.x(plain ? T : T / thetas[i]), plot.y(c), 4, plain ? INK.measured : COLOURS[i]));
        });
        if (plain) grip(ctx, plot.x(HALF * theta), plot.y(LIMIT / 2), INK.accent, held);
      });
    },
    [which, thetas, view, electrons, held],
  );
  const drag = useDrag(
    (x) => {
      const el = chartRef.current;
      if (el && plain) setTheta(Math.round(makePlot(el.clientWidth, el.clientHeight, [0, limit], [0, 32], MARGIN).xInv(x) / HALF));
    },
    () => setHeld(plain),
  );

  const best = solidMisfit(solid, 'debye', theta, gamma);
  const other = solidMisfit(solid, 'einstein', theta, gamma);
  return (
    <div>
      <canvas
        ref={chartRef}
        style={{ background: INK.background }}
        className={`h-[340px] w-full touch-pan-y ${plain ? 'cursor-ew-resize' : ''}`}
        role="img"
        aria-label={`Measured heat capacity of ${solid.name.toLowerCase()} with the curves of Debye and Einstein for θ = ${Math.round(theta)} kelvin.`}
        {...drag}
        onPointerUp={() => {
          drag.onPointerUp();
          setHeld(false);
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SOLIDS.map((s, i) => ({ value: i, label: s.name }))} value={which} onValueChange={setWhich} aria-label="Which solid" />
          <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="Which axes" />
          <ToggleButton
            pressed={electrons}
            onPressedChange={(v) => {
              setElectrons(v);
              if (v) setView('log');
            }}
            disabled={view === 'all'}
            tone="cyan"
          >
            Add the electrons’ share
          </ToggleButton>
          <ActionButton onClick={() => setThetas(SOLIDS.map((s) => s.theta))}>Tabulated θ</ActionButton>
        </div>
        <LabeledSlider
          label={plain ? 'Debye temperature θ (or drag the red handle)' : 'Debye temperature θ'}
          value={Math.log10(theta)}
          displayValue={`${Math.round(theta)} K`}
          min={TH.lo}
          max={TH.hi}
          step={0.005}
          onValueChange={(v) => setTheta(10 ** v)}
          tone="rose"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(best, 2)} J/(mol K)`} label="typical miss of Debye’s curve at this θ" tone="teal" />
          <DemoStat value={`${fixed(other, 2)} J/(mol K)`} label="typical miss of Einstein’s" tone="purple" />
          <DemoStat value={`${fixed(LIMIT, 2)} J/(mol K)`} label="3R, the classical answer at every temperature" tone="emerald" />
          <DemoStat value={sig(solidCapacity('debye', 293, theta, gamma) / LIMIT, 2)} label="of that at room temperature, by Debye’s curve" tone="teal" />
        </div>
        <DemoCallout>
          {electrons && view === 'log'
            ? solid.gamma > 0
              ? 'At one or two kelvin hardly a vibration is stirring, and the straight stretch left over is the electrons: their share falls only as T, the vibrations’ as its cube. That the electrons’ share is so small at room temperature is the subject of the next demo.'
              : 'Diamond has no free electrons, and needs no such term.'
            : view === 'all'
              ? 'Divide each temperature by one number per substance, and soft lead, copper and the hardest of crystals fall nearly on one curve.'
              : view === 'log'
                ? 'Both freeze, but Einstein’s curve, with a single frequency for every atom, falls off a cliff. The points fall as the cube of the temperature, as Debye’s curve does, because a real solid has slow waves with small quanta that can still be bought when it is very cold.'
                : solid.name === 'Diamond'
                  ? 'Light atoms and stiff bonds make fast vibrations with dear quanta, so at room temperature most of diamond’s vibrations are still frozen. The tabulated θ was fitted to the coldest points; nearer 1900 K does better for warm ones. One number is not a whole crystal.'
                  : 'A vibration whose quantum is far above kT holds next to nothing, like the waves in the oven. Warm, every one holds kT and the total is 3R. The tabulated θ was fitted to the coldest points; drag it a tenth or so lower to fit the warm ones. Where real points pass 3R, it is because they are measured at constant pressure, and because no vibration is perfectly regular.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            Debye
          </Key>
          <Key colour={INK.entropy} dashed>
            Einstein
          </Key>
          <Key colour={INK.other}>classical</Key>
          {view === 'all' ? (
            SOLIDS.map((s, i) => (
              <Key key={s.name} colour={COLOURS[i]}>
                {s.name.toLowerCase()}, measured
              </Key>
            ))
          ) : (
            <Key colour={INK.measured}>measured</Key>
          )}
        </Legend>
        <DemoNote>
          SI units. Points are published measurements at constant pressure: copper from White and Collocott (1984), lead and diamond from NBS Monograph 21 (1960). The curves are formulas at constant volume.
          Einstein’s frequency is tied to Debye’s so that the two agree when warm. Starting values of θ are the standard table’s.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
