'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { abs, cx, scale, sub } from '@/lib/complex/arithmetic';
import { num, showP, type Rat } from '@/lib/galois/exact';
import { groupName } from '@/lib/galois/finder';
import { cover, follow, type Cover } from '@/lib/galois/monodromy';
import { compose, cycleType, isIdentity } from '@/lib/group-theory/perm';
import { Callout, Examples, INK, Key, Legend, makeView, ORDINAL, Pair, Panel, permText, ROOTS, Row, Rows, Stage, usePoly, type P2 } from '../shared/kit';
import { drawPath, drawRoots } from './pictures';
import { useLoops, type Closed } from './useLoops';

const PRESETS = ['x^5 - x', 'x^5', 'x^5 - 5x^3 + 5x', 'x^4 - 2x^2', 'x^4 - x'];
const NAMES = 'abcd';
const coefs = (p: readonly Rat[]) => p.map((c) => cx(num(c)));
const fits = (p: Rat[]) => (p.length < 3 ? 'Use a power of x above the first.' : p.some((c) => Math.abs(num(c)) > 60) ? 'Keep the coefficients between −60 and 60.' : cover(coefs(p)) ? null : 'Two of the crosses lie too close together here. Change a coefficient a little.');
export function EquationGroup() {
  const check = useCallback(fits, []);
  const poly = usePoly('x^5 - x', 5, check);
  const c = useMemo(() => cover(coefs(poly.p)) as Cover, [poly.p]);
  const P = useMemo(() => coefs(poly.p), [poly.p]);
  const [last, setLast] = useState<{ on: Cover; closed: Closed } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const mid = useMemo(() => { const l = [c.base, ...c.critical]; const re = l.map((z) => z.re); const im = l.map((z) => z.im); return cx((Math.min(...re) + Math.max(...re)) / 2, (Math.min(...im) + Math.max(...im)) / 2); }, [c]);
  const reach = 0.35 * Math.max(...c.critical.map((z) => abs(sub(z, c.base)))) + Math.max(...[c.base, ...c.critical].map((z) => Math.max(Math.abs(z.re - mid.re), Math.abs(z.im - mid.im))));
  const L = useLoops({ at: (t) => P.map((v, i) => (i ? v : sub(v, t))), base: c.base, start: c.start, box, scale: reach, onClose: (closed) => setLast({ on: c, closed }) });
  const { live } = L;
  const centre = scale(c.start.reduce((s, z) => cx(s.re + z.re, s.im + z.im), cx(0)), 1 / c.start.length);
  const wide = 1.35 * Math.max(...c.start.map((z) => abs(sub(z, centre))), 0.2);
  const done = last?.on === c ? last.closed : null;
  const n = c.start.length;
  const order = c.group.length;
  const name = n <= 5 ? groupName(c.group) : '';
  const all = c.loops.flatMap((l, i) => (i ? l.slice(1) : l));
  // Until the reader starts, the picture shows what all the loops together do.
  const ghost = useMemo(() => { const s = follow(c.loops.flatMap((l, i) => (i ? l.slice(1) : l)).map((t) => P.map((v, i) => (i ? v : sub(v, t)))), c.start); return s ? { roots: s[s.length - 1], trails: c.start.map((_, i) => s.map((r) => [r[i].re, r[i].im] as P2)) } : null; }, [c, P]);
  const idle = live.path.length < 2 && ghost;
  const total = c.perms.reduce<readonly number[]>((a, b) => compose(a, b), c.start.map((_, i) => i));
  const solvable = order !== 60 && order !== 120;
  const step = reach > 30 ? 20 : reach > 8 ? 5 : reach > 2 ? 1 : 0.5;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Where t is">
            <Stage height={(w) => Math.min(360, w)} label={`The plane of t with ${c.critical.length} crosses`} draw={(ctx, w, h) => drawPath(ctx, makeView(w, h, reach, mid.re, mid.im), { path: live.path.length > 1 ? live.path : all, home: c.base, meetings: c.critical, step })} />
          </Panel>
          <Panel title="The solutions x">
            <Stage height={(w) => Math.min(360, w)} label={`${n} solutions of ${showP(poly.p)} = t`} draw={(ctx, w, h) => drawRoots(ctx, makeView(w, h, wide, centre.re, centre.im), { ...(idle || { roots: live.roots, trails: live.trails }), start: c.start, step: wide > 6 ? 5 : 1 })} />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={INK.exact}>the way of t</Key>
        <Key colour={INK.bad}>crosses: two solutions would meet</Key>
        <Key colour={ROOTS[0]}>rings: where each solution began</Key>
      </Legend>
      <DemoControls>
        {poly.field('P(x), in the equation P(x) = t')}
        <Examples items={PRESETS} onPick={poly.set} />
        <div className="flex flex-wrap gap-2">
          {c.loops.map((l, i) => <ActionButton key={i} onClick={() => L.play(l, `loop ${NAMES[i]}`)}>Loop {NAMES[i]}</ActionButton>)}
          <ActionButton primary onClick={() => L.play(all, 'all loops, one after another', 1.5)}>All, one after another</ActionButton>
        </div>
        <Callout>
          {L.running ? `Running ${live.tag}.` : done ? <>After {done.tag}: <strong>{permText(done.perm)}</strong>. </> : null}
          {L.running ? '' : <>The loops generate <strong>{name === `a group of order ${order}` ? name : `${name}, a group of ${order} ${order === 1 ? 'member' : 'members'}`}</strong>. {solvable ? 'It can be taken apart into commuting steps, so x can be written with t, +, −, ×, ÷ and roots.' : 'It cannot be taken apart into commuting steps, so no formula in t with +, −, ×, ÷ and roots gives x.'}</>}
        </Callout>
        <Rows>
          {c.perms.map((p, i) => <Row key={i} name={`Loop ${NAMES[i]}`}>{permText(p)}{cycleType(p)[0] > 2 ? ', where more than two solutions meet' : ''}</Row>)}
          <Row name="All together">{isIdentity(total) ? 'nothing moves' : `${permText(total)}, one ring of all ${n}: far out, x is almost a ${ORDINAL[n]} root of t`}</Row>
        </Rows>
        <DemoNote>The crosses are the values that P takes where its graph is level, for complex x too. The arrows of the group are computed by following the {n} solutions along each loop.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
