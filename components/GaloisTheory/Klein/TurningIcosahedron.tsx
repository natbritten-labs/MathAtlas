'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { Scene3, type Shape3 } from '@/components/ConvexityAndPolytopes/shared/Scene3';
import { abs, cx, sub, type Complex } from '@/lib/complex/arithmetic';
import { five, lift, liftPath, octahedra, solid, solveInvariant, toSphere, type Pair as Point, type Vec3 } from '@/lib/galois/icosahedron';
import { bead, Callout, clamp, cnum, cross, disc, drawGrid, fade, Grip, INK, Key, label, Legend, makeView, Pair, Panel, permText, polyline, ring, ROOTS, Row, Rows, Stage, useSimLoop, type P2 } from '../shared/kit';

const HOME = cx(0.5, 0.7);
export const START = solveInvariant(HOME)!;
const FIRST = five(START);
const R = abs(HOME);
const circle = (c: number, r: number): Complex[] => { const a = Math.atan2(HOME.im, HOME.re - c); return Array.from({ length: 121 }, (_, i) => cx(c + r * Math.cos(a + (2 * Math.PI * i) / 120), r * Math.sin(a + (2 * Math.PI * i) / 120))); };
export const LOOPS: Record<string, { name: string; path: Complex[] }> = { zero: { name: 'Round 0', path: circle(0, R) }, one: { name: 'Round 1', path: circle(1, R) }, both: { name: 'Round both', path: circle(0.5, 0.7) } };
const BODY = solid();
const OCT = octahedra();
const seen = (p: Point): Vec3 => toSphere(p);
interface Trip { p: Point; z: Complex; trail: Vec3[]; road: Complex[] }
export function TurningIcosahedron() {
  const [s, setS] = useState<Trip>(() => { const path = LOOPS.both.path; const ps = liftPath(START, path); return { p: ps ? ps[ps.length - 1] : START, z: HOME, trail: (ps ?? [START]).map(seen), road: path }; });
  const [play, setPlay] = useState<{ path: Complex[]; i: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const go = (to: Complex, now: Trip): Trip => {
    // Keep clear of the special values, where two or more numbers would meet.
    if (abs(to) < 0.06 || abs(sub(to, cx(1))) < 0.06 || abs(to) > 6) return now;
    const near = abs(sub(to, now.z)) < 0.04 ? lift(now.p, to) : null;
    const direct = near && Math.hypot(...seen(near).map((v, k) => v - seen(now.p)[k])) < 0.12 ? near : null;
    const ps = direct ? [now.p, direct] : liftPath(now.p, [now.z, to]);
    if (!ps) return now;
    return { p: ps[1], z: to, trail: [...now.trail.slice(-900), seen(ps[1])], road: [...now.road.slice(-900), to] };
  };
  useSimLoop((dt) => {
    if (!play) return;
    const i = Math.min(play.path.length - 1, play.i + Math.max(1, Math.round(dt * 45)));
    setS((v) => { let w = v; for (let k = play.i + 1; k <= i; k++) w = go(play.path[k], w); return w; });
    setPlay(i >= play.path.length - 1 ? null : { ...play, i });
  }, play !== null, box);
  const run = (id: string) => {
    if (play) return;
    // Back to the ring first, and the loop from there.
    const back = Array.from({ length: 20 }, (_, k) => cx(s.z.re + ((HOME.re - s.z.re) * (k + 1)) / 20, s.z.im + ((HOME.im - s.z.im) * (k + 1)) / 20));
    const home = abs(sub(s.z, HOME)) < 1e-9;
    const path = home ? LOOPS[id].path : [...back, ...LOOPS[id].path];
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setS((v) => path.reduce<Trip>((w, z) => go(z, w), { ...v, trail: [], road: [] })); return; }
    setS((v) => ({ ...v, trail: [seen(v.p)], road: [v.z] }));
    setPlay({ path, i: 0 });
  };
  const roots = five(s.p);
  const home = abs(sub(s.z, HOME)) < 0.03;
  const perm = useMemo(() => { if (!home) return null; const now = five(liftPath(s.p, [s.z, HOME])?.[1] ?? s.p); return now.map((r) => FIRST.reduce((b, f, j) => (abs(sub(f, r)) < abs(sub(FIRST[b], r)) ? j : b), 0)); }, [home, s]);
  const shape = useMemo((): Shape3 => {
    const at = seen(s.p);
    const grow = (v: Vec3, k: number): Vec3 => [v[0] * k, v[1] * k, v[2] * k];
    const rods: NonNullable<Shape3['rods']> = BODY.edges.map(([a, b]) => ({ from: BODY.corners[a], to: BODY.corners[b], colour: '#94a3b8', r: 0.012 }));
    s.trail.forEach((v, i) => { if (i && Math.hypot(...v.map((c, k) => c - s.trail[i - 1][k])) > 1e-5) rods.push({ from: grow(s.trail[i - 1], 1.06), to: grow(v, 1.06), colour: INK.exact, r: 0.014 }); });
    return {
      faces: BODY.faces.map((f) => ({ loop: f.map((i) => BODY.corners[i]), colour: '#334155', alpha: 0.92 })),
      rods,
      // The middles of the edges, in the colour of their octahedron.
      balls: [...OCT.flatMap((o, k) => o.map((v) => ({ at: grow(v, 0.86), colour: ROOTS[k], r: 0.062 }))), { at: grow(seen(START), 1.06), colour: '#94a3b8', r: 0.05 }, { at: grow(at, 1.06), colour: INK.out, r: 0.075 }],
    };
  }, [s]);
  const far = 1.25 * Math.max(...roots.map(abs), ...FIRST.map(abs));
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3 shape={shape} reach={1.25} height={(w) => Math.min(430, w)} label="An icosahedron with the middles of its edges in five colours, and a point that moves over it" />
        <Pair>
          <Panel title="The number Z. Drag it round 0 or 1">
            <Stage height={(w) => Math.min(330, w)} label={`Z = ${cnum(s.z)}`} draw={(ctx, w, h) => {
              const v = makeView(w, h, 1.7, 0.5, 0);
              drawGrid(ctx, v);
              polyline(ctx, s.road.map((z): P2 => [v.X(z.re), v.Y(z.im)]), fade(INK.exact, 0.7), 2);
              for (const [x, t] of [[0, 'faces'], [1, 'edges']] as const) { cross(ctx, v.X(x), v.Y(0)); label(ctx, `${x}: ${t}`, v.X(x), v.Y(0) + 18, INK.bad, 'center'); }
              ring(ctx, v.X(HOME.re), v.Y(HOME.im), 13, INK.good, 2);
              disc(ctx, v.X(s.z.re), v.Y(s.z.im), 8, INK.out);
            }} overlay={(w, h) => { const v = makeView(w, h, 1.7, 0.5, 0); return <Grip clear x={v.X(s.z.re)} y={v.Y(s.z.im)} colour={INK.out} name="Z" value={cnum(s.z)} onMove={(x, y) => { if (play) return; const z = cx(clamp(v.x(x), -1.15, 2.15), clamp(v.y(y), -1.65, 1.65)); setS((q) => go(abs(sub(z, HOME)) < 0.05 ? HOME : z, q)); }} onNudge={(x, y) => { if (!play) setS((q) => go(cx(clamp(q.z.re + 0.05 * x, -1.15, 2.15), clamp(q.z.im + 0.05 * y, -1.65, 1.65)), q)); }} />; }} />
          </Panel>
          <Panel title="Five solutions of one quintic">
            <Stage height={(w) => Math.min(330, w)} label={`Five numbers ${roots.map((r) => cnum(r)).join(', ')}`} draw={(ctx, w, h) => {
              const v = makeView(w, h, far);
              drawGrid(ctx, v, { step: far / 2 });
              FIRST.forEach((r, i) => ring(ctx, v.X(r.re), v.Y(r.im), 14, fade(ROOTS[i], 0.8), 2));
              roots.forEach((r, i) => bead(ctx, v.X(r.re), v.Y(r.im), i, { r: 10 }));
            }} />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={INK.out}>the point p over the solid, and its number Z</Key>
        <Key dot colour="#94a3b8">where p started</Key>
        <Key dot colour={ROOTS[0]}>one colour: six edge middles, the corners of an octahedron, and one solution</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {Object.entries(LOOPS).map(([id, l]) => <ActionButton key={id} disabled={play !== null} onClick={() => run(id)}>{l.name}</ActionButton>)}
          <ActionButton onClick={() => { setPlay(null); setS({ p: START, z: HOME, trail: [START].map(seen), road: [HOME] }); }}>Start again</ActionButton>
        </div>
        <Callout>
          {!perm ? <><strong>On the way.</strong> Bring Z back into its green ring to see who has gone where.</>
            : perm.every((j, i) => j === i) ? <><strong>Z is home, and so are all five solutions.</strong> The point p is back where it began.</>
              : <><strong>Z is home, and the solutions have moved: {permText(perm)}.</strong> The point p stands at another place. One turn of the solid takes the first place to it, and that turn moves the five colours in just this way.</>}
        </Callout>
        <Rows>
          <Row name="Round 0">a third of a turn about the middle of a face: three solutions go round</Row>
          <Row name="Round 1">half a turn about the middle of an edge: two pairs swap</Row>
          <Row name="Round both">a fifth of a turn about a corner: all five go round</Row>
          <Row name="Turns in all">60, one for each even shuffle of five things: the group A<sub>5</sub></Row>
        </Rows>
        <DemoNote>Z is a fraction of two polynomials in the place of p. It takes the same value at 60 places, the images of p under the 60 turns. It is 0 at the middles of faces, 1 at the middles of edges and infinite at the corners. Turn the solid by dragging it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
