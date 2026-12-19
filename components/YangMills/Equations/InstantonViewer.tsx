'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { lumpCharge, lumpDensity, type Lump } from '@/lib/yang-mills/instanton';
import { Chart } from '../shared/Chart';
import { FieldCanvas } from '../shared/FieldCanvas';
import { C } from '../shared/palette';

const START: Lump[] = [{ t: 0, rho: 1 }, { t: 2, rho: 0.7 }, { t: -2.2, rho: 0.8 }];
const HALF_T = 4;
const HALF_R = 1.6;
const NX = 160;
const NY = 64;

/** Instantons placed along an axis, with their density computed and integrated. */
export function InstantonViewer() {
  const [all, setAll] = useState(START);
  const [count, setCount] = useState(1);
  const [pick, setPick] = useState(0);
  const lumps = useMemo(() => all.slice(0, count), [all, count]);
  const chosen = Math.min(pick, count - 1);
  const charge = useMemo(() => lumpCharge(lumps, 200), [lumps]);
  const axis = useMemo(() => Array.from({ length: 240 }, (_, i) => -HALF_T + ((i + 0.5) * 2 * HALF_T) / 240).map((t) => [t, lumpDensity(lumps, t, 0)] as const), [lumps]);
  const top = Math.max(...axis.map((p) => p[1]));
  const set = (change: Partial<Lump>) => setAll((a) => a.map((l, i) => (i === chosen ? { ...l, ...change } : l)));
  const paint = useMemo(
    () => (out: Uint8ClampedArray) => {
      for (let j = 0; j < NY; j++) {
        for (let i = 0; i < NX; i++) {
          const t = -HALF_T + ((i + 0.5) * 2 * HALF_T) / NX;
          const r = Math.abs(HALF_R - ((j + 0.5) * 2 * HALF_R) / NY);
          const b = Math.min(1, Math.sqrt(Math.max(0, lumpDensity(lumps, t, r)) / top));
          out.set([10 + 241 * b, 10 + 170 * b * b, 26 + 34 * b, 255], 4 * (j * NX + i));
        }
      }
    },
    [lumps, top],
  );
  const closest = Math.min(Infinity, ...lumps.flatMap((a, i) => lumps.slice(i + 1).map((b) => Math.abs(a.t - b.t) / (a.rho + b.rho))));

  return (
    <DemoFrame>
      <FieldCanvas nx={NX} ny={NY} paint={paint} version={0} label="Density of the instanton field in a plane through the axis on which the centres lie" />
      <Chart label="Density along the axis" x={[-HALF_T, HALF_T]} y={[0, top * 1.08]} xLabel="position along the axis" yLabel="density on the axis" height={190} series={[{ kind: 'line', color: C.gauge, points: axis }]} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <OptionGroup aria-label="How many instantons" options={[1, 2, 3].map((n) => ({ value: n, label: n === 1 ? '1 instanton' : `${n} instantons` }))} value={count} onValueChange={setCount} />
          {count > 1 && <OptionGroup aria-label="Which one to change" options={Array.from({ length: count }, (_, i) => ({ value: i, label: `Change ${['first', 'second', 'third'][i]}` }))} value={chosen} onValueChange={setPick} />}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size ρ" value={all[chosen].rho} displayValue={all[chosen].rho.toFixed(2)} min={0.3} max={2} step={0.05} onValueChange={(rho) => set({ rho })} />
          <LabeledSlider label="Position" value={all[chosen].t} displayValue={all[chosen].t.toFixed(1)} min={-3} max={3} step={0.1} onValueChange={(t) => set({ t })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={charge.toFixed(3)} label="charge, integrated over ℝ⁴" tone="emerald" />
          <DemoStat value={`${(charge * 8 * Math.PI ** 2).toFixed(1)} / g²`} label={`action (8π² = ${(8 * Math.PI ** 2).toFixed(2)} each)`} />
        </div>
        <DemoCallout>
          {count === 1 ? (
            <><strong>Any size, same action.</strong> Make it small and the peak grows as 1/ρ⁴, but the total stays at 8π²/g². The classical equations have no preferred length. That is the property the quantum theory must lose if it is to have a mass.</>
          ) : closest < 0.25 ? (
            <><strong>They have merged, and the charge is still {count}.</strong> Two centres at one point would give a single larger instanton in this family, so the count is lost only at exact coincidence. Pull them apart.</>
          ) : (
            <><strong>Charge {count}, wherever you put them.</strong> Moving the lumps changes the density everywhere and the integral not at all. Instantons exert no force on one another, because every arrangement has the same action.</>
          )}
        </DemoCallout>
        <DemoNote>
          The fields are ’t Hooft’s family with centres on one line. The density is computed from the field’s derivatives and integrated on a grid of 200 × 200 points that covers all of space, so the total is
          within about 1% of a whole number.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
