'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { boundary, combine, orderOf, quotient, type Column } from '@/lib/algebraic-topology/algebra';
import { gluedGrid } from '@/lib/algebraic-topology/cup';
import { arrow, Callout, INK, Key, Legend, line, plural, Stage, useGlide } from '../shared/kit';

const KINDS = [{ value: 'torus' as const, label: 'Torus' }, { value: 'klein' as const, label: 'Klein bottle' }, { value: 'projective' as const, label: 'Projective plane' }];
const N = 6;
/** Turn every triangle the same way as its neighbours. On a one-sided surface a seam of clashes is left, and twice that seam is a rim. */
export function OrientEverythingDemo() {
  const [kind, setKind] = useState<'torus' | 'klein' | 'projective'>('klein');
  const g = useMemo(() => gluedGrid(kind, N), [kind]);
  /** For each drawn triangle, its three sides: the edge of the complex, and + if the triangle turning left runs along it. */
  const { sides, twins, classes } = useMemo(() => {
    const s = g.drawn.map((t) => {
      const c = t.sign > 0 ? t.corners : t.corners;
      const [a, b, d] = c;
      const left = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0 ? c : [a, d, b];
      return left.map((p, k) => {
        const q = left[(k + 1) % 3];
        const [u, v] = [g.name(...p), g.name(...q)];
        return { p, q, edge: g.complex.index[1].get([Math.min(u, v), Math.max(u, v)].join(','))!, sign: u < v ? 1 : -1 };
      });
    });
    const m = new Map<number, [number, number][]>();
    s.forEach((list, t) => list.forEach((x) => m.set(x.edge, [...(m.get(x.edge) ?? []), [t, x.sign]])));
    return { sides: s, twins: m, classes: quotient(g.complex.sizes[1], g.complex.d[2]) };
  }, [g]);
  const [turn, setTurn] = useState<{ of: string; at: number[] }>({ of: 'klein', at: [] });
  const now = turn.of === kind && turn.at.length === g.drawn.length ? turn.at : g.drawn.map(() => 1);
  const spread = useGlide(1, 2.6);
  const [wave, setWave] = useState<{ step: number[]; from: number[]; to: number[] } | null>(null);
  const most = wave ? Math.max(...wave.step) + 1 : 1;
  const shown = wave && spread.now < 1 ? wave.to.map((v, i) => (wave.step[i] < spread.now * most ? v : wave.from[i])) : now;
  const clash = [...twins].filter(([, [a, b]]) => shown[a[0]] * a[1] === shown[b[0]] * b[1]).map(([e]) => e);
  // Rim of all triangles, as turned: each clash counted twice.
  const rim = useMemo(() => {
    const all: Column = new Map(g.drawn.map((t, i) => [t.face, t.sign * now[i]]));
    return boundary(g.complex, 2, all);
  }, [g, now]);
  const seam = [...rim].map(([e, v]) => [classes.places[e], v / 2] as const);
  const order = rim.size ? orderOf(classes, combine(classes, seam)) : 1;
  const run = (start: number) => {
    const to = now.slice();
    const step = now.map(() => -1);
    step[start] = 0;
    const queue = [start];
    for (const t of queue) for (const s of sides[t]) {
      const [a, b] = twins.get(s.edge)!;
      const [me, other] = a[0] === t && a[1] === s.sign ? [a, b] : [b, a];
      if (step[other[0]] >= 0) continue;
      step[other[0]] = step[t] + 1;
      to[other[0]] = -to[t] * me[1] * other[1];
      queue.push(other[0]);
    }
    setWave({ step, from: now, to });
    setTurn({ of: kind, at: to });
    spread.set(0);
    spread.go(1);
  };
  const flip = (t: number) => {
    setWave(null);
    setTurn({ of: kind, at: now.map((v, i) => (i === t ? -v : v)) });
  };
  const box = (w: number, h: number) => {
    const k = Math.min(w - 60, h - 50) / N;
    return { k, X: (x: number) => w / 2 + k * (x - N / 2), Y: (y: number) => h / 2 - k * (y - N / 2) };
  };
  return (
    <DemoFrame>
      <Stage
        label={`${plural(g.drawn.length, 'triangle')}, ${plural(clash.length, 'clash', 'clashes')}. Tap a triangle to turn it round.`}
        height={(w) => Math.min(520, Math.max(330, w * 0.62))}
        draw={(ctx, w, h) => {
          const { k, X, Y } = box(w, h);
          sides.forEach((list, t) => {
            const s = shown[t];
            ctx.fillStyle = s > 0 ? 'rgba(45, 212, 191, 0.32)' : 'rgba(192, 132, 252, 0.34)';
            ctx.beginPath();
            list.forEach(({ p }, i) => (i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))));
            ctx.fill();
            const [mx, my] = [0, 1].map((a) => list.reduce((x, y) => x + y.p[a], 0) / 3);
            const r = k * 0.13;
            const a = s > 0 ? 0.6 : 5.6;
            ctx.strokeStyle = s > 0 ? INK.fill : INK.twist;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(X(mx), Y(my), r, 0.6, 5.6);
            ctx.stroke();
            const [px, py, dx, dy, tip] = [X(mx) + r * Math.cos(a), Y(my) + r * Math.sin(a), s * Math.sin(a), -s * Math.cos(a), r * 0.75];
            ctx.fillStyle = ctx.strokeStyle;
            ctx.beginPath();
            ctx.moveTo(px + dx * tip, py + dy * tip);
            ctx.lineTo(px + dy * tip * 0.6, py - dx * tip * 0.6);
            ctx.lineTo(px - dy * tip * 0.6, py + dx * tip * 0.6);
            ctx.fill();
          });
          sides.flat().forEach(({ p, q }) => line(ctx, X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), 'rgba(148, 163, 184, 0.35)', 1));
          const bad = new Set(clash);
          sides.flat().filter((s) => bad.has(s.edge)).forEach(({ p, q }) => line(ctx, X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), INK.wrong, 5));
          const side = (x0: number, y0: number, x1: number, y1: number, colour: string) => arrow(ctx, X(x0), Y(y0), X(x1), Y(y1), colour, 2.5, 11);
          side(-0.24, N / 2 - 0.6, -0.24, N / 2 + 0.6, INK.hollow);
          if (kind === 'torus') side(N + 0.24, N / 2 - 0.6, N + 0.24, N / 2 + 0.6, INK.hollow);
          else side(N + 0.24, N / 2 + 0.6, N + 0.24, N / 2 - 0.6, INK.hollow);
          side(N / 2 - 0.6, -0.22, N / 2 + 0.6, -0.22, INK.loop);
          if (kind === 'projective') side(N / 2 + 0.6, N + 0.22, N / 2 - 0.6, N + 0.22, INK.loop);
          else side(N / 2 - 0.6, N + 0.22, N / 2 + 0.6, N + 0.22, INK.loop);
        }}
        pointer={{
          start: (x, y, w, h) => {
            const { k, X, Y } = box(w, h);
            const [u, v] = [(x - X(0)) / k, (Y(0) - y) / k];
            const [i, j] = [Math.floor(u), Math.floor(v)];
            if (i >= 0 && j >= 0 && i < N && j < N) flip(2 * (i * N + j) + (v - j > u - i ? 1 : 0));
            return null;
          },
          move: () => {},
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Surface" value={kind} onValueChange={(v) => { setKind(v); setWave(null); }} options={KINDS} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={spread.moving} onClick={() => run(Math.floor(Math.random() * g.drawn.length))}>Let one triangle teach the others</ActionButton>
          <ActionButton onClick={() => { setWave(null); setTurn({ of: kind, at: now.map(() => (Math.random() < 0.5 ? 1 : -1)) }); }}>Muddle them</ActionButton>
        </div>
        <Legend><Key colour={INK.fill}>turning left on the page</Key><Key colour={INK.twist}>turning right</Key><Key colour={INK.wrong}>clash: both sides run the same way</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={clash.length} label="edges with a clash" alarming={clash.length > 0} />
          <DemoStat value={rim.size === 0 ? 'the empty chain' : order === 2 ? 'order 2' : order === 1 ? 'a rim' : order} label="what the clashing edges are in H₁" />
        </div>
        <Callout>
          {clash.length === 0 ? 'All triangles agree with all their neighbours. Added together they have no rim, so this surface carries a class in dimension two.'
            : kind === 'torus' ? 'The clashes can be cured here. Turn triangles round, or let one of them teach the others.'
              : 'Turning triangles pushes the orange seam about and never removes it. All triangles together have the seam as their rim, counted twice. So twice the seam is nothing in homology, and the seam itself is something: a class of order 2.'}
        </Callout>
        <DemoNote>Sides with matching arrows are glued. Arrows that run opposite ways across the square mean a flip. A closed surface in one piece can be oriented exactly when its second homology with whole numbers is ℤ and not 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
