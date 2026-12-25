'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { degree, poly, scale, terms } from '@/lib/algebraic-geometry/poly';
import { Q1, qdiv, qneg, qnum } from '@/lib/algebraic-geometry/rational';
import { singularMoments } from '@/lib/algebraic-geometry/critical';
import { coefficientsFor, surfaceShape } from '@/lib/algebraic-geometry/surface';
import { VIOLET_LOOK } from '@/lib/algebraic-geometry/shade';
import { SURFACE_PRESETS } from '@/lib/algebraic-geometry/surfaces';
import { DemoCallout, plural, useSimLoop } from '../shared/kit';
import { SurfaceView } from '../shared/SurfaceView';

const ENDS = ['torus', 'chmutov', 'clebsch', 'cayley', 'kummer', 'heart'].map((id) => SURFACE_PRESETS.find((s) => s.id === id)!);

export function MorphSurfaces() {
  const [from, setFrom] = useState('torus');
  const [to, setTo] = useState('chmutov');
  const [t, setT] = useState(0.35);
  const [running, setRunning] = useState(false);
  const way = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  const [a, b] = [from, to].map((id) => ENDS.find((s) => s.id === id)!);
  const pair = useMemo(() => {
    // Scaled to a largest coefficient of 1, so that neither end drowns the other.
    const [p, r] = [a, b].map((s) => {
      const q = poly(s.equation, 'xyz');
      const top = terms(q).reduce((m, v) => (Math.abs(qnum(v.c)) > Math.abs(qnum(m)) ? v.c : m), terms(q)[0].c);
      return scale(q, qdiv(Q1, top.n < BigInt(0) ? qneg(top) : top));
    });
    const shape = surfaceShape(p, r);
    return { p, r, shape, ca: coefficientsFor(shape, p), cb: coefficientsFor(shape, r), radius: Math.max(a.radius, b.radius) };
  }, [a, b]);
  const moments = useMemo(() => singularMoments(pair.p, pair.r, pair.radius), [pair]);
  useSimLoop(
    (dt) => {
      setT((v) => {
        const n = v + 0.12 * dt * way.current;
        if (n >= 1 || n <= 0) way.current = n >= 1 ? -1 : 1;
        return Math.min(1, Math.max(0, n));
      });
    },
    running,
    box,
  );
  const scene = useMemo(
    () => ({
      shape: pair.shape,
      coefficients: pair.ca.map((v, i) => (1 - t) * v + t * pair.cb[i]),
      radius: pair.radius,
      look: VIOLET_LOOK,
      balls: moments.filter((m) => Math.abs(m.t - t) < 0.006).slice(0, 20).map((m) => ({ at: m.at, size: 0.04 * pair.radius, ink: [1, 0.12, 0.2] as [number, number, number] })),
    }),
    [pair, t, moments],
  );
  const times = moments.reduce<number[]>((v, m) => (v.length && m.t - v[v.length - 1] < 1e-4 ? v : [...v, m.t]), []);
  const passed = times.filter((v) => v < t).length;
  const next = times.find((v) => v > t + 0.006);
  return (
    <DemoFrame>
      <div ref={box}>
        <SurfaceView scene={scene} label={`${Math.round(100 * t)} percent of the way from ${a.name} to ${b.name}.`} />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">From</p>
            <OptionGroup aria-label="Start surface" options={ENDS.map((s) => ({ value: s.id, label: s.name, disabled: s.id === to }))} value={from} onValueChange={setFrom} />
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">To</p>
            <OptionGroup aria-label="End surface" options={ENDS.map((s) => ({ value: s.id, label: s.name, disabled: s.id === from }))} value={to} onValueChange={setTo} />
          </div>
        </div>
        <LabeledSlider label="How far along" value={t} min={0} max={1} step={0.002} displayValue={`${(100 * t).toFixed(1)}%`} onValueChange={(v) => { setRunning(false); setT(v); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!running} onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton disabled={next === undefined} onClick={() => { setRunning(false); setT(next!); }}>Next singular moment</ActionButton>
        </div>
        <DemoCallout>
          <p>
            Every coefficient slides from one equation to the other, and at every moment what you see is the exact surface of degree {Math.max(degree(pair.p), degree(pair.r))} or less for that blend.{' '}
            {times.length ? (
              <>
                The search found {plural(times.length, 'moment')} on this road at which the surface gets a cone point: {times.slice(0, 5).map((v) => `${(100 * v).toFixed(1)}%`).join(', ')}{times.length > 5 ? ', …' : ''}. You have passed {passed}. At a cone point a neck can open, a piece can split off, or a closed piece can appear or vanish.
              </>
            ) : (
              <>The search found no moment on this road at which the surface gets a simple cone point inside the ball.</>
            )}
          </p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
