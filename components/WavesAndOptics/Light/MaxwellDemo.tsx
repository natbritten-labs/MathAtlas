'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { EPSILON_0, Fdtd1D, MU_0, waveSpeed } from '@/lib/waves/light';
import { CanvasBox, INK, Key, Legend, PlayButtons, fmt, label, line, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Maxwell's equations stepped on a line. A changing electric field makes a magnetic one half a cell
 * away and the other way round (Yee's scheme), and a pulse runs off at the speed the two constants
 * set. It meets a slab of material whose permittivity the reader chooses.
 */

const N = 900;
const START = 130;
const SLAB0 = 430;
const SLAB1 = 760;
const COURANT = 0.5;
const STEPS = 6;
const ECHO_GONE = 2 * SLAB0 - START - 130;

export function MaxwellDemo() {
  const [eps, setEps] = useState(2.25);
  const [shape, setShape] = useState<'pulse' | 'wave'>('pulse');
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const sim = useRef<Fdtd1D | null>(null);
  const marks = useRef<{ t0: number; x0: number; inVacuum: number; s0: number; xs: number; inSlab: number; reflected: number }>({ t0: 0, x0: 0, inVacuum: NaN, s0: NaN, xs: 0, inSlab: NaN, reflected: NaN });

  const build = (e: number, sh: 'pulse' | 'wave') => {
    const f = new Fdtd1D(N, COURANT);
    for (let i = SLAB0; i < SLAB1; i++) f.epsR[i] = e;
    f.pulse(START, sh === 'pulse' ? 22 : 44, sh === 'pulse' ? 0 : 0.22);
    sim.current = f;
    marks.current = { t0: 0, x0: START, inVacuum: NaN, s0: NaN, xs: 0, inSlab: NaN, reflected: NaN };
  };
  if (!sim.current) build(eps, shape);

  const n = Math.sqrt(eps);
  const measure = () => {
    const f = sim.current!;
    const m = marks.current;
    // In vacuum: the energy centre of the pulse before it reaches the slab.
    const centre = (from: number, to: number) => {
      let w = 0;
      let x = 0;
      for (let i = from; i < to; i++) {
        const e2 = f.E[i] * f.E[i];
        w += e2;
        x += e2 * i;
      }
      return w > 1e-9 ? x / w : NaN;
    };
    if (f.t > 60 && f.t < SLAB0 - START - 130) m.inVacuum = (centre(0, SLAB0 - 1) - START) / f.t;
    // Inside the slab: from when the whole pulse has entered to just before it leaves.
    const enter = SLAB0 - START + 130;
    const leave = SLAB0 - START + (SLAB1 - SLAB0) * n - 130;
    if (f.t > enter && f.t < leave) {
      const c = centre(SLAB0 + 1, SLAB1);
      if (Number.isNaN(m.s0)) {
        m.s0 = f.t;
        m.xs = c;
      } else if (f.t - m.s0 > 30) m.inSlab = (c - m.xs) / (f.t - m.s0);
    }
    // The echo, once it is clear of the face and before it runs off the left end.
    if (f.t > enter && f.t < ECHO_GONE) {
      let peak = 0;
      for (let i = 1; i < SLAB0 - 5; i++) if (Math.abs(f.E[i]) > Math.abs(peak)) peak = f.E[i];
      m.reflected = shape === 'pulse' ? peak : Math.abs(peak);
    }
  };

  useSimLoop(
    () => {
      const f = sim.current!;
      for (let k = 0; k < STEPS; k++) f.step();
      measure();
      if (f.t > SLAB0 - START + (SLAB1 - SLAB0) * n + 150) build(eps, shape);
      redraw();
    },
    running,
    box,
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      const f = sim.current!;
      const X = (i: number) => 8 + (i / (N - 1)) * (width - 16);
      const mid = [height * 0.3, height * 0.74];
      const amp = height * 0.17;
      ctx.fillStyle = `rgba(125, 211, 252, ${0.05 + 0.04 * (eps - 1)})`;
      ctx.fillRect(X(SLAB0), 0, X(SLAB1) - X(SLAB0), height);
      label(ctx, eps > 1.01 ? `material, n = ${fmt(n, 2)}` : 'empty space', (X(SLAB0) + X(SLAB1)) / 2, height - 12, INK.other, 'center');
      for (const y of mid) line(ctx, 8, y, width - 8, y, INK.grid, 1, [3, 4]);
      const e: [number, number][] = [];
      const h: [number, number][] = [];
      for (let i = 0; i < N; i++) {
        e.push([X(i), mid[0] - f.E[i] * amp]);
        h.push([X(i + 0.5), mid[1] + f.H[i] * amp * 0.8]);
      }
      polyline(ctx, e, INK.wave, 2.2);
      polyline(ctx, h, INK.other, 2.2);
      label(ctx, 'electric field', 10, 14, INK.wave);
      label(ctx, 'magnetic field', 10, height * 0.52, INK.other);
    },
    [tick, eps],
  );

  const m = marks.current;
  const r = (1 - n) / (1 + n);
  const restart = (e = eps, sh = shape) => {
    build(e, sh);
    redraw();
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[290px] w-full" role="img" aria-label="A pulse of electric and magnetic field moving right, slowing inside a slab of material" />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'pulse', label: 'A single pulse' },
            { value: 'wave', label: 'A burst of waves' },
          ]}
          value={shape}
          onValueChange={(v) => {
            setShape(v);
            restart(eps, v);
          }}
          aria-label="Shape of the light"
        />
        <PlayButtons running={running} onToggle={() => setRunning((v) => !v)} onReset={() => restart()} resetLabel="Send again" />
        <LabeledSlider
          label="Permittivity of the material, compared with empty space"
          value={eps}
          displayValue={`${fmt(eps, 2)}ε_0`}
          min={1}
          max={6}
          step={0.05}
          onValueChange={(v) => {
            setEps(v);
            restart(v);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(m.inVacuum) ? `${fmt(m.inVacuum, 3)} c` : '…'} label="measured speed in empty space" tone="amber" />
          <DemoStat value={Number.isFinite(m.inSlab) ? `${fmt(m.inSlab, 3)} c` : '…'} label="measured speed in the material" tone="amber" />
          <DemoStat value={`${fmt(1 / n, 3)} c`} label="predicted: 1/√ε_r" tone="teal" />
          <DemoStat value={Number.isFinite(m.reflected) ? `${fmt(m.reflected, 3)} / ${fmt(shape === 'pulse' ? r : Math.abs(r), 3)}` : '…'} label="echo height: measured / predicted" className="[&>*:first-child]:text-sm" />
        </div>
        <DemoCallout>
          From two constants measured with coils and capacitors, ε<sub>0</sub> = {(EPSILON_0 * 1e12).toFixed(4)} × 10⁻¹² F/m and μ<sub>0</sub> = {(MU_0 * 1e6).toFixed(5)} × 10⁻⁶ H/m, Maxwell’s equations predict waves at 1/√(ε
          <sub>0</sub>μ<sub>0</sub>) = {Math.round(waveSpeed(EPSILON_0, MU_0) / 1000).toLocaleString('en-US')} km/s. {eps > 1.01 ? `In a material with ${fmt(eps, 2)} times the permittivity they run ${fmt(n, 2)} times slower, and part of the wave echoes from the face.` : 'With no material there, nothing slows and nothing reflects.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>electric field</Key>
          <Key colour={INK.other}>magnetic field</Key>
        </Legend>
        <DemoNote>
          Maxwell’s equations in one dimension on {N} cells, by Yee’s method of 1966: each field is updated from differences of the other, half a step apart. Nothing in the program says how fast the wave should go. The magnetic field is
          drawn in the matching unit, so the two are equal in empty space.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
