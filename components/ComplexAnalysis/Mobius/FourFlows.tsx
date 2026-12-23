'use client';

import React, { useRef, useState } from 'react';
import { cx, div, exp, formatComplex, formatReal, mul, ONE, polar, TAU, ZERO, add, type Complex } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { anatomy, compose, determinant, inverseMobius, type Mobius } from '@/lib/complex/mobius';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, OptionGroup, PortraitKey, tidyZero, useLoop, within } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane, type Handle } from '../shared/Plane';
import { imageOf } from './curves';

/** Repeating a Möbius map: what it does near its fixed points names its kind. */

type Mode = 'elliptic' | 'hyperbolic' | 'loxodromic' | 'parabolic';
const START: Record<Mode, [stretch: number, turn: number]> = { elliptic: [0, 30], hyperbolic: [0.5, 0], loxodromic: [0.35, 30], parabolic: [0.5, 0] };
const PAINT = formula('(a*z+b)/(c*z+d)', ['a', 'b', 'c', 'd']);
const LINE = 'rgba(10,10,26,0.5)';

export function FourFlows() {
  const [mode, setMode] = useState<Mode>('elliptic');
  const [p, setP] = useState<Complex>(cx(-1, 0));
  const [q, setQ] = useState<Complex>(cx(1, 0.3));
  const [stretch, setStretch] = useState(START.elliptic[0]);
  const [turn, setTurn] = useState(START.elliptic[1]);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // “Apply it once” flows to the next whole number of applications and stops there.
  const until = useRef(Infinity);
  // By then all but the neighbourhood of p has arrived at q, and the picture is one flat colour.
  const spent = mode === 'elliptic' || mode === 'parabolic' || stretch === 0 ? Infinity : 7 / stretch;
  useLoop(box, running, (dt) => {
    const next = Math.min(t + 0.5 * dt, until.current, Math.max(t, spent));
    setT(next);
    if (next >= Math.min(until.current, spent)) setRunning(false);
  });
  const go = (to: number) => {
    const from = t >= spent ? 0 : t;
    setT(from);
    until.current = to === Infinity ? to : Math.floor(from + 1e-9) + to;
    setRunning(true);
  };

  const theta = (turn * Math.PI) / 180;
  const together = Math.hypot(p.re - q.re, p.im - q.im) < 0.02;
  const single = mode === 'parabolic' || together;
  // coordinates in which the map is w ↦ λw, or w ↦ w + τ when the two fixed points are one
  const chart: Mobius = single ? { a: ZERO, b: ONE, c: ONE, d: cx(-p.re, -p.im) } : { a: ONE, b: cx(-p.re, -p.im), c: ONE, d: cx(-q.re, -q.im) };
  const power = (s: number): Mobius => (single ? { a: ONE, b: polar(s * stretch, theta), c: ZERO, d: ONE } : { a: exp(cx(s * stretch, s * theta)), b: ZERO, c: ZERO, d: ONE });
  const unchart = inverseMobius(chart);
  const step = compose(unchart, compose(power(1), chart));
  const now = compose(chart, compose(unchart, compose(power(-t), chart)));
  const kind = anatomy(step);
  const trace = add(step.a, step.d);
  // f′(p) = (ad − bc)/(cp + d)²
  const bottom = add(mul(step.c, p), step.d);
  const multiplier = div(determinant(step), mul(bottom, bottom));
  const invariant = div(mul(trace, trace), determinant(step));

  // orbits as curves in the straightened coordinates, and marks one application apart
  const curves: Complex[][] = [];
  const marks: Complex[] = [];
  const phase = t % 1;
  if (single) {
    for (let j = -6; j <= 6; j++) {
      const at = (u: number) => add(polar(u, theta), polar(0.5 * j, theta + Math.PI / 2));
      curves.push(Array.from({ length: 601 }, (_, k) => at(6 * Math.tan((Math.PI * (k - 300)) / 604))));
      if (stretch > 0) for (let u = -Math.ceil(5 / stretch); u <= 5 / stretch; u++) marks.push(at((u + phase) * stretch));
    }
  } else if (Math.abs(stretch) < 1e-9) {
    for (let j = -5; j <= 5; j++) {
      const r = Math.exp(0.5 * j);
      curves.push(Array.from({ length: 181 }, (_, k) => polar(r, (TAU * k) / 180)));
      for (let k = 0; k < 6; k++) marks.push(polar(r, (TAU * k) / 6 + t * theta));
    }
  } else {
    for (let j = 0; j < 10; j++) {
      const at = (u: number) => exp(cx(u * stretch, u * theta + (TAU * j) / 10));
      const reach = 4.5 / stretch;
      curves.push(Array.from({ length: 601 }, (_, k) => at((reach * (k - 300)) / 300)));
      for (let u = -Math.ceil(reach); u <= reach; u++) marks.push(at(u + phase));
    }
  }
  const choose = (v: Mode) => {
    setMode(v);
    [setStretch, setTurn].forEach((set, k) => set(START[v][k]));
    setT(0);
  };
  const handles: Handle[] = [{ id: 'p', label: 'first fixed point', z: p, onMove: (z) => setP(within(z, 2.4)), colour: INK.white, tag: 'p' }];
  if (mode !== 'parabolic') handles.push({ id: 'q', label: 'second fixed point', z: q, onMove: (z) => setQ(within(z, 2.4)), colour: INK.white, tag: 'q' });
  return (
    <DemoFrame>
      <div ref={box} className="p-3 sm:p-4">
        <div className="mx-auto max-w-xl">
          <Plane view={{ re: 0, im: 0, half: 2.6 }} paint={PAINT} params={[now.a, now.b, now.c, now.d]} label="A Möbius map applied again and again" handles={handles} overlay={(pen) => {
            for (const c of curves) pen.line(imageOf(unchart, c), LINE, { width: 1.2 });
            for (const z of imageOf(unchart, marks)) pen.dot(z, INK.white, 3);
          }} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Kind of map" className="flex-wrap" options={(['elliptic', 'hyperbolic', 'loxodromic', 'parabolic'] as const).map((v) => ({ value: v, label: v }))} value={mode} onValueChange={choose} />
        <LabeledSlider label={single ? 'size of the push' : 'stretch, log |λ|'} value={stretch} min={0} max={1.2} step={0.05} displayValue={formatReal(stretch)} onValueChange={setStretch} />
        <LabeledSlider label={single ? 'direction of the push' : 'turn, arg λ'} value={turn} min={-180} max={180} step={5} displayValue={`${turn}°`} onValueChange={setTurn} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (running ? setRunning(false) : go(Infinity))}>{running ? 'Stop' : 'Let it flow'}</ActionButton>
          <ActionButton onClick={() => go(1)}>Apply it once</ActionButton>
        </div>
        <Legend items={[[INK.white, 'points one application apart'], ['#475569', 'the curves they move along']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={kind.kind} label="kind, worked out from a, b, c, d" />
          <DemoStat value={formatComplex(tidyZero(multiplier, 1e-6), 2)} label="λ, measured as f′(p)" />
          <DemoStat value={formatComplex(tidyZero(invariant, 1e-6), 2)} label="(a + d)²/(ad − bc)" />
        </div>
        <DemoCallout>
          {kind.kind === 'identity'
            ? 'Nothing moves. Give it a stretch or a turn.'
            : kind.kind === 'elliptic'
              ? 'Every point goes round and round on a circle of its own, one way about p and the other way about q. Place p at 0 and q at ∞, and this is a turn of the sphere.'
              : kind.kind === 'hyperbolic'
                ? 'Points leave p along circular arcs and head for q. Repeat the map and everything but p itself gathers at q.'
                : kind.kind === 'loxodromic'
                  ? 'Points spiral out of p and into q, stretched and turned at each step.'
                  : 'There is one fixed point. Points leave it on one side and come back on the other, round circles that all touch there.'}
        </DemoCallout>
        <DemoNote>The marks are one application apart, so “Apply it once” moves each to the next one’s place, except in the elliptic case, where they are spaced evenly round each circle.</DemoNote>
        <PortraitKey />
      </DemoControls>
    </DemoFrame>
  );
}
