'use client';

import React, { useMemo, useRef, useState } from 'react';
import { describe } from '@/lib/group-theory/catalogue';
import { asGroup, conj, keyOf, normaliser, type Subgroup } from '@/lib/group-theory/finite';
import { UPRIGHT, apply, axisAngle, combine, dot, scale, solid, turn, turnGroup, type Mat3, type SolidName, type Vec } from '@/lib/group-theory/solids';
import { allowedCounts, factorise, primePart, sylowSubgroups } from '@/lib/group-theory/sylow';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, alpha, ease, shade, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { drawBall, drawGround, drawSolid, project } from '../shared/perspective';

const SOLIDS: { value: SolidName; label: string }[] = [{ value: 'icosahedron', label: 'Icosahedron' }, { value: 'cube', label: 'Cube' }, { value: 'tetrahedron', label: 'Tetrahedron' }, { value: 'prism', label: 'Prism' }];

/** The turn that carries the axes of H to those of K: undo it, do H, do it again, and the result is K. */
export function carrier(name: SolidName, H: Subgroup, K: Subgroup): number {
  const G = turnGroup(name).group;
  const goal = keyOf(K);
  for (let g = 0; g < G.n; g++) if (keyOf(H.map((h) => conj(G, h, G.inv[g])).sort((a, b) => a - b)) === goal) return g;
  return -1;
}

/** Sylow subgroups that you can see: each is a set of axes, and a turn of the solid carries any one to any other. */
export function ConjugacyAnimator() {
  const [name, setName] = useState<SolidName>('icosahedron');
  const [prime, setPrime] = useState(2);
  const { turns, group: G } = turnGroup(name);
  const s = solid(name);
  const primes = factorise(G.n).map(([p]) => p);
  const p = primes.includes(prime) ? prime : primes[0];
  const q = primePart(G.n, p);
  const all = useMemo(() => sylowSubgroups(G, p), [G, p]);
  const axes = useMemo(() => all.map((H) => {
    const out: Vec[] = [];
    for (const h of H) if (h) {
      const { axis } = axisAngle(turns[h]);
      if (!out.some((a) => Math.abs(Math.abs(dot(a, axis)) - 1) < 1e-6)) out.push(axis);
    }
    return out;
  }), [all, turns]);
  const [at, setAt] = useState(0);
  const k = Math.min(at, all.length - 1);
  const [move, setMove] = useState<{ from: number; g: number } | null>(null);
  const clock = useRef(1);
  const still = useStill();
  const tips = useRef<{ i: number; x: number; y: number; z: number }[]>([]);
  const colour = (i: number) => shade(i, Math.max(all.length, 2));
  const reset = () => {
    setAt(0);
    setMove(null);
    clock.current = 1;
  };
  const go = (to: number) => {
    if (to === k) return;
    setMove({ from: k, g: carrier(name, all[k], all[to]) });
    setAt(to);
    clock.current = still ? 1 : 0;
  };
  const N = normaliser(G, all[k]).length;

  return (
    <DemoFrame>
      <Space
        height={450}
        scale={0.285}
        spin={0.12}
        label={`The ${name}, with the axes of its ${all.length} Sylow ${p}-subgroups in different colours. Number ${k + 1} is chosen. Tap the tip of an axis to carry it there.`}
        frame={(dt) => {
          if (clock.current >= 1) return false;
          clock.current = Math.min(1, clock.current + dt / 1.5);
          return true;
        }}
        draw={(ctx, view) => {
          drawGround(ctx, view, colour(k), 0.12);
          const t = ease(clock.current);
          let pose: Mat3 = UPRIGHT;
          if (move && clock.current < 1) {
            const { axis, angle } = axisAngle(turns[move.g]);
            pose = turn(axis, angle * t);
          }
          tips.current = [];
          axes.forEach((set, i) => {
            const on = i === k && clock.current >= 1;
            for (const a of set) {
              const ends = [1.36, -1.36].map((r) => project(view, scale(a, r)));
              ctx.strokeStyle = alpha(colour(i), on ? 1 : 0.4);
              ctx.lineWidth = on ? 3 : 1.4;
              ctx.beginPath();
              ctx.moveTo(ends[0].x, ends[0].y);
              ctx.lineTo(ends[1].x, ends[1].y);
              ctx.stroke();
              for (const e of ends) {
                drawBall(ctx, e.x, e.y, (on ? 8 : 5.5) * e.s, colour(i), e.z > 0 ? 1 : 0.5);
                tips.current.push({ i, ...e });
              }
            }
          });
          drawSolid(ctx, { ...view, turn: combine(pose, view.turn) }, s, () => ({ colour: '#64748b', opacity: 0.5 }), { size: 0.96 });
          // The axes on their way, on top.
          if (move && clock.current < 1) for (const a of axes[move.from]) {
            const v = apply(pose, a);
            const ends = [1.36, -1.36].map((r) => project(view, scale(v, r)));
            ctx.strokeStyle = INK.home;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(ends[0].x, ends[0].y);
            ctx.lineTo(ends[1].x, ends[1].y);
            ctx.stroke();
            for (const e of ends) drawBall(ctx, e.x, e.y, 8 * e.s, INK.home);
          }
        }}
        onTap={(x, y) => {
          let best = -1;
          let reach = 24;
          for (const t of tips.current) {
            const d = Math.hypot(t.x - x, t.y - y) - 3 * t.z;
            if (d < reach) [best, reach] = [t.i, d];
          }
          if (best >= 0) go(best);
        }}
        onKey={(key) => {
          if (key.toLowerCase() !== 'n') return false;
          go((k + 1) % all.length);
          return true;
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Solid" options={SOLIDS} value={name} onValueChange={(v) => {
            setName(v);
            reset();
          }} />
          <OptionGroup aria-label="Prime" options={primes.map((v) => ({ value: v, label: `p = ${v}` }))} value={p} onValueChange={(v) => {
            setPrime(v);
            reset();
          }} />
          <ActionButton primary disabled={all.length < 2} onClick={() => go((k + 1) % all.length)}>Carry it to the next</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={all.length} label={`Sylow ${p}-subgroups, each of order ${q}`} />
          <DemoStat value={allowedCounts(G.n, p).join(', ')} label="numbers the theorem allows" />
          <DemoStat value={`${G.n} ÷ ${N}`} label="order over the size of the normaliser" />
        </div>
        <DemoCallout>
          <span className="block">
            {G.n} = {factorise(G.n).map(([r, e], i) => <React.Fragment key={r}>{i > 0 && ' × '}{r}{e > 1 && <sup>{e}</sup>}</React.Fragment>)}. Each Sylow {p}-subgroup is <MathText>{describe(asGroup(G, all[k]).group)}</MathText>, {axes[k].length === 1 ? 'the turns about one axis' : axes[k].length === 3 && q === 4 ? 'the half-turns about three axes at right angles' : `turns about ${axes[k].length} axes`}.
          </span>
          {all.length === 1 ? 'There is only one, so nothing can move it. It is normal.' : `Turning the ${name} carries any of the ${all.length} to any other, so they are all conjugate. Divide ${all.length} by ${p} and the remainder is 1, as it must be.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
