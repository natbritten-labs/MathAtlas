'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { evenly, pathLength, rounds, tighten, tug, type BallPath } from '@/lib/algebraic-topology/turning';
import { unit } from '@/lib/polytopes/vec';
import { Callout, disc, fmt, INK, Key, Legend, Pair, Panel, polyline, Scene3, Stage, useRunning, type Eye, type Shape3 } from '../shared/kit';
import { tube } from '../shared/draw';

const TURNS = ['once', 'twice', 'three times', 'four times'];
const BALL = ((): NonNullable<Shape3['faces']> => {
  const [m, n] = [18, 36];
  const p = (i: number, j: number) => {
    const [a, b] = [(Math.PI * i) / m, (2 * Math.PI * j) / n];
    return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
  };
  return Array.from({ length: m * n }, (_, k) => {
    const [i, j] = [Math.floor(k / n), k % n];
    const loop = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)].map((v) => v.map((x) => 0.985 * x));
    // With the first corner at a pole the loop is a triangle; put a good corner first.
    const good = i === 0 ? [loop[2], loop[3], loop[0]] : loop;
    return { loop: good, normals: good, colour: '#9f1239', alpha: 0.32, id: k };
  });
})();
const rim = Array.from({ length: 72 }, (_, i) => [Math.cos((2 * Math.PI * i) / 72), 0, Math.sin((2 * Math.PI * i) / 72)]);
const eq = (p: readonly number[], y: number) => (p[1] < 0 !== y < 0 ? p.map((v) => 0 - v) : p.slice());
/** A loop on the projective plane, pulled tight like a rubber band. Run once it stays; run twice it slips off. */
export function ProjectiveLoopDemo() {
  const [k, setK] = useState(1);
  const [path, setPath] = useState<BallPath>(() => rounds(1));
  const [running, setRunning] = useRunning();
  const now = useRef(path);
  const held = useRef(-1);
  const length = pathLength(path);
  const done = length < 0.06;
  const set = (p: BallPath) => {
    now.current = p;
    setPath(p);
  };
  const clock = useRef(0);
  const other = useMemo(() => path.points.map((p) => p.map((v) => 0 - v)), [path]);
  const shape = useMemo((): Shape3 => {
    const dot0 = path.points[0];
    const lifted = [...path.points, path.points[0].map((v) => v * path.end)];
    return {
      faces: BALL,
      rods: [...tube(lifted, INK.loop, 0.022), ...tube([...other, other[0].map((v) => v * path.end)], '#a16207', 0.012), ...tube(rim, '#64748b', 0.005, true)],
      balls: path.points.map((p, i) => ({ at: p, colour: INK.loop, r: i ? 0.001 : 0.045, id: i })).concat([{ at: dot0.map((v) => 0 - v), colour: '#a16207', r: 0.045, id: -1 }]),
    };
  }, [path, other]);
  const step = (dt: number): void => {
    if (!running) return;
    clock.current += Math.min(dt, 0.05);
    if (clock.current < 1 / 40) return;
    clock.current = 0;
    if (pathLength(now.current) < 0.05 && held.current < 0) return;
    const before = pathLength(now.current);
    const next = evenly(tighten(now.current, 2, held.current));
    // Evening out would move the held point; while something is held, only tighten.
    const chosen = held.current >= 0 ? tighten(now.current, 2, held.current) : next;
    if (held.current < 0 && Math.abs(before - pathLength(chosen)) < 1e-6) return;
    set(chosen);
  };
  const grab = (i: number, eye: Eye) => {
    held.current = i;
    return {
      move: (x: number, y: number) => {
        const p = eye.beside(x, y, now.current.points[i]);
        const { from, along } = eye.ray(x, y);
        const b = from.reduce((s, v, j) => s + v * along[j], 0);
        const c = from.reduce((s, v) => s + v * v, 0) - 1;
        const h = b * b - c;
        set(tug(now.current, i, h > 0 ? from.map((v, j) => v + (-b - Math.sqrt(h)) * along[j]) : unit(p)));
      },
      end: () => {
        held.current = -1;
      },
    };
  };
  const load = (n: number) => {
    setK(n);
    set(rounds(n));
  };
  const odd = k % 2 === 1;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The projective plane as a ball whose opposite points are one point">
          <Scene3 shape={shape} reach={1.22} label={`A loop going round ${TURNS[k - 1]}`} height={(w) => Math.min(420, Math.max(300, w * 0.9))} onFrame={(dt) => step(dt)} grab={(hit, eye) => (hit.kind === 'ball' && hit.id >= 0 ? grab(hit.id, eye) : null)} />
        </Panel>
        <Panel title="The same as a disc: leave at the rim, come back in opposite">
          <Stage
            label="The loop on the disc model"
            height={(w) => Math.min(420, Math.max(300, w * 0.9))}
            draw={(ctx, w, h) => {
              const r = Math.min(w, h) / 2 - 22;
              const [X, Y] = [w / 2, h / 2];
              disc(ctx, X, Y, r, 'rgba(159, 18, 57, 0.4)');
              ctx.strokeStyle = INK.mute;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(X, Y, r, 0, 2 * Math.PI);
              ctx.stroke();
              const at = (p: readonly number[]): [number, number] => {
                const s = 1 / (1 + Math.abs(p[1]));
                return [X + r * p[0] * s * 1, Y + r * p[2] * s];
              };
              const all = [...path.points, path.points[0].map((v) => v * path.end)];
              let run: [number, number][] = [];
              const flush = () => {
                if (run.length > 1) polyline(ctx, run, INK.loop, 3);
                run = [];
              };
              for (let i = 0; i + 1 < all.length; i++) {
                const [a, b] = [all[i], all[i + 1]];
                if (!run.length) run.push(at(eq(a, 1)));
                if (a[1] < 0 !== b[1] < 0) {
                  const t = a[1] / (a[1] - b[1]);
                  const m = unit(a.map((v, j) => v + t * (b[j] - v)));
                  const out = a[1] < 0 ? m.map((v) => 0 - v) : m;
                  run.push([X + r * out[0], Y + r * out[2]]);
                  flush();
                  run.push([X - r * out[0], Y - r * out[2]]);
                }
                run.push(at(eq(b, 1)));
              }
              flush();
              const [x, y] = at(eq(path.points[0], 1));
              disc(ctx, x, y, 5.5, INK.law);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="How often the loop goes round" value={k} onValueChange={load} options={[1, 2, 3, 4].map((n) => ({ value: n, label: `Round ${TURNS[n - 1]}` }))} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => { if (done) load(k); setRunning(!running || done); }}>{done ? 'Lay it out again' : running ? 'Stop pulling' : 'Pull it tight'}</ActionButton>
          <ActionButton disabled={done} onClick={() => { const i = Math.floor(Math.random() * path.points.length); set(tug(now.current, i, unit(path.points[i].map((v) => v + 1.4 * (Math.random() - 0.5))), 8)); }}>Give it a kick</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.loop}>the loop, and its lift to the ball</Key>
          <Key colour="#a16207">its opposite points: the same loop seen again</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={done ? '0' : `${fmt(length / Math.PI)} π`} label="length of the loop, on a ball of radius 1" tone="amber" />
          <DemoStat value={odd ? 'opposite points' : 'the same point'} label="where the path on the ball starts and ends" />
        </div>
        <Callout>
          {done ? `Gone. A loop run ${TURNS[k - 1]} lifts to a path on the ball that closes, and on a ball every closed path shrinks away.`
            : odd ? `Its path on the ball joins two opposite points, so it can never be shorter than half way round, which is π. Pull and kick as you like.${k > 1 ? ' Two of the rounds can undo each other. One is left over.' : ''}`
              : 'Its path on the ball is closed. Nothing holds it, so it will slip off sooner or later. If it balances on a great circle, give it a kick.'}
        </Callout>
        <DemoNote>Drag the yellow loop. Every point pulls towards the middle of its neighbours, as in a stretched rubber band. From the keyboard, use the buttons. A band that runs exactly along a great circle is balanced on a knife’s edge and can rest there for a while.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
