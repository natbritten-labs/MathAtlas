'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { localBasis, meet } from '@/lib/algebraic-geometry/intersect';
import { add, monomialText, poly, scale } from '@/lib/algebraic-geometry/poly';
import { q } from '@/lib/algebraic-geometry/rational';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, INK, Key, Legend, listing, words } from '../shared/kit';
import { inkCurve, mark, Plane } from '../shared/Plane';
import { useCurve } from '../shared/curves';

/** Pairs that meet only at the origin, near it, and a nudge that pulls the meeting apart. */
const PAIRS = {
  parabola: { name: 'Parabola, tangent', f: 'y - x^2', g: 'y', nudge: '-1', why: 'The line touches the parabola, and touching is meeting twice.' },
  flex: { name: 'Inflection tangent', f: 'y - x^3', g: 'y', nudge: '-3/2*x + 1/8', why: 'At a point of inflection the tangent holds on longer: three meetings in one.' },
  cusp: { name: 'Cusp, tangent', f: 'y^2 - x^3', g: 'y', nudge: '-1/2*x - 1/3', why: 'Any line through a cusp meets it at least twice. The tangent meets it three times.' },
  nodes: { name: 'Two crossings', f: 'y^2 - x^2 - x^3', g: '2x^2 - x*y - y^2/2 + y^3', nudge: '-1/2', why: 'Two branches of one curve against two branches of the other: 2 × 2 = 4.' },
  kiss: { name: 'Kissing parabolas', f: 'y - x^2', g: 'y - x^2 - x*y + y^2/2', nudge: '1/5 - 3/4*x', why: 'The curves agree to second order here, so they share more than a tangent line.' },
  cusps: { name: 'Two cusps', f: 'y^2 - x^3', g: 'x^2 - y^3', nudge: '-1/2', why: 'Each cusp counts double against the other, because their tangents differ.' },
} as const;
type Id = keyof typeof PAIRS;

export function PushTogether() {
  const [id, setId] = useState<Id>('flex');
  const [e, setE] = useState(30);
  const P = PAIRS[id];
  const [f, g0, nudge] = useMemo(() => [P.f, P.g, P.nudge].map((s) => poly(s, 'xy')), [P]);
  const g = useMemo(() => add(g0, scale(nudge, q(e * e * Math.sign(e), 10000))), [g0, nudge, e]);
  const [cf, cg] = [useCurve(f), useCurve(g)];
  const basis = useMemo(() => localBasis(f, g0) ?? [], [f, g0]);
  const k = basis.length;
  const r = useMemo(() => meet(f, g), [f, g]);
  // the k meetings that the one at the origin has broken into are the nearest k
  const near = useMemo(() => {
    if (r.shared) return [];
    const all = r.meetings.filter((v) => v.x && v.y).flatMap((v) => Array.from({ length: v.multiplicity }, () => v)).map((v) => ({ v, d: Math.hypot(v.x!.re, v.x!.im, v.y!.re, v.y!.im) })).sort((a, b) => a.d - b.d);
    return all.slice(0, k).map((a) => a.v);
  }, [r, k]);
  const places = [...new Set(near)];
  const real = near.filter((v) => v.kind === 'real').length;
  const size = Math.max(3, ...basis.map(([i, j]) => Math.max(i, j) + 2));
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0, cy: 0, span: 1.15 }}
        label={`Two curves near the origin. ${k} meetings, ${real} of them real now.`}
        deps={[cf, cg, places]}
        draw={(ctx, fr) => {
          inkCurve(ctx, fr, cf.c, INK.curve);
          inkCurve(ctx, fr, cg.c, INK.other);
          for (const v of places) {
            const times = near.filter((w) => w === v).length;
            if (v.kind === 'real') mark(ctx, fr.x(v.x!.re), fr.y(v.y!.re), 'disc', INK.found, 7, times);
            else if (v.x!.im > 1e-12 || (Math.abs(v.x!.im) <= 1e-12 && v.y!.im > 0)) mark(ctx, fr.x(v.x!.re), fr.y(v.y!.re), 'diamond', INK.complex, 6, 2);
          }
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Pair of curves" options={(Object.keys(PAIRS) as Id[]).map((v) => ({ value: v, label: PAIRS[v].name }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Nudge the gold curve" value={e} min={-60} max={60} displayValue={e === 0 ? 'none' : (e / 60).toFixed(2).replace('-', '−')} onValueChange={setE} />
        <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">The {k} building blocks at the origin</p>
            <div role="img" aria-label={`Terms that survive: ${basis.map((b) => plain(b)).join(', ')}`} className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${size}, 2.6rem)` }}>
              {Array.from({ length: size * size }, (_, c) => {
                const [i, j] = [c % size, size - 1 - Math.floor(c / size)];
                const on = basis.some(([a, b]) => a === i && b === j);
                return (
                  <span key={c} className={`flex h-8 items-center justify-center rounded border font-mono text-xs ${on ? 'border-emerald-500 bg-emerald-500/20 font-bold' : 'border-border text-muted-foreground/60'}`}>
                    <MathText>{monomialText([i, j], 'xy') || '1'}</MathText>
                  </span>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={k} label="multiplicity at the origin, from algebra" />
            <DemoStat value={real} label="of them real after the nudge" />
          </div>
        </div>
        <Legend>
          <Key colour={INK.found} dot>real meeting</Key>
          <Key colour={INK.complex} dot>complex pair (diamond), at its real part</Key>
        </Legend>
        <DemoCallout>
          <p>
            {e === 0 ? (
              <><strong>One place, {k} meetings.</strong> {P.why} Now nudge the gold curve and count.</>
            ) : (
              <><strong>{k} again.</strong> The single meeting has come apart into {places.length === near.length ? `${words(k, 'separate meeting')}` : `${words(places.length, 'place')} that count ${k} in all`}: {listing([...(real ? [`${words(real, 'real one')}`] : []), ...(near.length - real ? [`${words(near.length - real, 'complex one')}`] : [])])}. The green tiles predicted the total before anything moved.</>
            )}
          </p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
const plain = ([i, j]: readonly [number, number]) => (i || j ? `${i ? `x to the ${i}` : ''}${i && j ? ' ' : ''}${j ? `y to the ${j}` : ''}` : '1');
