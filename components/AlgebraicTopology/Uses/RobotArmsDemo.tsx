'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { arms, depthOf, elbow, nameSpace, placeOnShell, room, shapeCurve, shapeSpace, shapeSurface, toCritical, type P2 } from '@/lib/algebraic-topology/linkage';
import { multiply, turnAbout } from '@/lib/polytopes/vec';
import { Callout, disc, fmt, frame2, Grip, INK, Keep, Key, LabeledSlider, Legend, line, Pair, Panel, plural, Scene3, Stage, useRunning, type Shape3 } from '../shared/kit';
import { meet, skin, tube } from '../shared/draw';

const PRESETS: Record<5 | 4, { name: string; l: number[] }[]> = {
  5: [
    { name: 'Five equal rods', l: [1, 1, 1, 1, 1] },
    { name: 'One long rod', l: [1, 1, 1, 1, 3] },
    { name: 'One long, one short', l: [1.4, 1.4, 3, 1.4, 0.6] },
    { name: 'Three long rods', l: [0.6, 3, 3, 0.6, 3] },
  ],
  4: [
    { name: 'A rod that goes all the way round', l: [0.6, 1.6, 1.3, 1.5] },
    { name: 'Nothing goes all the way round', l: [1.2, 0.8, 1.3, 1.9] },
  ],
};
const NAMES = { 5: ['rod at A', 'first middle rod', 'second middle rod', 'rod at B', 'fixed rod AB'], 4: ['rod at A', 'middle rod', 'rod at B', 'fixed rod AB'] };
const TAU = 2 * Math.PI;
/** Where on the drawn torus a pair of angles sits. */
const torus = (a: number, b: number, s = 0) => placeOnShell(a, b, s);
const THIN = Array.from({ length: 40 * 20 }, (_, k) => {
  const [i, j] = [Math.floor(k / 20), k % 20];
  return { loop: [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => torus((TAU * a) / 40, (TAU * b) / 20, -0.01)), colour: '#475569', alpha: 0.22 };
});
/** Begins with the yellow dot on the near side. */
const VIEW = multiply(turnAbout([1, 0, 0], 0.55), turnAbout([0, 1, 0], 2.62));
/** A chain of rods, and at the same time a point on the space of all its positions. */
export function RobotArmsDemo() {
  const [n, setN] = useState<4 | 5>(5);
  const [lengths, setLengths] = useState([1, 1, 1, 1, 1]);
  const [at, setAt] = useState({ alpha: 2.1, beta: 1.25, side: 1 });
  const [running, setRunning] = useRunning(false);
  const pace = useRef([0.55, 0.83]);
  // A chain of four is a chain of five whose second middle rod has shrunk to nothing.
  const space = useMemo(() => shapeSpace(lengths), [lengths]);
  const slow = useDeferredValue(lengths);
  const surface = useMemo(() => (slow.length === 5 ? shapeSurface(slow) : null), [slow]);
  const curve = useMemo(() => (slow.length === 4 ? shapeCurve(slow) : []), [slow]);
  const closes = space.betti[0] > 0;
  /** For four rods: the angle at B that fits a given angle at A, on one side. */
  const fit = (l: readonly number[], alpha: number, side: number): number | null => {
    const { P } = arms(l, alpha, 0);
    const B: P2 = [l[3] / 2, 0];
    const d = Math.hypot(P[0] - B[0], P[1] - B[1]);
    const c = (l[2] * l[2] + d * d - l[1] * l[1]) / (2 * l[2] * d);
    return Math.abs(c) > 1 ? null : Math.atan2(P[1] - B[1], P[0] - B[0]) + side * Math.acos(c);
  };
  const good = (l: readonly number[], a: number, b: number) => (l.length === 5 ? room(l, a, b) >= 0 : false);
  /** The nearest position that works, looked for on a grid of pairs of angles. */
  const settle = (l: readonly number[], from: typeof at): typeof at => {
    if (l.length === 4) {
      let best = from;
      let far = Infinity;
      for (let i = 0; i < 360; i++) for (const side of [from.side, -from.side]) {
        const alpha = (TAU * i) / 360;
        const beta = fit(l, alpha, side);
        const d = Math.abs(Math.atan2(Math.sin(alpha - from.alpha), Math.cos(alpha - from.alpha))) + (side === from.side ? 0 : 0.5);
        if (beta !== null && d < far) [best, far] = [{ alpha, beta, side }, d];
      }
      return best;
    }
    if (good(l, from.alpha, from.beta)) return from;
    let best = from;
    let far = Infinity;
    for (let i = 0; i < 90; i++) for (let j = 0; j < 90; j++) {
      const [a, b] = [(TAU * i) / 90, (TAU * j) / 90];
      const d = 2 - Math.cos(a - from.alpha) - Math.cos(b - from.beta);
      if (d < far && room(l, a, b) > 0.002) [best, far] = [{ ...from, alpha: a, beta: b }, d];
    }
    return best;
  };
  const choose = (l: number[]) => {
    setLengths(l);
    setAt((p) => settle(l, p));
  };
  const load = (k: 4 | 5, l: number[]) => {
    setN(k);
    choose(l);
  };
  /** Moves both angles as far as the middle rods allow. */
  const go = (alpha: number, beta: number) => setAt((p) => {
    if (n === 4) {
      const b = fit(lengths, alpha, p.side);
      return b === null ? p : { ...p, alpha, beta: b };
    }
    if (good(lengths, alpha, beta)) return { ...p, alpha, beta };
    let [lo, hi] = [0, 1];
    const [da, db] = [alpha - p.alpha, beta - p.beta].map((d) => Math.atan2(Math.sin(d), Math.cos(d)));
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2;
      if (good(lengths, p.alpha + m * da, p.beta + m * db)) lo = m;
      else hi = m;
    }
    return { ...p, alpha: p.alpha + lo * da, beta: p.beta + lo * db };
  });
  const step = (dt: number) => {
    if (!running || !closes) return;
    setAt((p) => {
      const [u, v] = pace.current;
      const alpha = p.alpha + u * dt;
      if (n === 4) {
        const b = fit(lengths, alpha, p.side);
        if (b !== null) return { ...p, alpha, beta: b };
        // At the end of its swing the chain lies stretched, and goes back on the other side.
        pace.current = [-u, v];
        return { ...p, side: -p.side };
      }
      if (!good(lengths, p.alpha, p.beta)) return settle(lengths, p);
      const beta = p.beta + v * dt;
      if (good(lengths, alpha, beta)) return { ...p, alpha, beta };
      const free = [[-u, v], [u, -v], [-u, -v]].filter(([a, b]) => good(lengths, p.alpha + a * dt * 2, p.beta + b * dt * 2));
      if (free.length) pace.current = free[Math.floor(Math.random() * free.length)];
      return { ...p, side: -p.side };
    });
  };
  const a = arms(lengths, at.alpha, at.beta);
  const E = n === 5 ? elbow(lengths, a, at.side) : null;
  const here = n === 5 ? torus(at.alpha, at.beta, at.side * depthOf(lengths, at.alpha, at.beta)) : torus(at.alpha, at.beta, 0);
  const body = useMemo(() => (surface ? skin(surface, INK.space, { alpha: 0.62 }) : []), [surface]);
  const scene = useMemo((): Shape3 => ({
    faces: n === 5 ? body : THIN,
    rods: n === 4 ? curve.flatMap(([p, q]) => tube([torus(p[0], p[1]), torus(q[0], q[1])], INK.space, 0.03)) : [],
    balls: closes ? [{ at: here, colour: INK.loop, r: 0.11, id: 1 }] : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the place follows from the angles
  }), [body, curve, n, closes, at.alpha, at.beta, at.side, lengths]);
  const near = toCritical(lengths);
  // Room for every position: the outer joints on their circles, and the middle joint with both arms stretched.
  const span = lengths[n - 1];
  const [left, right] = n === 5 ? [lengths[0] + lengths[1], lengths[2] + lengths[3]] : [0, 0];
  const [p, q] = [Math.min(left, right + span), Math.min(right, left + span)];
  const reach = Math.max(1.4, span / 2 + Math.max(lengths[0], lengths[n - 2]), Math.sqrt(Math.max(0, (p * p + q * q) / 2 - (span * span) / 4)));
  const base = lengths[n - 1] / 2;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The chain: pull its joints">
          <Stage
            label={`A closed chain of ${n} rods`}
            height={(w) => Math.min(440, Math.max(290, w * 0.92))}
            draw={(ctx, w, h) => {
              const f = frame2(w, h, reach * 1.08);
              const S = (p: readonly number[]): [number, number] => [f.X(p[0]), f.Y(p[1])];
              line(ctx, 0, f.Y(0), w, f.Y(0), INK.grid);
              line(ctx, ...S([-base, 0]), ...S([base, 0]), INK.mute, 7);
              if (!closes) return;
              const chain = n === 5 ? [a.P, E!, a.Q] : [a.P, a.Q];
              line(ctx, ...S([-base, 0]), ...S(a.P), INK.space, 7);
              line(ctx, ...S([base, 0]), ...S(a.Q), INK.space, 7);
              for (let i = 0; i + 1 < chain.length; i++) line(ctx, ...S(chain[i]), ...S(chain[i + 1]), INK.hollow, 7);
              for (const p of [[-base, 0], [base, 0]]) {
                disc(ctx, ...S(p), 8, INK.mute);
                disc(ctx, ...S(p), 4, INK.background);
              }
              for (const p of chain) {
                disc(ctx, ...S(p), 9, INK.loop);
                disc(ctx, ...S(p), 4.5, INK.background);
              }
            }}
            overlay={(w, h) => {
              if (!closes) return null;
              const f = frame2(w, h, reach * 1.08);
              const spin = (p: P2, x: number) => (px: number, py: number) => {
                const q = f.at(px, py);
                const angle = Math.atan2(q[1], q[0] - x);
                if (p === a.P) go(angle, at.beta);
                else if (n === 5) go(at.alpha, angle);
              };
              return (
                <>
                  <Grip x={f.X(a.P[0])} y={f.Y(a.P[1])} clear colour={INK.loop} name="Joint of the rod at A" value={`${Math.round((at.alpha * 180) / Math.PI)} degrees`} onMove={spin(a.P, -base)} onNudge={(dx, dy) => go(at.alpha + 0.06 * (dx + dy), at.beta)} />
                  {n === 5 && <Grip x={f.X(a.Q[0])} y={f.Y(a.Q[1])} clear colour={INK.loop} name="Joint of the rod at B" value={`${Math.round((at.beta * 180) / Math.PI)} degrees`} onMove={spin(a.Q, base)} onNudge={(dx, dy) => go(at.alpha, at.beta + 0.06 * (dx + dy))} />}
                  {n === 5 && E && <Grip x={f.X(E[0])} y={f.Y(E[1])} clear colour={INK.loop} name="Middle joint" value={at.side > 0 ? 'on one side' : 'on the other side'} onMove={(px, py) => { const q = f.at(px, py); const s = (a.Q[0] - a.P[0]) * (q[1] - a.P[1]) - (a.Q[1] - a.P[1]) * (q[0] - a.P[0]); if (Math.abs(s) > 0.02) setAt({ ...at, side: Math.sign(s) }); }} onNudge={() => setAt({ ...at, side: -at.side })} />}
                </>
              );
            }}
          />
        </Panel>
        <Panel title={n === 5 ? 'All its positions: a surface. Pull the yellow dot' : 'All its positions: a curve on the torus of angles'}>
          <Scene3 key={n} shape={scene} reach={1.95} start={VIEW} label={`The space of positions: ${nameSpace(space.betti)}`} height={(w) => Math.min(440, Math.max(290, w * 0.92))}
            onFrame={(dt) => step(Math.min(dt, 0.04))}
            grab={(hit, eye) => (hit.kind === 'ball' && surface ? {
              move: (x, y) => {
                const m = meet(eye, surface, x, y);
                if (!m) return;
                const [px, py, pz] = m.at;
                const c = Math.hypot(px, pz) - 1.0;
                setRunning(false);
                const [alpha, beta] = [Math.atan2(-pz, px), Math.atan2(py, c)];
                if (good(lengths, alpha, beta)) setAt({ alpha, beta, side: Math.hypot(c, py) >= 0.52 ? 1 : -1 });
              },
            } : null)} />
        </Panel>
      </Pair>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Rods" value={n} onValueChange={(k) => load(k, PRESETS[k][0].l)} options={[{ value: 5 as const, label: 'Five rods' }, { value: 4 as const, label: 'Four rods' }]} />
          <ActionButton primary disabled={!closes} onClick={() => setRunning(!running)}>{running ? 'Hold it' : 'Let it move'}</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS[n].map((p) => <ActionButton key={p.name} onClick={() => choose(p.l)}>{p.name}</ActionButton>)}
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {lengths.map((l, i) => <LabeledSlider key={`${n}${i}`} label={`Length of the ${NAMES[n][i]}`} value={l} min={0.4} max={3} step={0.1} onValueChange={(v) => choose(lengths.map((x, j) => (j === i ? v : x)))} displayValue={fmt(l, 1)} />)}
        </div>
        <Keep name="angle at A" value={at.alpha} min={-1000} max={1000} onRestore={(alpha) => setAt((p) => ({ ...p, alpha }))} />
        <Keep name="angle at B" value={at.beta} min={-1000} max={1000} onRestore={(beta) => setAt((p) => ({ ...p, beta }))} />
        <Legend>
          <Key colour={INK.space}>{n === 5 ? 'the surface of all positions' : 'the curve of all positions'}</Key>
          <Key colour={INK.loop} dot>the position now</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={space.betti.join(', ')} label={n === 5 ? 'pieces, loops and hollows, counted from the lengths alone' : 'pieces and loops, counted from the lengths alone'} />
          <DemoStat value={fmt(near, 1)} label="how far the lengths are from a critical case" alarming={!space.generic} />
        </div>
        <Callout>
          {!space.generic ? 'A critical case: the chain can be laid out flat along one line. There the space of positions is pinched at a point and is no smooth surface or curve. Change any length a little to get away.'
            : !closes ? 'These rods cannot close up: one is longer than all the others together. The space of positions is empty.'
              : `The positions form ${nameSpace(space.betti)}.${space.betti[0] === 2 ? ' So half of all positions cannot be reached from here without taking the chain apart: they are the mirror images.' : ' It is in one piece, so every position can be reached from every other.'}${space.betti[1] > 2 ? ` There are ${plural(space.betti[1], 'independent loop')}: that many really different ways to move and come back.` : ''}`}
        </Callout>
        <DemoNote>{n === 5 ? 'The two angles at A and B give a place on a torus. For most of them the middle joint has two places, one on each side, which makes two sheets. They join where the middle rods are stretched or folded into a line.' : 'With four rods, one angle is as good as fixed by the other.'} The shape changes only when the lengths pass a critical case. {n === 5 && lengths[1] === lengths[2] ? 'The two middle rods are equal here, so their ends can meet and the middle joint can spin freely. The picture is cut a little there to show how the sheets are joined.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
