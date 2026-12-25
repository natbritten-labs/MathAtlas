'use client';

import React, { useMemo, useState } from 'react';
import { boxOf, useSettled } from '@/components/ComplexAnalysis/shared/kit';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { abs, cx, exp, formatComplex, sub, type Complex } from '@/lib/complex/arithmetic';
import { findSpecialPoints } from '@/lib/complex/find';
import { tryFormula } from '@/lib/complex/formula';
import type { View } from '@/lib/complex/portrait';
import { asFormula, finitelyMany, forcedByX, readTwo } from '@/lib/schanuel/graph';
import { ActionButton, Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Stat, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const HOME: View = { re: 0, im: 0, half: 16 };
const SETS = ['y = x', 'y = x^2', 'x*y = 1', 'y^2 + y = x', 'y = -1', 'y = 0'];
const names = ['e^z = z', 'e^z = z^2', 'z·e^z = 1', 'e^(2z) + e^z = z', 'e^z = −1', 'e^z = 0'];

/** Every solution of an equation between z and e^z in view, found by the argument principle. */
export function EveryRoot() {
  const [text, setText] = useState(SETS[0]);
  const [view, setView] = useState<View>(HOME);
  const [picked, setPicked] = useState<Complex | null>(null);
  const settled = useSettled(view);
  const read = useMemo(() => {
    try {
      const p = readTwo(text);
      const f = tryFormula(asFormula(p));
      return f.value ? { p, f: f.value, error: null } : { p: null, f: null, error: f.error };
    } catch (e) {
      return { p: null, f: null, error: e instanceof Error ? e.message : 'Not understood' };
    }
  }, [text]);
  const LIMIT = 80;
  const zeros = useMemo(() => (read.f ? findSpecialPoints(read.f, boxOf(settled, 1), { cells: 44, limit: LIMIT }) : []), [read, settled]);
  const chosen = picked && zeros.find((q) => abs(sub(q.z, picked)) < 1e-6 * (1 + abs(picked)));
  // By default, the first root above the real axis.
  const at = chosen ?? zeros.find((q) => q.z.im > 0.01) ?? zeros[0] ?? null;
  const forced = at && read.p ? forcedByX(read.p, at.z) : false;
  const zero = at ? abs(at.z) < 1e-9 : false;
  const few = read.p ? finitelyMany(read.p) : null;
  const step = (k: number) => {
    if (!zeros.length) return;
    const order = [...zeros].sort((p, q) => q.z.im - p.z.im);
    const i = at ? order.indexOf(at) : 0;
    setPicked(order[(i + k + order.length) % order.length].z);
  };
  return (
    <DemoFrame>
      <Board>
        <div className="mx-auto max-w-xl">
          <Plane
            view={view} onView={setView} home={HOME} paint={read.f}
            label={`Phase portrait of the equation ${text} with y equal to e to the z, and its solutions ringed`}
            caption={<>Color shows the angle of the value. All colors meet at a solution. Tap a ring.</>}
            onTap={(z) => {
              const near = zeros.reduce<(typeof zeros)[number] | null>((b, q) => (!b || abs(sub(q.z, z)) < abs(sub(b.z, z)) ? q : b), null);
              if (near) setPicked(near.z);
            }}
            overlay={(pen) => {
              for (const q of zeros) pen.ring(q.z, q === at ? INK.path : INK.white, q === at ? 9 : 5.5);
            }}
          />
        </div>
      </Board>
      <DemoControls>
        <Chips label="Equations to try" options={SETS.map((s, i) => ({ value: s, label: names[i] }))} value={text} onPick={(s) => (setText(s), setPicked(null))} />
        <TextField label="Your equation in x and y, where x is z and y is e^z" value={text} maxLength={60} onChange={(t) => (setText(t), setPicked(null))} error={read.error?.replace(/\.$/, '')} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => step(-1)} disabled={!zeros.length}>Solution above</ActionButton>
          <ActionButton onClick={() => step(1)} disabled={!zeros.length}>Solution below</ActionButton>
          <ActionButton onClick={() => setView({ ...view, half: Math.min(60, view.half * 1.6) })} disabled={view.half >= 60}>See more of the plane</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={zeros.length >= LIMIT ? `${LIMIT} or more` : `${zeros.length}`} label={zeros.length === 1 ? 'solution in view' : 'solutions in view'} />
          {at && <Stat value={formatComplex(at.z, 5)} label={<>z, with e<sup>z</sup> ≈ {formatComplex(exp(cx(at.z.re, at.z.im)), 4)}</>} />}
        </div>
        <DemoCallout>
          {read.error ? (
            <>Type an equation that the page can read.</>
          ) : few === 0 ? (
            <><Verdict good={null}>No solution anywhere.</Verdict> e<sup>z</sup> is never 0, and this equation would need it to be.</>
          ) : !at ? (
            <>No solution is in view. Zoom out or move the picture.</>
          ) : zero ? (
            <>z = 0 is a solution. It is the one algebraic number with an algebraic exponential.</>
          ) : forced ? (
            <>This z is a solution whatever e<sup>z</sup> is. It is algebraic, and it says nothing about the exponential.</>
          ) : (
            <><Verdict good>This z is transcendental.</Verdict> If it were algebraic, the equation would make e<sup>z</sup> algebraic too, and Lindemann’s theorem forbids that. {few === null ? 'There are infinitely many solutions like this.' : ''}</>
          )}
        </DemoCallout>
        <DemoNote>The page walks around small cells of the plane and counts how often the color wheel turns. Each full turn is a solution inside. {withMath('e^z = z')} has no real solution, but plenty of complex ones.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
