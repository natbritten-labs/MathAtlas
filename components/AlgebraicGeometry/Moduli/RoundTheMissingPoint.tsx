'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { abs, add, cx, ONE, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { carry, HOME, homePeriods, monodromyMatrix, tauOf, type Periods } from '@/lib/algebraic-geometry/legendre';
import { cn } from '@/lib/utils';
import { DemoCallout, fmt, INK, Key, label, Legend, polyline, useSimLoop, useStill } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';

const FONT = 'bold 12px ui-sans-serif, system-ui, sans-serif';
interface Trip {
  at: Complex;
  p: Periods;
  road: Complex[];
  tau: Complex[];
}
const start = (): Trip => ({ at: HOME, p: homePeriods(), road: [HOME], tau: [tauOf(homePeriods())] });
const ring = (centre: number, way: 1 | -1): Complex[] => Array.from({ length: 61 }, (_, k) => {
  const a = (way * 2 * Math.PI * k) / 60;
  const r = HOME.re - centre;
  return cx(centre + r * Math.cos(a), r * Math.sin(a));
});
const FAR = 60;
/** Travels in small steps, stopping short of 0 and 1. Null when the way is blocked. */
function travel(t: Trip, to: Complex): Trip | null {
  let cur = t;
  const n = Math.max(1, Math.ceil(abs(sub(to, t.at)) / 0.03));
  for (let k = 1; k <= n; k++) {
    const z = k === n ? to : add(t.at, scale(sub(to, t.at), k / n));
    if (abs(z) < 0.03 || abs(sub(z, ONE)) < 0.03) return null;
    const p = carry(cur.p, cur.at, z);
    cur = { at: z, p, road: [...cur.road, z].slice(-900), tau: [...cur.tau, tauOf(p)].slice(-900) };
  }
  return cur;
}
const TRIPS = [
  { name: 'Round 0', path: () => ring(0, 1) },
  { name: 'Round 1', path: () => ring(1, 1) },
  { name: 'Round 0, backwards', path: () => ring(0, -1) },
];

export function RoundTheMissingPoint() {
  const still = useStill();
  const [trip, setTrip] = useState<Trip>(() => ring(0, 1).reduce((t, z) => travel(t, z) ?? t, start()));
  const [plan, setPlan] = useState<Complex[] | null>(null);
  const [blocked, setBlocked] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const go = (path: readonly Complex[], from = trip) => {
    let cur = from;
    for (const z of path) {
      const n = travel(cur, z);
      if (!n) {
        setBlocked(true);
        setTrip(cur);
        return;
      }
      cur = n;
    }
    setBlocked(false);
    setTrip(cur);
  };
  useSimLoop((dt) => {
    if (!plan?.length) return setPlan(null);
    const n = Math.max(1, Math.round(dt * 30));
    go(plan.slice(0, n));
    setPlan(plan.length > n ? plan.slice(n) : null);
  }, !!plan, box);
  const home = abs(sub(trip.at, HOME)) < 1e-6;
  const m = monodromyMatrix(trip.p);
  const wide = Math.max(Math.abs(m.a), Math.abs(m.b), Math.abs(m.c), Math.abs(m.d)) > FAR;
  const tau = trip.tau[trip.tau.length - 1];
  const span = Math.min(6, Math.max(1.4, Math.abs(tau.re) / 2 + 0.8));
  const changed = home && !(m.b === 0 && m.c === 0 && m.a === m.d);
  const press = (path: Complex[]) => {
    // walk home first, by the shortest road, unless already there
    const all = home ? path : [HOME, ...path];
    const from = { ...trip, road: [trip.at], tau: [tau] };
    if (still) return go(all, from);
    setTrip(from);
    setPlan(all);
  };
  return (
    <DemoFrame>
      <div ref={box} className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: 0.5, cy: 0, span: 1.5 }}
          className="aspect-square"
          label="The plane of λ, with 0 and 1 missing"
          deps={[trip]}
          handles={[{ id: 'l', x: trip.at.re, y: trip.at.im, label: 'λ, a complex number', colour: INK.curve, tag: 'λ' }]}
          onMove={(_, x, y) => {
            setPlan(null);
            // a light pull towards home, so that a loop can be closed by hand
            go([Math.hypot(x - HOME.re, y) < 0.06 ? HOME : cx(x, y)]);
          }}
          draw={(ctx, f) => {
            polyline(ctx, trip.road.map((z) => [f.x(z.re), f.y(z.im)] as [number, number]), 'rgba(226, 232, 240, 0.75)', 2);
            for (const x of [0, 1]) mark(ctx, f.x(x), f.y(0), 'cross', INK.singular, 7);
            mark(ctx, f.x(HOME.re), f.y(0), 'ring', INK.found, 12);
            label(ctx, 'λ: which curve', 12, 14, INK.text, 'left', FONT);
          }}
        />
        <Plane
          window={{ cx: tau.re / 2, cy: span - 0.25, span }}
          className="aspect-square border-t sm:border-l sm:border-t-0"
          label={`The upper half-plane, with τ at ${fmt(tau.re, 2)} + ${fmt(tau.im, 2)}i`}
          deps={[trip]}
          draw={(ctx, f) => {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
            ctx.fillRect(0, f.y(0), f.width, f.height);
            // the standard tiling: |Re τ| = ½ and its images, unit circles
            ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
            ctx.lineWidth = 1.2;
            for (let k = Math.floor(f.view.x0) - 1; k <= f.view.x1 + 1; k++) {
              ctx.beginPath();
              ctx.arc(f.x(k), f.y(0), f.unit, Math.PI, 2 * Math.PI);
              ctx.moveTo(f.x(k + 0.5), f.y(Math.sqrt(3) / 2));
              ctx.lineTo(f.x(k + 0.5), 0);
              ctx.stroke();
            }
            polyline(ctx, trip.tau.map((z) => [f.x(z.re), f.y(z.im)] as [number, number]), INK.other, 2.6);
            mark(ctx, f.x(0), f.y(1), 'ring', INK.found, 11);
            const inside = tau.re > f.view.x0 && tau.re < f.view.x1 && tau.im < f.view.y1;
            if (inside) mark(ctx, f.x(tau.re), f.y(tau.im), 'disc', INK.other, 7);
            label(ctx, 'τ: the shape of its torus', 12, 14, INK.text, 'left', FONT);
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {TRIPS.map((t, i) => <ActionButton key={t.name} primary={i === 0} disabled={!!plan} onClick={() => press(t.path())}>{t.name}</ActionButton>)}
          <ActionButton onClick={() => { setPlan(null); setBlocked(false); setTrip(start()); }}>Start again</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div>
            <div className={cn('inline-grid grid-cols-2 gap-x-4 border-x-2 border-primary/60 px-3 py-1 text-center font-mono text-lg font-bold tabular-nums text-module', !home && 'opacity-40')} aria-label={home ? `Matrix ${m.a}, ${m.b}; ${m.c}, ${m.d}` : 'Matrix not settled'}>
              {[m.a, m.b, m.c, m.d].map((v, i) => <span key={i}>{home ? `${v}`.replace('-', '−') : '·'}</span>)}
            </div>
            <div className="mt-1 text-[10px] text-muted-foreground">how the two periods have been mixed</div>
          </div>
          <DemoStat value={`${fmt(tau.re, 3)} + ${fmt(tau.im, 3)}i`} label="τ now" />
        </div>
        <Legend>
          <Key colour={INK.curve} dot>λ, for the curve y² = x(x − 1)(x − λ)</Key>
          <Key colour={INK.other}>the path of τ</Key>
          <Key colour={INK.singular} dot>λ = 0 and 1: singular curves (cross)</Key>
          <Key colour={INK.found} dot>home (ring)</Key>
        </Legend>
        <DemoCallout>
          {blocked ? (
            <p><strong>The road is closed here.</strong> At 0 and 1 two roots of the cubic run together, the curve is singular, and there is no torus. Go round instead.</p>
          ) : !home ? (
            <p><strong>Every λ gives a torus, and τ gives its shape.</strong> As λ moves, τ moves with it. Close the loop by bringing λ back to the green ring.</p>
          ) : changed ? (
            <p>
              <strong>The same curve, seen differently.</strong> λ is home, so the curve is exactly the one it was. But τ has moved{wide ? ', and the numbers have become large' : ''}. The two basic loops on the torus have been carried to combinations of each other, and the four whole numbers say which. {Math.abs(m.b) === 2 && m.c === 0 ? 'One loop is unchanged, and the other has picked up two turns of the first.' : ''}
            </p>
          ) : (
            <p><strong>Nothing has changed.</strong> Take λ round one of the crosses and back. A loop that goes round neither, or one trip undone by another, leaves everything as it was.</p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
