'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { G_NEWTON } from '@/lib/mechanics/integrators';
import { MOON_MASS, WEIGHINGS, massFromOrbit } from '@/lib/mechanics/orbits';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { BODY_INK, Key, Legend, SimButtons, drawSun, line, namedArrow, ring, useRedraw } from './shared';

/** The third law put to use: the mass of the central body from the orbit of one satellite, M = 4π²a³/GT². */

type Choice = 0 | 1 | 2;
const CHOICES: { value: Choice; label: string }[] = [
  { value: 0, label: 'The Sun, from the Earth' },
  { value: 1, label: 'The Earth, from the Moon' },
  { value: 2, label: 'Jupiter, from Io' },
];
const CENTRE = ['Sun', 'Earth', 'Jupiter'];
const SATELLITE = ['Earth', 'Moon', 'Io'];
const SATELLITE_INK = [BODY_INK.Earth, '#e5e7eb', '#fde68a'];
const LAP_SECONDS = 8;

const thousands = (km: number) => Math.round(km).toLocaleString('en-GB');

export function WeighingPanel() {
  const [choice, setChoice] = useState<Choice>(0);
  const [aScale, setAScale] = useState(1);
  const [tScale, setTScale] = useState(1);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const angle = useRef(0.6);

  const advance = (dt: number) => {
    angle.current += (2 * Math.PI * dt) / (LAP_SECONDS * tScale);
    redraw();
  };
  useAnimationLoop(advance, running);

  const w = WEIGHINGS[choice];
  const aKm = w.aKm * aScale;
  const days = w.periodDays * tScale;
  const mass = massFromOrbit(aKm * 1000, days * 86400);
  const speed = (2 * Math.PI * aKm) / (days * 86400);
  const real = aScale === 1 && tScale === 1;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const orbit = Math.min(width, height) * 0.32 * aScale;
      ring(ctx, cx, cy, orbit, INK.bodySoft, 1.5);
      const size = 8 + 5 * Math.cbrt(mass / w.accepted);
      if (choice === 0) drawSun(ctx, cx, cy, size);
      else disc(ctx, cx, cy, size, BODY_INK[CENTRE[choice]]);
      label(ctx, `${CENTRE[choice]}: ${sig(mass, 4)} kg`, cx, cy + size + 16, INK.text, 'center');
      const sx = cx + orbit * Math.cos(angle.current);
      const sy = cy - orbit * Math.sin(angle.current);
      line(ctx, cx, cy, sx, sy, INK.muted, 1, [3, 4]);
      const reference = (2 * Math.PI * w.aKm) / (w.periodDays * 86400);
      const k = (48 * speed) / reference;
      namedArrow(ctx, sx, sy, -Math.sin(angle.current) * k, -Math.cos(angle.current) * k, INK.velocity, 'v', 2.5);
      const g = 46 * (speed / reference) ** 2 / aScale;
      namedArrow(ctx, sx, sy, -Math.cos(angle.current) * g, Math.sin(angle.current) * g, INK.force, 'gravity', 2.5, Math.max(20, orbit - size - 6));
      disc(ctx, sx, sy, 6, SATELLITE_INK[choice]);
      label(ctx, SATELLITE[choice], sx + 10, sy - 12, INK.text);
      label(ctx, 'sizes not to scale; the orbit drawn as a circle', 10, 14, INK.dim);
    },
    [tick, choice, aScale, tScale],
  );

  const reset = (next: Choice) => {
    setChoice(next);
    setAScale(1);
    setTScale(1);
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`${w.satellite} going round ${w.body}. The mass worked out from its orbit is ${sig(mass, 4)} kilograms`}
        />
      </div>
      <DemoControls>
        <OptionGroup options={CHOICES} value={choice} onValueChange={reset} aria-label="Which body to weigh" />
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1 / 10)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Distance a"
            value={aScale}
            displayValue={`${thousands(aKm)} km`}
            min={0.6}
            max={1.4}
            step={0.01}
            onValueChange={setAScale}
          />
          <LabeledSlider
            label="Period T"
            value={tScale}
            displayValue={`${fixed(days, days < 10 ? 4 : 2)} days`}
            min={0.6}
            max={1.6}
            step={0.01}
            onValueChange={setTScale}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(mass, 4)} kg`} label={`mass of ${w.body}, 4π²a³/(GT²)`} tone="orange" />
          <DemoStat value={`${sig(w.accepted, 4)} kg`} label="accepted value" tone="teal" />
          <DemoStat value={`${fixed((mass / w.accepted - 1) * 100, 2)}%`} label="difference" tone="teal" />
          <DemoStat value={`${fixed(speed, 3)} km/s`} label={`speed of ${w.satellite}`} tone="blue" />
        </div>
        <DemoCallout>
          {real ? (
            <>
              Two numbers about {w.satellite}, how far and how often, and {w.body} has been weighed.{' '}
              {choice === 1 && (
                <>
                  The answer is {fixed((mass / w.accepted - 1) * 100, 2)}% high because the Moon is heavy enough to matter: what its orbit really weighs is the Earth and
                  the Moon together, and the two add up to {sig(w.accepted + MOON_MASS, 4)} kg.
                </>
              )}
              {choice === 2 && <>Nobody had to go there, and Io’s own mass, far smaller than Jupiter’s, hardly enters.</>}
              {choice === 0 && <>Nothing about the Earth’s own mass was needed, because it is so much smaller.</>}
            </>
          ) : (
            <>
              A satellite that kept this distance and this period would have to be circling a body of {sig(mass, 4)} kg,{' '}
              {fixed(mass / w.accepted, 2)} times {w.body}. A shorter period at the same distance means a stronger pull, and so more mass.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>gravity</Key>
        </Legend>
        <DemoNote>
          G = {(G_NEWTON * 1e11).toFixed(4)} × 10⁻¹¹ N·m²/kg², so before G was measured an orbit could give only the product GM. Distances,
          periods and accepted masses: NASA planetary fact sheets. Moving a slider asks “what if”; the presets are the real orbits.
        </DemoNote>
      </DemoControls>
    </>
  );
}
