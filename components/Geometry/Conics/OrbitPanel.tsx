'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { type Vec, polar, vec } from '@/lib/geometry/core';
import { advanceOrbit, focusDirectrixCurves, orbitPeriod, polarRadius } from '@/lib/geometry/conics';
import { makeBoard } from '../shared/board';
import { INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { num } from './format';

/**
 * The same polar equation r = ℓ / (1 + e cos θ) as an orbit, with the Sun at
 * the focus. The body moves by Kepler's second law (equal areas in equal
 * times), so it races round close to the Sun and dawdles far out.
 */

type Preset = 'earth' | 'mars' | 'halley' | 'escape';

interface Orbit {
  label: string;
  e: number;
  /** semi-latus rectum, AU */
  ell: number;
  /** years of the orbit shown per second of animation */
  speed: number;
}

const fromA = (a: number, e: number) => a * (1 - e * e);

const ORBITS: Record<Preset, Orbit> = {
  earth: { label: 'Earth', e: 0.0167, ell: fromA(1, 0.0167), speed: 0.12 },
  mars: { label: 'Mars', e: 0.0934, ell: fromA(1.524, 0.0934), speed: 0.22 },
  halley: { label: 'Halley’s Comet', e: 0.967, ell: fromA(17.8, 0.967), speed: 4 },
  escape: { label: 'Hyperbolic escape', e: 1.5, ell: 1 * (1 + 1.5), speed: 0.5 },
};

const OPTIONS: { value: Preset; label: string }[] = [
  { value: 'earth', label: 'Earth' },
  { value: 'mars', label: 'Mars' },
  { value: 'halley', label: 'Halley’s Comet' },
  { value: 'escape', label: 'Hyperbolic escape' },
];

/** How far out an open path is followed before it starts again, AU. */
const ESCAPE_REACH = 7;

function startAngle(o: Orbit): number {
  if (o.e < 1) return 0;
  // where the incoming branch is ESCAPE_REACH from the Sun
  return -Math.acos((o.ell / ESCAPE_REACH - 1) / o.e);
}

function viewFor(o: Orbit) {
  if (o.e >= 1) return { xMin: -6, xMax: 2.5, yMin: -4.6, yMax: 4.6 };
  const a = o.ell / (1 - o.e * o.e);
  const b = a * Math.sqrt(1 - o.e * o.e);
  const q = a * (1 - o.e);
  const Q = a * (1 + o.e);
  const m = 0.18 * a;
  return { xMin: -Q - m, xMax: q + m, yMin: -b - m, yMax: b + m };
}

export function OrbitPanel() {
  const [preset, setPreset] = useState<Preset>('mars');
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const state = useRef({ theta: startAngle(ORBITS.mars), time: 0 });
  const o = ORBITS[preset];

  const choose = (p: Preset) => {
    setPreset(p);
    state.current = { theta: startAngle(ORBITS[p]), time: 0 };
    setTick((t) => t + 1);
  };
  const reset = () => {
    state.current = { theta: startAngle(o), time: 0 };
    setTick((t) => t + 1);
  };

  useAnimationLoop((dt) => {
    const s = state.current;
    const years = dt * o.speed;
    s.theta = advanceOrbit(o.ell, o.e, s.theta, years);
    s.time += years;
    if (o.e < 1) {
      if (s.theta > Math.PI) s.theta -= 2 * Math.PI;
    } else if (s.theta > -startAngle(o)) {
      s.theta = startAngle(o);
      s.time = 0;
    }
    setTick((t) => (t + 1) % 1_000_000);
  }, running);

  const { theta, time } = state.current;
  const r = polarRadius(o.ell, o.e, theta);
  const period = orbitPeriod(o.ell, o.e);
  const q = o.ell / (1 + o.e);
  const Q = o.e < 1 ? o.ell / (1 - o.e) : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, viewFor(o));
      const view = b.visible;
      const reach = Math.hypot(Math.max(-view.xMin, view.xMax), Math.max(-view.yMin, view.yMax)) * 1.1;
      // Earth's orbit for scale on the big pictures
      if (preset === 'halley' || preset === 'escape') {
        b.circle(vec(0, 0), 1, { colour: INK.cosine, width: 1, dash: [3, 4] });
        b.text(vec(0, -1), 'Earth’s orbit', { colour: INK.cosine, align: 'center', dy: 14 });
      }
      if (o.e < 1) {
        const a = o.ell / (1 - o.e * o.e);
        const centre = vec(-a * o.e, 0);
        if (preset === 'earth') {
          b.circle(centre, a, { colour: INK.exact, width: 1.25, dash: [6, 5] });
        }
        if (preset !== 'earth') b.circle(vec(-2 * a * o.e, 0), 4 / b.scale, { colour: INK.muted, width: 1.25 });
        if (preset !== 'earth') b.text(vec(-2 * a * o.e, 0), 'empty focus', { colour: INK.muted, align: 'center', dy: 18 });
      }
      for (const curve of focusDirectrixCurves(o.ell, o.e, reach, 2880)) b.path(curve, { colour: INK.result, width: 2.5 });
      // the Sun at the focus
      ctx.save();
      ctx.shadowColor = INK.tangent;
      ctx.shadowBlur = 14;
      b.point(vec(0, 0), INK.tangent, 7);
      ctx.restore();
      b.text(vec(0, 0), 'Sun', { colour: INK.tangent, align: 'center', dy: -14 });
      if (r !== null) {
        const body: Vec = polar(r, theta);
        b.segment(vec(0, 0), body, { colour: INK.construct, width: 1, dash: [3, 4] });
        b.point(body, INK.handle, 6);
        b.text(body, o.label, { colour: INK.handle, dx: 10, dy: -8 });
      }
      b.text(vec(view.xMin, view.yMax), `r = ℓ / (1 + e cos θ),  e = ${o.e}`, { colour: INK.exact, dx: 10, dy: 18 });
    },
    [preset, theta],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[320px] w-full sm:h-[380px]"
          role="img"
          aria-label={`The orbit of ${o.label} round the Sun, ${o.e < 1 ? 'an ellipse' : 'a hyperbola'} with eccentricity ${o.e} and the Sun at a focus.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={OPTIONS} value={preset} onValueChange={choose} aria-label="Orbit" />
          <ActionButton onClick={() => setRunning((x) => !x)} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          <DemoStat label="eccentricity e" value={String(o.e)} tone="teal" />
          <DemoStat label="closest to the Sun" value={`${num(q, 3)} AU`} />
          <DemoStat label="furthest from the Sun" value={Q === null ? 'never returns' : `${num(Q, 2)} AU`} />
          <DemoStat label="distance now" value={r === null ? '—' : `${num(r, 3)} AU`} tone="blue" />
          <DemoStat label="period, a^(3/2) years" value={period === null ? '—' : `${num(period, period > 10 ? 1 : 3)} years`} />
          <DemoStat label="time since start" value={`${num(time, time > 10 ? 1 : 2)} years`} />
        </div>
        <Legend>
          <Key colour={INK.result}>orbit</Key>
          <Key colour={INK.tangent}>the Sun, at a focus</Key>
          {preset === 'earth' && (
            <Key colour={INK.exact} dashed>
              a true circle of the same size
            </Key>
          )}
          {(preset === 'halley' || preset === 'escape') && (
            <Key colour={INK.cosine} dashed>
              Earth’s orbit, for scale
            </Key>
          )}
        </Legend>
        <DemoNote>
          Distances are in astronomical units (1 AU is the mean distance from Earth to the Sun, about 150 million km). The body
          sweeps out equal areas in equal times, Kepler’s second law, so it hurries near the Sun: Halley’s Comet spends decades far out and swings round the Sun in a few months. Earth’s ellipse sits on top of
          the dashed circle: at e ≈ 0.017 the two differ by less than a line’s width. See also{' '}
          <Link href="/classical-mechanics/gravity-and-orbits" className="text-primary underline underline-offset-2">
            Gravity and Orbits
          </Link>
          .
        </DemoNote>
      </DemoControls>
    </>
  );
}
