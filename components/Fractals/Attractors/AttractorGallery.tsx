'use client';

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { DemoShare } from '@/components/shared/DemoShare';
import { choice, numeric } from '@/lib/share/demo';
import { ATTRACTORS_3D, type Flow } from '@/lib/fractals/attractors';
import { fieldOf, kaplanYorke, lyapunovSpectrum, trajectory, type Vec3 } from '@/lib/fractals/flows';
import { DemoCallout, INK, PlayButtons, count, useSimLoop } from '../shared/kit';
import { OrbitScene } from '../shared/OrbitScene';

const LONGEST = 50000;
const COLOURINGS = ['speed', 'position', 'time'] as const;
type Colouring = (typeof COLOURINGS)[number];

/** Dark blue through teal to pale gold, with no reading of red against green. */
function ramp(t: number): [number, number, number] {
  const stops = [[0.18, 0.3, 0.75], [0.17, 0.83, 0.75], [0.98, 0.8, 0.3]];
  const k = Math.min(1, Math.floor(t * 2));
  const f = Math.min(1, t * 2 - k);
  return [0, 1, 2].map((i) => stops[k][i] + f * (stops[k + 1][i] - stops[k][i])) as [number, number, number];
}

function colourOrbit(points: Float32Array, how: Colouring): Float32Array {
  const n = points.length / 3;
  const value = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    if (how === 'time') value[k] = k;
    else if (how === 'position') value[k] = points[3 * k + 2];
    else {
      const j = Math.min(n - 1, k + 1);
      const i = Math.max(0, j - 1);
      value[k] = Math.hypot(points[3 * j] - points[3 * i], points[3 * j + 1] - points[3 * i + 1], points[3 * j + 2] - points[3 * i + 2]);
    }
  }
  // By rank between the 2nd and 98th hundredths, or one fast burst would leave the rest one colour.
  const sorted = Float32Array.from(value).sort();
  const [lo, hi] = [sorted[Math.floor(0.02 * (n - 1))], sorted[Math.floor(0.98 * (n - 1))]];
  const out = new Float32Array(3 * n);
  for (let k = 0; k < n; k++) out.set(ramp(Math.max(0, Math.min(1, (value[k] - lo) / (hi - lo || 1)))), 3 * k);
  return out;
}

/** The middle exponent of a flow is exactly zero in theory; a run this short gives it to a few hundredths. */
const signed = (v: number, k: number) => (k === 1 && Math.abs(v) < 0.05 ? '≈0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`);

/** Eight flows that settle on strange attractors, each with its exponents measured. */
export function AttractorGallery() {
  const [system, setSystem] = useState<Flow>(ATTRACTORS_3D[4]);
  const [trail, setTrail] = useState(20000);
  const [colouring, setColouring] = useState<Colouring>('speed');
  const [running, setRunning] = useState(false);
  const shown = useRef(trail);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    shown.current = Math.min(trail, shown.current + dt * Math.max(300, trail / 14));
    if (shown.current >= trail) setRunning(false);
  }, running, box);
  useEffect(() => {
    shown.current = trail;
    setRunning(false);
  }, [system, trail]);

  const orbits = useMemo(() => {
    const points = trajectory(fieldOf(system), system.start as Vec3, system.step, trail, 4000);
    return [{ points, colour: INK.shape, colours: colourOrbit(points, colouring) }];
  }, [system, trail, colouring]);
  const slow = useDeferredValue(system);
  const rates = useMemo(() => lyapunovSpectrum(fieldOf(slow), slow.start as Vec3, 40000 * slow.step, slow.step, 4000 * slow.step), [slow]);

  return (
    <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
      <div ref={box}>
        <OrbitScene orbits={orbits} id={`${system.name} ${trail} ${colouring}`} shown={shown} label={`Orbit on the ${system.name} attractor`} height={420} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="System" value={system.name} onValueChange={(name) => setSystem(ATTRACTORS_3D.find((s) => s.name === name)!)} options={ATTRACTORS_3D.map((s) => ({ value: s.name, label: s.name }))} />
        <div className="space-y-1 text-sm">
          <p>{system.description}</p>
          <p className="font-serif text-muted-foreground">{system.equations.map((e) => <span key={e} className="mr-5 inline-block">{e}</span>)}</p>
          <p className="font-mono text-xs text-muted-foreground">{Object.entries(system.params).map(([k, v]) => `${({ sigma: 'σ', rho: 'ρ', beta: 'β' } as Record<string, string>)[k] ?? k} = ${Number(v.toFixed(4))}`).join(', ')}</p>
        </div>
        <PlayButtons running={running} onToggle={() => {
          if (!running && shown.current >= trail) shown.current = 0;
          setRunning(!running);
        }}>
          <OptionGroup aria-label="Colour by" value={colouring} onValueChange={setColouring} options={COLOURINGS.map((c) => ({ value: c, label: { speed: 'Speed', position: 'Height', time: 'Time' }[c] }))} />
        </PlayButtons>
        <LabeledSlider label="Length of the orbit, in steps" displayValue={count(trail)} value={trail} min={1000} max={LONGEST} step={1000} onValueChange={setTrail} />
        <div className="grid grid-cols-[3fr_2fr] gap-3">
          <DemoStat value={rates ? rates.map(signed).join(' ') : '—'} label="Lyapunov exponents, per unit of time" tone="amber" />
          <DemoStat value={rates ? kaplanYorke(rates).toFixed(2) : '—'} label="dimension they suggest (Kaplan and Yorke)" />
        </div>
        <DemoCallout>
          {!rates
            ? 'This orbit ran away.'
            : rates[0] < 0.01
              ? 'The largest exponent came out close to zero in this run, so the chaos here is too weak for so short a measurement.'
              : `One exponent is positive, so nearby orbits part. One is zero: along the orbit itself nothing grows or shrinks. The last is negative and the strongest${Math.abs(rates[2]) < rates[0] + 0.1 ? ', though not by much,' : ','} so the orbits are pressed on to a thin set. All three signs together make a strange attractor. The colours run from blue (low) through teal to gold (high).`}
        </DemoCallout>
      </DemoControls>
      <DemoShare name="attractors-3d" fields={() => [
        choice('system', system, ATTRACTORS_3D, setSystem),
        numeric('trail', trail, 1000, LONGEST, (n) => setTrail(Math.round(n))),
        choice('color', colouring, COLOURINGS, setColouring),
      ]} />
    </div>
  );
}
