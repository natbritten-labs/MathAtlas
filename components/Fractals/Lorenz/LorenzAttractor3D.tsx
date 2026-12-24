'use client';

import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { DemoShare } from '@/components/shared/DemoShare';
import { choice, numeric } from '@/lib/share/demo';
import { ATTRACTORS_3D } from '@/lib/fractals/attractors';
import { fieldOf, lyapunovSpectrum, trajectory } from '@/lib/fractals/flows';
import { DemoCallout, INK, PlayButtons, useSimLoop } from '../shared/kit';
import { OrbitScene } from '../shared/OrbitScene';

const LORENZ = ATTRACTORS_3D[0];
const STEPS = 12000;
const H = LORENZ.step;
const NUDGE = 0.001;
const fixed = (v: number, d: number) => v.toFixed(d).replace('-', '−');

/** Lorenz's butterfly, with its three numbers open to change. */
export function LorenzAttractor3D() {
  const [sigma, setSigma] = useState(10);
  const [rho, setRho] = useState(28);
  const [beta, setBeta] = useState(8 / 3);
  const [second, setSecond] = useState(false);
  const [running, setRunning] = useState(false);
  const [time, setTime] = useState(STEPS * H);
  const shown = useRef(STEPS);
  const box = useRef<HTMLDivElement>(null);
  const seek = (t: number) => {
    shown.current = t / H;
    setTime(t);
  };
  useSimLoop((dt) => {
    const t = Math.min(STEPS * H, shown.current * H + 1.6 * dt);
    seek(t);
    if (t >= STEPS * H) setRunning(false);
  }, running, box);

  const params = useMemo(() => ({ sigma, rho, beta }), [sigma, rho, beta]);
  const orbits = useMemo(() => {
    const f = fieldOf(LORENZ, params);
    return [
      { points: trajectory(f, [1, 1, 20], H, STEPS), colour: INK.shape },
      ...(second ? [{ points: trajectory(f, [1 + NUDGE, 1, 20], H, STEPS), colour: INK.point }] : []),
    ];
  }, [params, second]);
  const slow = useDeferredValue(params);
  const rate = useMemo(() => lyapunovSpectrum(fieldOf(LORENZ, slow), [1, 1, 20], 80, 0.01, 40)?.[0] ?? null, [slow]);
  // Above this the two resting points beside the origin repel (for σ > β + 1).
  const edge = sigma > beta + 1 ? (sigma * (sigma + beta + 3)) / (sigma - beta - 1) : Infinity;
  const chaotic = rate !== null && rate > 0.05;

  return (
    <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
      <div ref={box}>
        <OrbitScene orbits={orbits} id={`${sigma} ${rho} ${beta} ${second}`} shown={shown} label="Orbit of the Lorenz system in three dimensions" />
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => (time >= STEPS * H && seek(0), setRunning(!running))}>
          <ToggleButton pressed={second} onPressedChange={(v) => (setSecond(v), v && (seek(0), setRunning(true)))}>Second start, {NUDGE} away (amber)</ToggleButton>
          <ActionButton onClick={() => (setSigma(10), setRho(28), setBeta(8 / 3))}>Lorenz’s values</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Time" displayValue={time.toFixed(1)} value={time} min={0} max={STEPS * H} step={0.1} onValueChange={(v) => (setRunning(false), seek(v))} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="ρ, how hard it is heated" displayValue={rho.toFixed(1)} value={rho} min={0} max={50} step={0.1} onValueChange={setRho} />
          <LabeledSlider label="σ" displayValue={sigma.toFixed(1)} value={sigma} min={1} max={20} step={0.1} onValueChange={setSigma} />
          <LabeledSlider label="β" displayValue={beta.toFixed(2)} value={beta} min={0.5} max={5} step={0.01} onValueChange={setBeta} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={rate === null ? '—' : fixed(Math.abs(rate) < 0.005 ? 0 : rate, 2)} label="largest Lyapunov exponent, per unit of time" tone="amber" />
          <DemoStat value={Number.isFinite(edge) ? edge.toFixed(2) : 'never'} label="ρ at which the resting points start to repel" />
        </div>
        <DemoCallout>
          {second && chaotic
            ? time < 6
              ? `Two orbits, ${NUDGE} apart at the start. The amber one is hidden behind the teal one, for now.`
              : 'The two have lost each other. They still trace the same butterfly, but at a given moment they can be on different wings.'
            : rho < 1
              ? 'With so little heating everything comes to rest at the origin: the air does not move at all.'
              : chaotic
                ? 'The orbit circles one wing, crosses over, circles the other, and never repeats. The number of turns on each wing follows no pattern that lasts.'
                : rho < edge
                  ? 'The orbit spirals in to a resting point, a steady roll of air. Raise ρ until it cannot rest.'
                  : 'No chaos was measured here: the orbit settles into a loop, or takes longer to settle than this demo waits.'}
        </DemoCallout>
      </DemoControls>
      <DemoShare name="lorenz" fields={() => [
        numeric('sigma', sigma, 1, 20, setSigma),
        numeric('rho', rho, 0, 50, setRho),
        numeric('beta', beta, 0.5, 5, setBeta),
        choice('second', second, [false, true], setSecond),
      ]} />
    </div>
  );
}
