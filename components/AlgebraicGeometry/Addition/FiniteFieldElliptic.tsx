'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { addMod, lineMod, multiplesMod, pointsMod, smoothMod } from '@/lib/algebraic-geometry/cubicGroup';
import { DemoCallout, INK, Key, label, Legend, plural } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';

const PRIMES = [11, 17, 23, 31, 43, 61];
const mod = (v: number, p: number) => ((v % p) + p) % p;
const show = (p: readonly number[] | null) => (p ? `(${p[0]}, ${p[1]})` : 'infinity');

export function FiniteFieldElliptic() {
  const [p, setP] = useState(23);
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [mode, setMode] = useState<'add' | 'orbit'>('add');
  const [pick, setPick] = useState({ P: 5, Q: 13 });
  const ok = smoothMod(a, b, p);
  const points = useMemo(() => pointsMod(a, b, p), [a, b, p]);
  const orders = useMemo(() => (ok ? points.map((v) => multiplesMod(a, p, v).length) : []), [ok, points, a, p]);
  const top = Math.max(1, ...orders);
  const total = points.length + 1;
  const n = points.length;
  const [i, k] = [Math.min(pick.P, n - 1), Math.min(pick.Q, n - 1)];
  const P = points[i] ?? null;
  const Q = points[k] ?? null;
  const live = ok && P && Q;
  const L = live ? lineMod(a, p, P, Q) : null;
  const sum = live ? addMod(a, p, P, Q) : null;
  const orbit = useMemo(() => (ok && points[i] ? multiplesMod(a, p, points[i]) : []), [ok, points, i, a, p]);
  const tap = (x: number, y: number) => {
    let best = -1;
    let near = 0.9;
    points.forEach((v, m) => {
      const d = Math.hypot(v[0] - x, v[1] - y);
      if (d < near) [near, best] = [d, m];
    });
    if (best < 0) return;
    if (mode === 'orbit') setPick({ ...pick, P: best });
    else setPick({ P: k, Q: best });
  };
  return (
    <DemoFrame>
      <Plane
        window={{ cx: (p - 1) / 2, cy: (p - 1) / 2, span: p / 2 + 0.9 }}
        grid={false}
        className="aspect-square sm:mx-auto sm:max-w-[560px]"
        label={`${n} points on a grid of ${p} by ${p}`}
        onTap={tap}
        deps={[points, mode, i, k, orbit, ok]}
        draw={(ctx, f) => {
          const r = Math.max(2.4, Math.min(7, f.unit * 0.3));
          ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
          for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) ctx.fillRect(f.x(x) - 0.8, f.y(y) - 0.8, 1.6, 1.6);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(f.x(-0.5), f.y(p / 2));
          ctx.lineTo(f.x(p - 0.5), f.y(p / 2));
          ctx.stroke();
          ctx.setLineDash([]);
          if (mode === 'add' && live) {
            for (let x = 0; x < p; x++) {
              if (L) mark(ctx, f.x(x), f.y(mod(L.m * x + L.c, p)), 'square', INK.other, Math.max(2, r * 0.55));
              else mark(ctx, f.x(P[0]), f.y(x), 'square', INK.other, Math.max(2, r * 0.55));
            }
          }
          if (mode === 'orbit') {
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            orbit.forEach((v, m) => v && (m ? ctx.lineTo(f.x(v[0]), f.y(v[1])) : ctx.moveTo(f.x(v[0]), f.y(v[1]))));
            ctx.stroke();
          }
          const reached = new Set(orbit.map(show));
          for (const v of points) mark(ctx, f.x(v[0]), f.y(v[1]), 'disc', mode === 'orbit' && reached.has(show(v)) ? INK.found : INK.curve, r);
          const name = (v: readonly number[] | null, t: string, colour: string) => {
            if (!v) return;
            mark(ctx, f.x(v[0]), f.y(v[1]), 'ring', colour, r + 4);
            label(ctx, t, f.x(v[0]) + (v[0] > p * 0.8 ? -r - 7 : r + 7), f.y(v[1]) - 11, colour, v[0] > p * 0.8 ? 'right' : 'left', 'bold 14px ui-sans-serif, system-ui, sans-serif');
          };
          if (!live) return;
          name(P, mode === 'add' && i === k ? 'P = Q' : 'P', '#ffffff');
          if (mode === 'add' && i !== k) name(Q, 'Q', '#ffffff');
          if (mode === 'add') name(sum, i === k ? '2P' : 'P + Q', INK.found);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="What to do" options={[{ value: 'add', label: 'Add two points' }, { value: 'orbit', label: 'All multiples of P' }]} value={mode} onValueChange={setMode} />
        <OptionGroup aria-label="Hours on the clock, a prime p" options={PRIMES.map((v) => ({ value: v, label: `p = ${v}` }))} value={p} onValueChange={setP} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="a in y² = x³ + ax + b" value={a} min={-8} max={8} displayValue={`${a}`.replace('-', '−')} onValueChange={setA} />
          <LabeledSlider label="b in y² = x³ + ax + b" value={b} min={-8} max={8} displayValue={`${b}`.replace('-', '−')} onValueChange={setB} />
          {n > 0 && <LabeledSlider label="Choose P" value={i} min={0} max={n - 1} displayValue={show(P)} onValueChange={(v) => setPick({ ...pick, P: v })} />}
          {n > 0 && mode === 'add' && <LabeledSlider label="Choose Q" value={k} min={0} max={n - 1} displayValue={show(Q)} onValueChange={(v) => setPick({ ...pick, Q: v })} />}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={total} label="points, with the one at infinity" />
          <DemoStat value={!live ? '—' : mode === 'add' ? show(sum) : orbit.length} label={mode === 'add' ? 'P + Q' : 'copies of P that make zero'} />
          <DemoStat value={ok ? (top === total ? `${total}` : `${total / top} × ${top}`) : '—'} label={top === total ? 'one cycle holds every point' : 'the group is a product of two cycles'} />
        </div>
        <Legend>
          <Key colour={INK.curve} dot>points of the curve</Key>
          {mode === 'add' ? <Key colour={INK.other} dot>the line, wrapping round (squares)</Key> : <Key colour={INK.found} dot>multiples of P</Key>}
        </Legend>
        <DemoCallout>
          {!ok ? (
            <p><strong>Singular modulo {p}.</strong> Here 4a³ + 27b² is a multiple of {p}, so this curve is not smooth on this clock, and points cannot all be added. Change a or b.</p>
          ) : !live ? (
            <p><strong>Only the point at infinity.</strong> No x makes x³ + ax + b a square on this clock. Change a or b.</p>
          ) : mode === 'add' ? (
            <p>
              <strong>The same formula, with no picture to lean on.</strong> {L ? `The line is y = ${L.m}x + ${L.c} on a clock with ${p} hours, so it leaves at the top and comes back at the bottom.` : 'This line is upright, so the third meeting is at infinity and the sum is zero.'} {L ? 'It meets the curve in P, Q and one more place. The mirror image of that is the sum. Mirror images sit symmetrically about the dashed line.' : ''}
            </p>
          ) : (
            <p>
              <strong>P comes back to zero after {plural(orbit.length, 'step')}.</strong> That number always divides the size of the whole group, {total}. {orbit.length === total ? 'Here one point reaches all the others.' : `So the green points are one part of ${total / orbit.length} equal parts.`} Going forwards is easy. Working out how many steps led to a given point is hard when p is huge, and secret messages rely on that.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
