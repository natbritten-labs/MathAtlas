'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import type { FlowOptions } from '@/lib/navier-stokes/flow2d';
import { FieldCanvas } from '../shared/FieldCanvas';
import { fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useFlowSim } from '../shared/useFlowSim';
import { defaultGrid } from '../shared/useStepper';
import { START_OPTIONS, startFlow } from '../TheProblem/StirTheFluid';

/**
 * The 2D solver with each term of the equations on a switch: advection, pressure, viscosity and an
 * outside force. The divergence view shows what the pressure is for: with it off, the flow
 * compresses.
 */

type Start = 'shear' | 'eddies' | 'pair';
type View = 'vorticity' | 'divergence';

const FORCE: FlowOptions['forcing'] = { kind: 'kolmogorov', k: 4, amplitude: 0.3 };
const NONE: FlowOptions['forcing'] = { kind: 'none' };
const NU = 0.004;

function maxAbs(a: ArrayLike<number>): number {
  let m = 0;
  for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i]));
  return m;
}

export function TermToggles({ grid }: { grid?: number }) {
  const n = useMemo(() => grid ?? defaultGrid(), [grid]);
  const [start, setStart] = useState<Start>('eddies');
  const [view, setView] = useState<View>('vorticity');
  const [advection, setAdvection] = useState(true);
  const [pressure, setPressure] = useState(true);
  const [viscosity, setViscosity] = useState(true);
  const [force, setForce] = useState(false);
  const [running, setRunning] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const sim = useFlowSim(
    box,
    { n, nu: viscosity ? NU : 0, advection, pressure, forcing: force ? FORCE : NONE, start: (m) => startFlow(start, m), dtMax: 0.05 },
    running,
  );
  const { flow } = sim;
  const d = flow.diagnostics();
  const field = view === 'vorticity' ? flow.vorticity() : flow.divergence();
  const div = d.divergence;
  const first = sim.history[0];
  const scale = view === 'vorticity' ? Math.max(0.2, (first?.maxVorticity ?? 1) * 0.3, d.maxVorticity * 0.8) : Math.max(0.05, maxAbs(field));

  const restart = (s: Start) => {
    setStart(s);
    setTimeout(() => sim.reset(), 0);
  };

  let callout: string;
  if (flow.broken)
    callout = `The solver has stopped at t = ${d.t.toFixed(2)}: the velocity developed gradients sharper than the ${n} × ${n} grid can hold. With the pressure off, nothing stops fast fluid running into slow fluid, and without viscosity nothing smooths the pile-up. Press Reset.`;
  else if (!pressure)
    callout = `Pressure is off, so nothing keeps the fluid incompressible: the divergence ∇·u, which should be zero, now has size ${fmt(div)}. Switch to the divergence view to see where fluid is spreading out (orange) and piling up (blue).`;
  else if (!advection)
    callout = `Advection is off, so the fluid no longer carries its own motion along: every eddy stays where it is and just fades under viscosity. The equations have become linear, and linear equations cannot create the fine structure a singularity needs.`;
  else if (!viscosity && !force)
    callout = `Viscosity is off: these are the Euler equations. Energy is conserved (${fmt(d.energy)} now against ${fmt(first.energy)} at the start), while the fine structure keeps sharpening until it reaches the grid scale.`;
  else if (force)
    callout = `The force pushes the fluid in alternating bands, putting in ${fmt(d.injected)} units of energy so far while viscosity has removed ${fmt(d.dissipated)}. The pressure still holds the divergence at ${fmt(div)}, rounding error.`;
  else
    callout = `All four terms are on. The pressure holds the divergence at ${fmt(div)}, which is rounding error, and viscosity has turned ${fmt(d.dissipated)} of the energy into heat. Switch a term off to see what it was doing.`;

  return (
    <DemoFrame>
      <div ref={box} className="p-3" style={{ background: INK.background }}>
        <FieldCanvas
          field={field}
          nx={n}
          scale={scale}
          revision={sim.tick}
          label={view === 'vorticity' ? 'Vorticity of the flow: orange anticlockwise, blue clockwise.' : 'Divergence of the velocity: orange where fluid spreads out, blue where it piles up.'}
          onStir={(x, y, dx, dy) => sim.stir(x, y, dx, dy)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Terms of the equations">
          <ToggleButton pressed={advection} onPressedChange={setAdvection}>
            Advection (u·∇)u
          </ToggleButton>
          <ToggleButton pressed={pressure} onPressedChange={setPressure}>
            Pressure −∇p
          </ToggleButton>
          <ToggleButton pressed={viscosity} onPressedChange={setViscosity}>
            Viscosity νΔu
          </ToggleButton>
          <ToggleButton pressed={force} onPressedChange={setForce}>
            Force f
          </ToggleButton>
        </div>
        <OptionGroup aria-label="Starting flow" options={START_OPTIONS.filter((o) => o.value !== 'still') as { value: Start; label: string }[]} value={start} onValueChange={restart} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="View"
            options={[
              { value: 'vorticity', label: 'Vorticity' },
              { value: 'divergence', label: 'Divergence' },
            ]}
            value={view}
            onValueChange={setView}
          />
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => restart(start)}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={d.t.toFixed(2)} label="Time" />
          <DemoStat value={fmt(d.energy)} label="Energy" tone="emerald" />
          <DemoStat value={fmt(d.maxVorticity)} label="Largest |ω|" tone="amber" />
          <DemoStat value={fmt(div)} label="Size of ∇·u (r.m.s.)" tone="rose" alarming={!pressure && div > 1e-6} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A pseudo-spectral solver on a {n} × {n} periodic grid, ν = {NU} when viscosity is on. The force is f = 0.3 sin(4y) in the x direction. Drag across the picture
          (or focus it and use the arrow keys) to stir.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
