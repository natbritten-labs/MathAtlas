'use client';

import React, { useState } from 'react';
import { conjugate, dot, pNorm } from '@/lib/measure-theory/norms';
import { Board, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, Key, LabeledSlider, Legend, OptionGroup, SqueezeBar, clamp, fmt, label } from '../shared/kit';
import { fromInverse, showP } from './exponent';

const N = 8;
const mean = (v: readonly number[], p: number) => pNorm(v, p, 1 / N);
const START_F = [0.2, 0.9, 0.5, 0.7, 0.3, 0.8, 0.4, 0.6];
const START_G = [0.9, 0.3, 0.6, 0.2, 0.8, 0.1, 0.5, 0.7];

export function InequalitiesDemo() {
  const [which, setWhich] = useState<'holder' | 'minkowski'>('holder');
  const [inv, setInv] = useState(0.5);
  const [f, setF] = useState(START_F);
  const [g, setG] = useState(START_G);
  const p = fromInverse(inv);
  const q = conjugate(p);
  const holder = which === 'holder';
  const less = holder ? dot(f, g) / N : mean(f.map((v, i) => v + g[i]), p);
  const more = holder ? mean(f, p) * mean(g, q) : mean(f, p) + mean(g, p);
  const share = more > 1e-12 ? less / more : 1;
  /** Young's bound for f g in each cell. The mean of these eight bounds is the bound for the whole. */
  const [sf, sg] = [mean(f, p), mean(g, q)];
  const young = f.map((v, i) => {
    const w = g[i];
    if (!holder || p < 1 || !sf || !sg) return 0;
    return p === 1 ? v * sg : p === Infinity ? sf * w : sf * sg * ((v / sf) ** p / p + (w / sg) ** q / q);
  });
  const tall = holder ? Math.max(1, ...young) : 2;
  /** The partner of f for which the inequality is an equality, scaled to reach height 1 at most. */
  const match = () => {
    if (!holder) return setG(f.map((v) => v / 2));
    const top = Math.max(...f);
    if (top <= 0) return;
    if (p === Infinity) return setG(f.map((v) => (v === top ? 1 : 0)));
    setG(f.map((v) => (v / top) ** (p - 1)));
  };
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    [f, g].forEach((v, row) => {
      const base = row ? 1.25 : 2.5;
      v.forEach((h, i) => {
        box(pen, i + 0.06, base, i + 0.94, base + 1, 'rgba(148,163,184,0.07)');
        box(pen, i + 0.06, base, i + 0.94, base + Math.max(0.008, h), row ? INK.other : INK.set);
      });
      label(ctx, row ? 'g' : 'f', x(0) - 14, y(base + 0.5), row ? INK.other : INK.set, 'center', 'italic 600 17px ui-serif, Georgia, serif');
    });
    f.forEach((v, i) => {
      box(pen, i + 0.06, 0, i + 0.94, 1, 'rgba(148,163,184,0.07)');
      if (holder) {
        if (p >= 1) box(pen, i + 0.06, 0, i + 0.94, young[i] / tall, INK.outerSoft, INK.outer, 1.5);
        box(pen, i + 0.2, 0, i + 0.8, Math.max(0.008, (v * g[i]) / tall), INK.inner);
      } else {
        box(pen, i + 0.06, 0, i + 0.94, v / tall, INK.set);
        box(pen, i + 0.06, v / tall, i + 0.94, (v + g[i]) / tall, INK.other);
      }
    });
    label(ctx, holder ? 'fg' : 'f+g', x(0) - 16, y(0.5), holder ? INK.inner : INK.text, 'center', 'italic 600 15px ui-serif, Georgia, serif');
  };
  const paint = (x: number, y: number) => {
    const i = Math.floor(x);
    if (i < 0 || i >= N || y < 1.12) return;
    const row = y >= 2.37 ? 0 : 1;
    const h = clamp(y - (row ? 1.25 : 2.5), 0, 1);
    (row ? setG : setF)((old) => old.map((v, k) => (k === i ? h : v)));
  };
  return (
    <DemoFrame>
      <Board view={[0, N, 0, 3.55]} height={400} margin={{ left: 34, right: 12, top: 6, bottom: 10 }} draw={draw} onPaint={paint} cursorStep={1 / 16} label="Two functions on eight cells. Paint to change their heights. The third row shows their product or their sum." />
      <DemoControls>
        {holder && p >= 1 && (
          <Legend>
            <Key colour={INK.inner}>f times g in each cell</Key>
            <Key colour={INK.outer}>the most it can be there, by the rule in the proof</Key>
          </Legend>
        )}
        <OptionGroup aria-label="Inequality" value={which} onValueChange={setWhich} options={[{ value: 'holder', label: 'Hölder: products' }, { value: 'minkowski', label: 'Minkowski: sums' }]} />
        <LabeledSlider label="p, from ∞ down to 1/2" displayValue={`p = ${showP(p)}`} value={inv} min={0} max={2} step={0.01} onValueChange={setInv} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={match} disabled={holder && p < 1}>Make them equal</ActionButton>
          <ActionButton onClick={() => { setF([1, 0, 1, 0, 1, 0, 1, 0]); setG([0, 1, 0, 1, 0, 1, 0, 1]); }}>Never both at once</ActionButton>
          <ActionButton onClick={() => (setF(START_F), setG(START_G))}>Reset</ActionButton>
        </div>
        {p >= 1 && <SqueezeBar lower={less} upper={more} max={holder ? 1 : 2} label="the two sides" names={holder ? ['the mean of f g', 'its bound'] : ['the size of the sum', 'the sum of the sizes']} />}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(less, 4)} label={holder ? 'mean of f times g' : 'p-norm of f + g'} />
          <DemoStat value={fmt(more, 4)} label={holder ? 'p-norm of f times q-norm of g' : 'p-norm of f plus p-norm of g'} />
          <DemoStat value={fmt(share, 3)} label="first divided by second" />
        </div>
        <DemoCallout>
          {p < 1
            ? holder
              ? `For p below 1 the partner is taken as ∞, and ${less <= more + 1e-12 ? 'the inequality holds for these two.' : 'the inequality fails: the mean of the product is larger.'} Take f = 1 in one cell and 0 elsewhere to see it at its worst.`
              : less > more + 1e-9
                ? 'The inequality fails. For p below 1 two functions that never overlap have a sum larger than both sizes together.'
                : 'It happens to hold for these two, but for p below 1 it is not a law. Try “Never both at once”.'
            : more - less < 1e-6 * Math.max(1, more)
              ? holder
                ? p > 1 && Number.isFinite(p)
                  ? 'Equality. It happens when f to the power p and g to the power q are proportional.'
                  : 'Equality. At the ends of the range it happens when one function lives only where the other is largest.'
                : 'Equality. The two functions pull the same way.'
              : holder
                ? `The mean of the product reaches ${fmt(100 * share, 0)}% of its bound, with p = ${showP(p)} and q = ${showP(q)}. No amber bar rises above its blue frame, and the frames average to the bound. Paint the bars and try to pass 100%.`
                : `The sum has ${fmt(100 * share, 0)}% of the two sizes together. Going straight is never longer than going round. Paint the bars and try to pass 100%.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
