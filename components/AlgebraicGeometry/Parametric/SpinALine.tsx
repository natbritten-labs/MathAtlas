'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { evaluate, secondPoint, sweep } from '@/lib/algebraic-geometry/parametric';
import { poly } from '@/lib/algebraic-geometry/poly';
import { q, qnum, qsub, qmul, qtext, qzero, type Q } from '@/lib/algebraic-geometry/rational';
import { DemoCallout, INK, Key, Legend, useSimLoop, useStill } from '../shared/kit';
import { inkCurve, mark, Plane, throughLine } from '../shared/Plane';
import { useCurve } from '../shared/curves';

const CURVES = {
  circle: { name: 'Circle', f: 'x^2 + y^2 - 1', at: [q(-1), q(0)], win: { cx: 0, cy: 0, span: 1.5 }, rule: 'x = (1 − t²)/(1 + t²),  y = 2t/(1 + t²)' },
  loop: { name: 'Looped cubic', f: 'y^2 - x^3 - x^2', at: [q(0), q(0)], win: { cx: 0.2, cy: 0, span: 1.7 }, rule: 'x = t² − 1,  y = t³ − t' },
  folium: { name: 'Folium of Descartes', f: 'x^3 + y^3 - 3x*y', at: [q(0), q(0)], win: { cx: 0.2, cy: 0.2, span: 2.2 }, rule: 'x = 3t/(1 + t³),  y = 3t²/(1 + t³)' },
  trefoil: { name: 'Three petals', f: '(x^2 + y^2)^2 - x^3 + 3x*y^2', at: [q(0), q(0)], win: { cx: 0.1, cy: 0, span: 1.2 }, rule: 'x = (1 − 3t²)/(1 + t²)²,  y = tx' },
  smooth: { name: 'Smooth cubic', f: 'y^2 - x^3 + 2x - 1', at: [q(0), q(1)], win: { cx: 0.2, cy: 0, span: 2.6 }, rule: null },
} as const;
type Id = keyof typeof CURVES;
const DENOMINATORS = 12;

/** Is a non-negative fraction the square of a fraction? */
function isSquare(v: Q): boolean {
  if (v.n < 0) return false;
  const root = (n: bigint) => {
    let r = BigInt(Math.floor(Math.sqrt(Number(n))));
    while (r * r > n) r -= BigInt(1);
    while ((r + BigInt(1)) * (r + BigInt(1)) <= n) r += BigInt(1);
    return r * r === n;
  };
  return root(v.n) && root(v.d);
}

export function SpinALine() {
  const still = useStill();
  const [id, setId] = useState<Id>('circle');
  const [k, setK] = useState(6); // slope k/12
  const [trail, setTrail] = useState<number[]>([]);
  const [run, setRun] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const C = CURVES[id];
  const f = useMemo(() => poly(C.f, 'xy'), [C]);
  const { c } = useCurve(f);
  const [a, b] = C.at;
  const parts = useMemo(() => sweep(f, a, b), [f, a, b]);
  const t = useMemo(() => q(k, DENOMINATORS), [k]);
  const go = (v: number) => {
    setK(v);
    setTrail((s) => (s.includes(v) ? s : [...s, v]));
  };
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.12) return;
    clock.current = 0;
    if (k >= 60) setRun(false);
    else go(k + 1);
  }, run, box);
  const hit = id === 'smooth' ? null : secondPoint(parts, a, b, t);
  // on the smooth cubic the line leaves a quadratic: s² − ps + r with the root of its discriminant to take
  const quad = useMemo(() => {
    if (id !== 'smooth') return null;
    const [A, B, D] = [parts[1], parts[2], parts[3]].map((p) => evaluate(p, [t]));
    const disc = qsub(qmul(B, B), qmul(q(4), qmul(D, A)));
    const [nb, nd, nn] = [B, D, disc].map(qnum);
    const s = nn >= 0 ? [(-nb - Math.sqrt(nn)) / (2 * nd), (-nb + Math.sqrt(nn)) / (2 * nd)] : [];
    return { disc, points: s.map((v) => [qnum(a) + v, qnum(b) + qnum(t) * v] as [number, number]), square: isSquare(disc) };
  }, [id, parts, t, a, b]);
  const dots = useMemo(
    () => (id === 'smooth' ? [] : trail.map((v) => secondPoint(parts, a, b, q(v, DENOMINATORS))).filter((p) => !!p)),
    [id, trail, parts, a, b],
  );
  const triple = id === 'circle' && hit && !qzero(hit.y) ? [hit.x.n, hit.y.n, hit.x.d].map((v) => (v < 0 ? -v : v)) : null;
  return (
    <DemoFrame>
      <div ref={box}>
        <Plane
          window={C.win}
          label={`${C.name}, with a line of slope ${qtext(t)} through a fixed point`}
          deps={[c, k, id, dots]}
          draw={(ctx, fr) => {
            const p: [number, number] = [qnum(a), qnum(b)];
            inkCurve(ctx, fr, c, INK.curve);
            throughLine(ctx, fr, p, [p[0] + 1, p[1] + qnum(t)], INK.other, 1.8);
            for (const d of dots) mark(ctx, fr.x(qnum(d.x)), fr.y(qnum(d.y)), 'disc', 'rgba(52, 211, 153, 0.75)', 3);
            mark(ctx, fr.x(p[0]), fr.y(p[1]), 'square', '#ffffff', 6);
            if (hit) mark(ctx, fr.x(qnum(hit.x)), fr.y(qnum(hit.y)), 'disc', INK.found, 8);
            for (const s of quad?.points ?? []) mark(ctx, fr.x(s[0]), fr.y(s[1]), quad!.square ? 'disc' : 'ring', quad!.square ? INK.found : INK.singular, 7);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Curve"
          options={(Object.keys(CURVES) as Id[]).map((v) => ({ value: v, label: CURVES[v].name }))}
          value={id}
          onValueChange={(v) => {
            setId(v);
            setTrail([]);
            setRun(false);
          }}
        />
        <LabeledSlider label="Slope t of the line" value={k} min={-60} max={60} displayValue={`t = ${qtext(t)}`} onValueChange={go} />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (still) {
                setTrail(Array.from({ length: 121 }, (_, i) => i - 60));
                return;
              }
              if (!run) setK(-60);
              setRun((r) => !r);
            }}
          >
            {run ? 'Pause' : still ? 'Show every slope' : 'Swing the line round'}
          </ActionButton>
          <ActionButton onClick={() => setTrail([])}>Clear the dots</ActionButton>
        </div>
        {hit ? (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={qtext(hit.x)} label="x, exactly" />
            <DemoStat value={qtext(hit.y)} label="y, exactly" />
          </div>
        ) : quad ? (
          <DemoStat value={`√(${qtext(quad.disc)})`} label={quad.square ? 'the root needed here: this one is a fraction' : quad.disc.n < 0 ? 'the root needed here: not a real number' : 'the root needed here: not a fraction'} />
        ) : null}
        <Legend>
          <Key colour="#ffffff" dot>fixed point (square)</Key>
          <Key colour={INK.found} dot>new point, with fractions for coordinates</Key>
          {id === 'smooth' && <Key colour={INK.singular} dot>coordinates that need a square root (ring)</Key>}
        </Legend>
        <DemoCallout>
          {id === 'smooth' ? (
            <p>
              <strong>The trick fails.</strong> The line meets this cubic in two more points, not one. To name them you must take a square root of something that changes with t, and no formula with only +, −, × and ÷ can do that for every slope. The cubic has no double point to spin the line through.
            </p>
          ) : hit ? (
            <>
              <p>
                <strong>One more meeting, and it is a fraction.</strong> {id === 'circle' ? 'The line meets the circle twice, and one of the meetings is known.' : id === 'trefoil' ? 'The line meets this quartic four times, and three of the meetings are used up at the triple point.' : 'The line meets the cubic three times, and two of the meetings are used up at the double point.'} So
                every fraction t gives a point of the curve whose coordinates are fractions.
              </p>
              {triple && <p className="mt-2">This one is the right triangle {triple[0].toString()}² + {triple[1].toString()}² = {triple[2].toString()}².</p>}
              <p className="mt-2 font-mono text-xs">{C.rule}</p>
            </>
          ) : (
            <p>At this slope the line runs off along the curve’s own direction at infinity, and the missing meeting is there.</p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
