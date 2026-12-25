'use client';

import React, { useRef, useState } from 'react';
import { LINKS, carry, relax, straight, twist, type Quat } from '@/lib/group-theory/belt';
import { group } from '@/lib/group-theory/catalogue';
import { times } from '@/lib/group-theory/finite';
import { solid } from '@/lib/group-theory/solids';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, INK, OptionGroup, blend, ease, several, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { drawGround, drawSolid, lit, project, type Spot } from '../shared/perspective';
import { TableView } from '../shared/TableView';

type V3 = [number, number, number];
const AXES = ['i', 'j', 'k'] as const;
const COLOURS = [INK.a, INK.b, INK.result];
const CUBE = solid('cube');
const R0 = 0.36;
const WALL = 1.12;
const DIRECTIONS: { d: V3; side: V3; axis: number }[] = [
  { d: [1, 0, 0], side: [0, 1, 0], axis: 0 }, { d: [-1, 0, 0], side: [0, 1, 0], axis: 0 },
  { d: [0, 1, 0], side: [0, 0, 1], axis: 1 }, { d: [0, -1, 0], side: [0, 0, 1], axis: 1 },
  { d: [0, 0, 1], side: [1, 0, 0], axis: 2 }, { d: [0, 0, -1], side: [1, 0, 0], axis: 2 },
];
const HUE = ['#f8fafc', '#e2e8f0', '#38bdf8', '#0369a1', '#fbbf24', '#b45309', '#a78bfa', '#6d28d9'];

/** A box on ribbons. Half-turns of it make the quaternion group, and the ribbons keep the sign. */
export function QuaternionTable() {
  const Q = group('Q_8');
  const [at, setAt] = useState(1);
  const [last, setLast] = useState<{ from: number; by: number } | null>(null);
  const [turns, setTurns] = useState(2);
  const [strands, setStrands] = useState<2 | 6>(2);
  const [relaxing, setRelaxing] = useState(false);
  const [calm, setCalm] = useState(false);
  const still = useStill();
  // Begin with a full turn made, about the upright axis.
  const path = useRef<Quat[]>(twist(straight(), 1, 2 * Math.PI));
  const queue = useRef<{ axis: number; sign: number }[]>([]);
  const move = useRef<{ base: Quat[]; axis: number; sign: number; t: number } | null>(null);

  const press = (axis: number, sign = 1) => {
    const by = 2 + 2 * axis + (sign < 0 ? 1 : 0);
    setLast({ from: at, by });
    setAt(times(Q, at, by));
    setTurns((t) => t + 1);
    setCalm(false);
    setRelaxing(false);
    if (still) path.current = twist(path.current, axis, sign * Math.PI);
    else queue.current.push({ axis, sign });
  };
  const reset = () => {
    path.current = straight();
    queue.current = [];
    move.current = null;
    setAt(0);
    setLast(null);
    setTurns(0);
    setRelaxing(false);
    setCalm(false);
  };
  const upright = at < 2;

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-[3fr_2fr]">
        <Space
          height={440}
          scale={0.4}
          label={`A box held by ${strands} ribbons, after ${several(turns, 'half-turn')}. The turns multiply to ${Q.names[at]}.`}
          frame={(dt) => {
            const m = move.current;
            if (m) {
              m.t = Math.min(1, m.t + dt / 0.9);
              path.current = twist(m.base, m.axis, m.sign * Math.PI * ease(m.t));
              if (m.t >= 1) move.current = null;
              return true;
            }
            const next = queue.current.shift();
            if (next) {
              move.current = { base: path.current, ...next, t: 0 };
              return true;
            }
            if (!relaxing) return false;
            // Long queues of twists hold more slack, and need longer to give it up.
            const s = relax(path.current, still ? 6000 : 13);
            if (s < 0.004) {
              setRelaxing(false);
              setCalm(true);
            }
            return true;
          }}
          draw={(ctx, view) => {
            drawGround(ctx, view, upright && at === 1 ? INK.bad : INK.chosen, 0.13);
            const p = path.current;
            type Quad = { z: number; c: Spot[]; colour: string; n: V3 };
            const quads: Quad[] = [];
            const used = strands === 2 ? DIRECTIONS.slice(2, 4) : DIRECTIONS;
            const half = strands === 2 ? 0.13 : 0.075;
            for (const { d, side, axis } of used) {
              let before: V3[] | null = null;
              for (let i = 0; i <= LINKS; i++) {
                const r = WALL + (R0 - WALL) * (i / LINKS);
                const edge = (k: number) => {
                  const v = carry(p[i], [d[0] * r + side[0] * k, d[1] * r + side[1] * k, d[2] * r + side[2] * k]);
                  const t = view.turn;
                  return [t[0] * v[0] + t[1] * v[1] + t[2] * v[2], t[3] * v[0] + t[4] * v[1] + t[5] * v[2], t[6] * v[0] + t[7] * v[1] + t[8] * v[2]] as V3;
                };
                const now = [edge(-half), edge(half)];
                if (before) {
                  const [a, b, c, e] = [before[0], before[1], now[1], now[0]];
                  const [u, w]: V3[] = [[c[0] - a[0], c[1] - a[1], c[2] - a[2]], [e[0] - b[0], e[1] - b[1], e[2] - b[2]]];
                  let n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
                  const l = Math.hypot(...n) || 1;
                  const front = n[2] >= 0;
                  n = [n[0] / l, n[1] / l, n[2] / l].map((x) => (front ? x : -x)) as V3;
                  const corners = [a, b, c, e];
                  quads.push({ z: corners.reduce((s, q) => s + q[2], 0) / 4, c: corners.map((q) => project(view, q, true)), colour: front ? COLOURS[axis] : blend(COLOURS[axis], '#0f172a', 0.5), n });
                }
                before = now;
              }
            }
            quads.sort((x, y) => x.z - y.z);
            const paint = (from: (q: Quad) => boolean) => {
              for (const q of quads) {
                if (!from(q)) continue;
                ctx.beginPath();
                q.c.forEach((s, i) => (i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y)));
                ctx.closePath();
                ctx.fillStyle = lit(q.colour, q.n);
                ctx.fill();
                ctx.strokeStyle = ctx.fillStyle;
                ctx.lineWidth = 0.8;
                ctx.stroke();
              }
            };
            // The wall the ribbons are fixed to.
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            ctx.lineWidth = 1;
            for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) {
              ctx.beginPath();
              for (let i = 0; i <= 72; i++) {
                const v: V3 = [0, 0, 0];
                v[a] = WALL * Math.cos((i / 36) * Math.PI);
                v[b] = WALL * Math.sin((i / 36) * Math.PI);
                const s = project(view, v);
                if (i) ctx.lineTo(s.x, s.y);
                else ctx.moveTo(s.x, s.y);
              }
              ctx.stroke();
            }
            paint((q) => q.z < 0);
            const end = p[LINKS];
            const box = { corners: CUBE.corners.map((c) => carry(end, c as V3)), faces: CUBE.faces };
            drawSolid(ctx, view, box, (f) => {
              // Colour the faces by the axis that pierces them, with the far end darker.
              const m = CUBE.faces[f].reduce<V3>((s, i) => [s[0] + CUBE.corners[i][0], s[1] + CUBE.corners[i][1], s[2] + CUBE.corners[i][2]], [0, 0, 0]);
              const k = m.findIndex((x) => Math.abs(x) > 1);
              return { colour: m[k] > 0 ? COLOURS[k] : blend(COLOURS[k], '#e2e8f0', 0.72), text: m[k] > 0 ? AXES[k] : '' };
            }, { size: R0 * 1.25, panel: 0.1 });
            paint((q) => q.z >= 0);
          }}
        />
        <TableView
          n={8}
          order={ALL}
          names={Q.names}
          height={360}
          label="The multiplication table of the quaternion group."
          cell={(a, b) => ({ colour: HUE[times(Q, a, b)], text: Q.names[times(Q, a, b)] })}
          chosen={last && [last.from, last.by]}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {AXES.map((a, i) => (
            <ActionButton key={a} onClick={() => press(i)}><span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLOURS[i] }} />Half-turn {a}</ActionButton>
          ))}
          <ActionButton primary onClick={() => setRelaxing(true)} disabled={relaxing || calm || turns === 0}>Shake the ribbons out</ActionButton>
          <ActionButton onClick={reset} disabled={turns === 0}>Start again</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Ribbons" options={[{ value: 2, label: 'Two ribbons' }, { value: 6, label: 'Six ribbons' }]} value={strands} onValueChange={(v) => setStrands(v as 2 | 6)} />
          <ActionButton onClick={() => {
            // Two whole turns about one axis.
            reset();
            path.current = twist(straight(), 1, 4 * Math.PI);
            setTurns(4);
          }}>Give it two full turns</ActionButton>
        </div>
        <DemoCallout>
          The turns so far come to <strong>{Q.names[at]}</strong>.{' '}
          {turns === 0 ? (
            <>Nothing is twisted. Turn the box over twice in the same direction, and shake.</>
          ) : at === 0 ? (
            calm ? <>The box never moved while the ribbons were shaking, and they have come out flat. Two full turns are the same as none.</> : <>The box is upright, and the ribbons look badly twisted. Shake them out.</>
          ) : at === 1 ? (
            calm ? <>The box is upright, yet a full twist is left in the ribbons. No shaking will remove it. Only another full turn can.</> : <>The box is upright again, but the ribbons have a full turn in them. Try to shake it out.</>
          ) : (
            <>The box has made a half-turn about its {AXES[(at >> 1) - 1]} axis{at % 2 ? ', and the minus sign says that the ribbons hold one more full turn than they need' : ''}.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
