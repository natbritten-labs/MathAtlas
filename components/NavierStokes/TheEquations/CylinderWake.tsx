'use client';

import React, { useCallback, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CylinderFlow, roshkoStrouhal } from '@/lib/navier-stokes/lattice-boltzmann';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * Flow past a cylinder by the lattice Boltzmann method: the Reynolds number decides whether the
 * wake is steady or sheds a vortex street, and the shedding frequency is measured from a probe.
 */

const RE = [10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200];
const WINDOW = 5000;

export function CylinderWake({ nx = 220, ny = 80 }: { nx?: number; ny?: number }) {
  const [reIndex, setReIndex] = useState(7);
  const [running, setRunning] = useState(true);
  const [, rebuild] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const flow = useRef<CylinderFlow | null>(null);
  const re = RE[reIndex];
  if (!flow.current || flow.current.reynolds !== re) flow.current = new CylinderFlow({ nx, ny, reynolds: re });
  const advance = useCallback(() => {
    const f = flow.current;
    if (!f || f.unstable) return false;
    f.step();
    return true;
  }, []);
  const tick = useStepper(box, running, advance, 10);
  const f = flow.current;
  const st = f.probe.length > 3000 ? f.strouhal(WINDOW) : null;
  const signal: [number, number][] = [];
  const from = Math.max(0, f.probe.length - WINDOW);
  // Time in units of D/U, velocity in units of U.
  for (let i = from; i < f.probe.length; i += 10) signal.push([(i * f.speed) / f.diameter, f.probe[i]]);
  const now = (f.probe.length * f.speed) / f.diameter;
  const overlay = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const c = flow.current!;
      const s = w / c.nx;
      ctx.beginPath();
      ctx.arc((c.cx + 0.5) * s, h - (c.cy + 0.5) * s, (c.diameter / 2) * s, 0, 2 * Math.PI);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      ctx.beginPath();
      ctx.arc((c.probeX + 0.5) * s, h - (c.probeY + 0.5) * s, 3, 0, 2 * Math.PI);
      ctx.fillStyle = INK.highlight;
      ctx.fill();
    },
    [],
  );

  let callout: string;
  if (f.unstable) callout = 'The simulation became unstable at this setting. Press Start again, or choose a lower Reynolds number.';
  else if (st)
    callout = `The wake is shedding vortices, orange and blue in turn: a Kármán vortex street. Measured over the last ${st.periods} cycles, the Strouhal number is ${st.st.toFixed(3)}. ${re >= 50 && re <= 150 ? `Roshko’s fit to wind-tunnel data gives ${roshkoStrouhal(re).toFixed(3)} for a cylinder in open flow; walls this close squeeze the flow past and raise it.` : 'Roshko’s simple fit covers Reynolds numbers from 50 to 150.'}`;
  else if (re < 45)
    callout = `At Re = ${re} viscosity wins. Any wobble left from the start dies away and the wake settles into a steady, symmetric pair of eddies. Raise the Reynolds number past about 47 to see it lose its balance.`;
  else callout = `At Re = ${re} the steady wake is unstable. Give it a moment: the small starting nudge grows until vortices peel off alternate sides.`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        <FieldCanvas field={f.vorticity()} nx={f.nx} ny={f.ny} scale={2.5} revision={tick} label="Vorticity behind a cylinder: orange anticlockwise, blue clockwise." overlay={overlay} />
        <LineChart
          label="Cross-stream velocity at the probe behind the cylinder."
          series={[{ points: signal, color: INK.highlight }]}
          xDomain={[(from * f.speed) / f.diameter, Math.max(1, now)]}
          yDomain={[-1, 1.5]}
          height={150}
          xLabel="time, in units of D/U"
          yLabel="sideways velocity at the yellow probe"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Reynolds number Re = UD/ν" value={reIndex} min={0} max={RE.length - 1} displayValue={String(re)} onValueChange={(v) => setReIndex(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              flow.current = null;
              rebuild((k) => k + 1);
            }}
          >
            Start again
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={now.toFixed(1)} label="Time (D/U)" />
          <DemoStat value={st ? st.st.toFixed(3) : '—'} label="Measured Strouhal number fD/U" tone="amber" />
          <DemoStat value={re >= 50 && re <= 150 ? roshkoStrouhal(re).toFixed(3) : '—'} label="Roshko’s fit, 1954" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A different solver from the others in this module: the lattice Boltzmann method on {f.nx} × {f.ny} cells, which handles a solid obstacle easily. The cylinder is{' '}
          {f.diameter} cells across in a channel {f.ny} cells wide whose top and bottom edges join up. The roughly round cylinder and the narrow channel make the
          measured numbers approximate.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
