'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { energy, meanRadius, orbitalName, type Orbital } from '@/lib/quantum-mechanics/hydrogen';
import { BOHR } from '@/lib/quantum-mechanics/units';
import { DemoCallout, Legend, PhaseKey, PlayButtons, clamp, fmt, useSimLoop } from '../shared/kit';
import { OrbitalView } from '../shared/OrbitalView';
import type { View } from '../shared/Turntable';

/** Any orbital up to n = 5, as a cloud to turn and cut. */

export function OrbitalDemo() {
  const [n, setN] = useState(4);
  const [l, setL] = useState(2);
  const [m, setM] = useState(1);
  const [real, setReal] = useState(true);
  const [cut, setCut] = useState(false);
  const [view, setView] = useState<View>({ turn: 0.6, tilt: 0.3 });
  const [exposure, setExposure] = useState(1);
  const [running, setRunning] = useState(true);
  const [clock, setClock] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setClock((c) => (c + Math.min(dt, 0.05) * 1.2) % (2 * Math.PI)), running, box);
  const o = useMemo<Orbital>(() => ({ n, l, m, real }), [n, l, m, real]);
  const weights = useMemo((): [number, number, number, number] => [Math.cos(clock), Math.sin(clock), 0, 0], [clock]);
  const shells = n - l - 1;
  const change = (nn: number, ll: number, mm: number) => {
    const L = clamp(ll, 0, nn - 1);
    setN(nn);
    setL(L);
    setM(clamp(mm, -L, L));
  };

  return (
    <DemoFrame>
      <div ref={box} className="bg-[#0a0a1a]">
        <OrbitalView a={o} weights={weights} view={view} onView={setView} cut={cut} exposure={exposure} name={`Cloud of the hydrogen state with n ${n}, l ${l}, m ${m}: ${shells} spherical and ${l} other nodal surfaces`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ToggleButton pressed={cut} onPressedChange={setCut}>
            Cut it in half
          </ToggleButton>
          <ToggleButton pressed={real} onPressedChange={setReal}>
            Standing waves (chemists’ orbitals)
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <LabeledSlider label="n" value={n} min={1} max={5} onValueChange={(v) => change(v, l, m)} />
          <LabeledSlider label="l" value={l} min={0} max={Math.max(1, n - 1)} disabled={n === 1} onValueChange={(v) => change(n, v, m)} />
          <LabeledSlider label="m" value={m} displayValue={fmt(m, 0)} min={-Math.max(1, l)} max={Math.max(1, l)} disabled={l === 0} onValueChange={(v) => change(n, l, v)} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <LabeledSlider label="Tilt" value={Math.round((view.tilt * 180) / Math.PI)} displayValue={`${fmt((view.tilt * 180) / Math.PI, 0)}°`} min={-90} max={90} onValueChange={(v) => setView({ ...view, tilt: (v * Math.PI) / 180 })} />
          <LabeledSlider label="Brightness" value={Math.log2(exposure)} displayValue={`× ${fmt(exposure, exposure < 1 ? 2 : 0)}`} min={-2} max={5} step={1} onValueChange={(v) => setExposure(2 ** v)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={<MathText>{orbitalName(o).replace(', m', ' m')}</MathText>} label="name" />
          <DemoStat value={`${fmt(energy(n), 2)} eV`} label="energy, set by n alone" />
          <DemoStat value={`${fmt(meanRadius(n, l) * BOHR, 2)} nm`} label="average distance from the nucleus" />
        </div>
        <DemoCallout>
          {n === 1 ? (
            <>The lowest state is a round cloud, densest at the nucleus. The electron is not circling: this state has no angular momentum at all.</>
          ) : (
            <>
              A state with n = {n} has n − 1 = {n - 1} {n === 2 ? 'surface' : 'surfaces'} where the wave is zero. Here {shells === 0 ? 'none is a sphere' : shells === 1 ? 'one is a sphere' : `${shells} are spheres`}
              {l === 0 ? ', so the cloud is a set of nested shells.' : ` and ${l === 1 ? 'one passes' : `${l} pass`} through the nucleus${!real && m !== 0 ? ', counting one for each turn of phase round the axis' : ''}.`} {shells > 0 && !cut ? 'Cut it in half to see inside.' : !real && m !== 0 ? 'The colours run round the axis: this state carries angular momentum.' : ''}
            </>
          )}
        </DemoCallout>
        <Legend>
          <PhaseKey />
        </Legend>
        <DemoNote>
          Computed from the exact solution and drawn as fog, thicker where the electron is likelier to be found. The colours turn together at the rate of the energy, slowed more than a hundred million million times. Raise the brightness to see faint outer parts. Drag sideways to turn it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
