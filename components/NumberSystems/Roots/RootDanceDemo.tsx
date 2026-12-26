'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { carryRoots, cx, cycles, permutation, polyLabel, polyRoots, type Complex } from '@/lib/number-systems/roots';
import { BOLD, Callout, clamp, disc, drawGrid, fade, Grip, INK, Key, Legend, line, makeView, Pair, Panel, polyline, stamp, Stage, useSimLoop } from '../shared/kit';
import { meetings, POLYS } from './polys';

const HUES = [INK.one, INK.two, INK.out, INK.good, INK.third];
const LETTERS = 'ABCDE';
const REACH = 3;
type P2 = [number, number];
const dist = (a: Complex, b: Complex) => Math.hypot(a.re - b.re, a.im - b.im);
export function RootDanceDemo() {
  const [which, setWhich] = useState('five');
  const [k, setK] = useState(0);
  const [p, setP] = useState<Complex[]>(POLYS[0].p);
  const [roots, setRoots] = useState<Complex[]>(() => polyRoots(POLYS[0].p));
  const [running, setRunning] = useState(false);
  const home = useRef({ p: POLYS[0].p, roots });
  const trails = useRef<P2[][]>(roots.map((z) => [[z.re, z.im]]));
  const path = useRef<P2[]>([[p[0].re, p[0].im]]);
  const plan = useRef<{ pts: Complex[]; at: number }>({ pts: [], at: 0 });
  const box = useRef<HTMLDivElement>(null);
  const live = useRef({ p, roots });
  live.current = { p, roots };
  const crosses = useMemo(() => meetings(p, k), [p, k]);
  const degree = p.length - 1;

  const moveTo = (c: Complex) => {
    const now = live.current;
    const to = now.p.map((v, i) => (i === k ? c : v));
    const next = carryRoots(now.p, to, now.roots, clamp(Math.ceil(dist(now.p[k], c) / 0.02), 1, 80));
    next.forEach((z, i) => { const t = trails.current[i]; const e = t[t.length - 1]; if (Math.hypot(z.re - e[0], z.im - e[1]) > 0.008) t.push([z.re, z.im]); if (t.length > 1600) t.shift(); });
    path.current.push([c.re, c.im]);
    if (path.current.length > 1600) path.current.shift();
    live.current = { p: to, roots: next };
    setP(to);
    setRoots(next);
  };
  /** Here becomes the place to come back to. */
  const settle = (poly = live.current.p, r = live.current.roots, coefficient = k) => {
    home.current = { p: poly, roots: r };
    trails.current = r.map((z) => [[z.re, z.im]]);
    path.current = [[poly[coefficient].re, poly[coefficient].im]];
  };
  useSimLoop((dt) => {
    const { pts } = plan.current;
    plan.current.at = Math.min(pts.length - 1, plan.current.at + dt * 60);
    moveTo(pts[Math.floor(plan.current.at)]);
    if (plan.current.at >= pts.length - 1) setRunning(false);
  }, running, box);
  const load = (id: string) => { const q = POLYS.find((v) => v.id === id)!.p; const r = polyRoots(q); setRunning(false); setWhich(id); setK(0); setP(q); setRoots(r); live.current = { p: q, roots: r }; settle(q, r, 0); };
  const travel = (stops: Complex[], loop: { c: Complex; r: number; from: number } | null, back: Complex[]) => {
    const out: Complex[] = [];
    const go = (a: Complex, b: Complex) => { const n = Math.max(1, Math.ceil(dist(a, b) / 0.03)); for (let i = 1; i <= n; i++) out.push(cx(a.re + ((b.re - a.re) * i) / n, a.im + ((b.im - a.im) * i) / n)); };
    for (let i = 0; i + 1 < stops.length; i++) go(stops[i], stops[i + 1]);
    if (loop) { const n = Math.max(60, Math.ceil((2 * Math.PI * loop.r) / 0.03)); for (let i = 1; i <= n; i++) { const t = loop.from + (2 * Math.PI * i) / n; out.push(cx(loop.c.re + loop.r * Math.cos(t), loop.c.im + loop.r * Math.sin(t))); } }
    for (let i = 0; i + 1 < back.length; i++) go(back[i], back[i + 1]);
    return out;
  };
  const start = (pts: Complex[]) => { settle(); plan.current = { pts, at: 0 }; setRunning(true); };
  const here = p[k];
  const lasso = (n: number) => {
    const order = crosses.slice().sort((a, b) => dist(a, here) - dist(b, here));
    const c = order[n % order.length];
    const near = Math.min(...crosses.filter((x) => x !== c).map((x) => dist(x, c)), 0.8);
    const r = Math.min(0.35, near / 2.2, Math.max(0.05, dist(here, c) * 0.8));
    const from = Math.atan2(here.im - c.im, here.re - c.re);
    const gate = cx(c.re + r * Math.cos(from), c.im + r * Math.sin(from));
    start(travel([here, gate], { c, r, from }, [gate, here]));
  };
  const round = () => {
    const r = 0.35 + Math.max(...crosses.map((c) => Math.hypot(c.re, c.im)), Math.hypot(here.re, here.im));
    const from = Math.atan2(here.im, here.re);
    const gate = cx(r * Math.cos(from), r * Math.sin(from));
    start(travel([here, gate], { c: cx(0), r, from }, [gate, here]));
  };
  const back = dist(here, home.current.p[k]) < 0.03;
  const moved = path.current.length > 25;
  const perm = back && moved ? permutation(home.current.roots, roots) : null;
  const same = perm?.every((v, i) => v === i);
  const wideC = Math.max(1.4, 0.7 + Math.max(...crosses.map((c) => Math.max(Math.abs(c.re), Math.abs(c.im))), Math.abs(home.current.p[k].re), Math.abs(home.current.p[k].im)));
  const names = Array.from({ length: degree }, (_, i) => `c_${i}`);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={<>Where the coefficient c<sub>{k}</sub> is</>}>
            <Stage
              height={(w) => Math.min(360, w)}
              label={`The plane of the coefficient, now at ${here.re.toFixed(2)} + ${here.im.toFixed(2)}i. ${crosses.length} places where two roots would meet are marked.`}
              draw={(ctx, w, h) => {
                const v = makeView(w, h, wideC);
                drawGrid(ctx, v);
                polyline(ctx, path.current.map(([x, y]) => [v.X(x), v.Y(y)]), fade(INK.exact, 0.6), 2);
                for (const c of crosses) { const [x, y] = [v.X(c.re), v.Y(c.im)]; line(ctx, x - 6, y - 6, x + 6, y + 6, INK.bad, 3); line(ctx, x - 6, y + 6, x + 6, y - 6, INK.bad, 3); }
                const s = home.current.p[k];
                ctx.strokeStyle = INK.exact;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(v.X(s.re), v.Y(s.im), 11, 0, 2 * Math.PI);
                ctx.stroke();
              }}
              overlay={(w, h) => { const v = makeView(w, h, wideC); return <Grip x={v.X(here.re)} y={v.Y(here.im)} colour={INK.exact} name="The coefficient" value={`${here.re.toFixed(2)} + ${here.im.toFixed(2)}i`} onMove={(x, y) => { setRunning(false); moveTo(cx(clamp(v.x(x), -wideC, wideC), clamp(v.y(y), -wideC, wideC))); }} onNudge={(x, y) => { setRunning(false); moveTo(cx(clamp(here.re + 0.05 * x, -wideC, wideC), clamp(here.im + 0.05 * y, -wideC, wideC))); }} />; }}
            />
          </Panel>
          <Panel title="Where the solutions go">
            <Stage
              height={(w) => Math.min(360, w)}
              label={`The ${degree} solutions: ${roots.map((z, i) => `${LETTERS[i]} at ${z.re.toFixed(2)} + ${z.im.toFixed(2)}i`).join(', ')}`}
              draw={(ctx, w, h) => {
                const v = makeView(w, h, Math.min(REACH, Math.max(1.7, 0.4 + Math.max(...roots.map((z) => Math.hypot(z.re, z.im))))));
                drawGrid(ctx, v);
                trails.current.forEach((t, i) => polyline(ctx, t.map(([x, y]) => [v.X(x), v.Y(y)]), fade(HUES[i], 0.65), 2));
                home.current.roots.forEach((z, i) => { ctx.strokeStyle = HUES[i]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(v.X(z.re), v.Y(z.im), 14, 0, 2 * Math.PI); ctx.stroke(); });
                roots.forEach((z, i) => { disc(ctx, v.X(z.re), v.Y(z.im), 9.5, HUES[i]); stamp(ctx, LETTERS[i], v.X(z.re), v.Y(z.im) + 0.5, '#0a0a1a', BOLD); });
              }}
            />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={INK.exact}>the coefficient and its way</Key>
        <Key colour={INK.bad}>crosses: two solutions would meet</Key>
        <Key colour={INK.one}>rings: where each solution began</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Polynomial" value={which} onValueChange={load} options={POLYS.map((v) => ({ value: v.id, label: v.name }))} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Move the coefficient</span>
          <OptionGroup aria-label="Coefficient" value={k} onValueChange={(v) => { setRunning(false); setK(v); settle(live.current.p, live.current.roots, v); }} options={names.map((n, i) => ({ value: i, label: n }))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={running || !crosses.length} onClick={() => lasso(0)}>Round the nearest cross</ActionButton>
          <ActionButton disabled={running || crosses.length < 2} onClick={() => lasso(1)}>Round the next one</ActionButton>
          <ActionButton disabled={running || !crosses.length} onClick={round}>Round them all</ActionButton>
          <ActionButton onClick={() => load(which)}>Start again</ActionButton>
        </div>
        <Callout>
          {running ? 'The coefficient is on its way. Each solution follows it without a jump.'
            : perm ? same ? <><strong>Every solution is back in its own ring.</strong> This way round did not mix them up.</> : <><strong>The equation is back where it was, and the solutions have changed places: {cycles(perm, LETTERS)}.</strong> Read (A B) as: A now stands where B was, and B where A was. Longer brackets go round in a ring.</>
              : moved ? 'Bring the coefficient back into its white ring and see who stands where.'
                : 'Drag the white handle round one of the crosses and back into its ring, or let a button do it.'}
        </Callout>
        <DemoNote>
          The equation is z<sup>{degree}</sup> + … + c<sub>0</sub> = 0, now {polyLabel(p)} = 0 (coefficients rounded to one place). A loop that goes round no cross brings every solution home. A formula such as (−b ± √D)/2 has to swap its two values when D goes once round 0, and the ± is how it admits to that.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
