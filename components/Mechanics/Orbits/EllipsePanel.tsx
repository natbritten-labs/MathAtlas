'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  AU_PER_YEAR_IN_KM_S,
  GM_SUN,
  HALLEY,
  centralAcceleration,
  fitEllipse,
  focalSum,
  newOrbitClock,
  orbitElements,
  orbitStep,
  planetByName,
  powerForce,
  stateOnEllipse,
  symplecticStep,
  tickOrbitClock,
  type FittedEllipse,
  type OrbitClock,
} from '@/lib/mechanics/orbits';
import { type Vec2, length2, vec2 } from '@/lib/mechanics/vec';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, type View, clamp, drawSun, line, namedArrow, strokePath, toX, toY, useRedraw } from './shared';

/**
 * Kepler's first law by measurement. A planet runs under the inverse-square
 * pull with the symplectic stepper; an ellipse with one focus at the Sun is
 * fitted by least squares to the positions recorded so far (`fitEllipse`), and
 * the distances to the two foci are added up as the planet goes round.
 */

const PRESETS: { name: string; a: number; e: number }[] = [
  ...['Mercury', 'Earth', 'Mars'].map((name) => {
    const p = planetByName(name);
    return { name, a: p.a, e: p.eccentricity };
  }),
  { name: HALLEY.name, a: HALLEY.a, e: HALLEY.eccentricity },
];

const LAP_SECONDS = 10; // one orbit on screen
const RECORD = 360; // positions recorded per orbit

interface Run {
  q: number[];
  v: number[];
  h: number;
  period: number;
  clock: OrbitClock;
  record: Vec2[];
  nextRecord: number;
  fit: FittedEllipse | null;
}

function start(a: number, e: number): Run {
  // Start a little before aphelion so the fit has an easy arc first, and the fast part comes soon.
  const s = stateOnEllipse(GM_SUN, a, e, 0, 2.2);
  const q = [s.q.x, s.q.y];
  const v = [s.v.x, s.v.y];
  return {
    q,
    v,
    h: orbitStep(GM_SUN, a * (1 - e), 800),
    period: orbitElements(GM_SUN, q, v).period,
    clock: newOrbitClock(q, v),
    record: [vec2(q[0], q[1])],
    nextRecord: 0,
    fit: null,
  };
}

const pull = centralAcceleration(powerForce(GM_SUN));

export function EllipsePanel() {
  const [a, setA] = useState(1);
  const [e, setE] = useState(0.6);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [tick, redraw] = useRedraw();
  const run = useRef<Run | null>(null);
  if (!run.current) run.current = start(1, 0.6);
  const carry = useRef(0);

  const restart = (newA: number, newE: number) => {
    setA(newA);
    setE(newE);
    run.current = start(newA, newE);
    carry.current = 0;
    setRunning(true);
    redraw();
  };

  const advance = (dt: number) => {
    const s = run.current!;
    carry.current += (dt * rate * s.period) / LAP_SECONDS / s.h;
    let guard = 0;
    while (carry.current >= 1 && guard++ < 8000) {
      carry.current -= 1;
      symplecticStep(pull, s.q, s.v, s.h);
      tickOrbitClock(s.clock, s.q, s.v, s.h);
      // Evenly spaced in angle near the Sun and in time far away.
      if (s.clock.t >= s.nextRecord || Math.hypot(s.q[0] - s.record[s.record.length - 1].x, s.q[1] - s.record[s.record.length - 1].y) > 0.03 * a) {
        s.record.push(vec2(s.q[0], s.q[1]));
        s.nextRecord = s.clock.t + s.period / RECORD;
        if (s.record.length > 900) s.record.shift();
      }
    }
    if (guard >= 8000) carry.current = 0;
    s.fit = s.record.length > 30 ? fitEllipse(s.record) : null;
    redraw();
  };
  useAnimationLoop(advance, running);

  const s = run.current;
  const planet = vec2(s.q[0], s.q[1]);
  const r = length2(planet);
  const speed = Math.hypot(s.v[0], s.v[1]) * AU_PER_YEAR_IN_KM_S;
  const fit = s.fit;
  const sum = fit ? focalSum(planet, fit.otherFocus) : NaN;
  const far = fit ? sum - r : NaN;
  const preset = PRESETS.find((p) => p.a === a && p.e === e);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      // The true ellipse is centred at (−ae, 0) with the Sun at the origin.
      const b = a * Math.sqrt(1 - e * e);
      const scale = Math.min((width - 60) / (2 * a), (height - 70) / (2 * Math.max(b, 0.3 * a)));
      const view: View = { cx: width / 2 + a * e * scale, cy: height / 2 + 4, scale };
      if (fit) {
        const ellipse: Vec2[] = [];
        const c = Math.cos(fit.argument);
        const si = Math.sin(fit.argument);
        const fb = fit.a * Math.sqrt(1 - fit.eccentricity ** 2);
        for (let i = 0; i <= 240; i++) {
          const t = (2 * Math.PI * i) / 240;
          const ux = fit.a * Math.cos(t);
          const uy = fb * Math.sin(t);
          ellipse.push(vec2(fit.centre.x + ux * c - uy * si, fit.centre.y + ux * si + uy * c));
        }
        strokePath(ctx, view, ellipse, INK.exact, 1.5, [6, 5]);
        // The long axis, and the string from focus to planet to focus.
        line(
          ctx,
          toX(view, vec2(fit.centre.x - fit.a * c, 0)),
          toY(view, vec2(0, fit.centre.y - fit.a * si)),
          toX(view, vec2(fit.centre.x + fit.a * c, 0)),
          toY(view, vec2(0, fit.centre.y + fit.a * si)),
          INK.grid,
          1.5,
        );
        line(ctx, toX(view, planet), toY(view, planet), toX(view, fit.otherFocus), toY(view, fit.otherFocus), INK.conserved, 2);
      }
      for (const p of s.record) disc(ctx, toX(view, p), toY(view, p), 1.6, INK.body);
      line(ctx, view.cx, view.cy, toX(view, planet), toY(view, planet), INK.conserved, 2);
      drawSun(ctx, view.cx, view.cy, 7);
      label(ctx, 'Sun: one focus', clamp(view.cx, 50, width - 50), view.cy + 22, INK.dim, 'center');
      if (fit) {
        const fx = toX(view, fit.otherFocus);
        const fy = toY(view, fit.otherFocus);
        disc(ctx, fx, fy, 3.5, INK.exact);
        if (Math.abs(fx - view.cx) > 30) label(ctx, 'the other focus: empty', clamp(fx, 70, width - 70), fy + 18, INK.exact, 'center');
      }
      const px = toX(view, planet);
      const py = toY(view, planet);
      const circle = Math.sqrt(GM_SUN / a) * AU_PER_YEAR_IN_KM_S;
      const k = 45 / circle / Math.hypot(s.v[0], s.v[1]);
      namedArrow(ctx, px, py, s.v[0] * k * speed, -s.v[1] * k * speed, INK.velocity, 'v', 2.5, 100);
      disc(ctx, px, py, 6.5, INK.body);
      label(ctx, `${fixed(s.clock.t, 2)} years`, 10, 14, INK.dim);
      label(ctx, `the box is ${sig(width / scale, 2)} AU wide`, 10, height - 12, INK.dim);
    },
    [tick, a, e],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[360px] w-full"
          role="img"
          aria-label={`A planet going round the Sun on an orbit of eccentricity ${fixed(e, 3)}, with the ellipse fitted to its recorded positions, the two foci, and the string joining them to the planet`}
        />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1 / 15)} rate={rate} onRate={setRate}>
          <ActionButton onClick={() => restart(a, e)}>Start again</ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Real orbits</span>
          {PRESETS.map((p) => (
            <ActionButton key={p.name} primary={preset === p} onClick={() => restart(p.a, p.e)}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider
          label="Eccentricity (0 is a circle)"
          value={e}
          displayValue={fixed(e, 3)}
          min={0}
          max={0.97}
          step={0.005}
          onValueChange={(value) => restart(a === HALLEY.a ? 1 : a, value)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(r, 6)} AU`} label="distance to the Sun" tone="orange" />
          <DemoStat value={fit ? `${fixed(far, 6)} AU` : 'recording…'} label="distance to the other focus" tone="teal" />
          <DemoStat value={fit ? `${fixed(sum, 6)} AU` : 'recording…'} label="the two added: the string’s length" tone="emerald" />
          <DemoStat value={fit ? `${fixed(2 * fit.a, 6)} AU` : 'recording…'} label="long axis of the fitted ellipse, 2a" tone="teal" />
          <DemoStat value={fit ? fixed(fit.eccentricity, 5) : '—'} label={`eccentricity found by the fit (set: ${fixed(e, 5)})`} tone="teal" />
          <DemoStat
            value={!fit ? '—' : fit.misfit < 1e-6 ? 'below 10⁻⁶' : sig(fit.misfit, 2)}
            label="average miss of the points from the ellipse, as a fraction of a"
            tone="teal"
          />
          <DemoStat value={`${fixed(speed, 2)} km/s`} label="speed now" tone="blue" />
          <DemoStat
            value={Number.isFinite(s.clock.period) ? `${fixed(s.clock.period, 4)} yr` : '—'}
            label={`time for the last lap (a^1.5 = ${fixed(a ** 1.5, 4)})`}
            tone="orange"
          />
        </div>
        <DemoCallout>
          The two green lines are a loop of string round two pins. Each changes all the time, and their sum does not: that is what makes the
          curve an ellipse. The Sun sits on one pin. There is nothing at the other, and it plays no part in the motion.{' '}
          {preset && preset.e < 0.1 && (
            <>
              The orbit of {preset.name} looks like a circle, and nearly is one; what gives it away is that the Sun is off centre, by{' '}
              {fixed(preset.a * preset.e, 4)} AU.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>planet and its recorded positions</Key>
          <Key colour={INK.exact} dashed>
            ellipse fitted to them
          </Key>
          <Key colour={INK.conserved}>the string</Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          Distances in astronomical units (1 AU is the Earth’s average distance, 149.6 million km), a fixed Sun and no pull from other planets.
          The fit knows only the recorded positions and that the Sun is a focus. Planet data: NASA planetary fact sheets; Halley’s comet: JPL
          Small-Body Database.
        </DemoNote>
      </DemoControls>
    </>
  );
}
