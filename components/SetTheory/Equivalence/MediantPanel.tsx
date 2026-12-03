'use client';

import React from 'react';
import { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote } from '@/components/shared/DemoControls';
import { formatRat, mediant, ratAdd, ratEqual, signed, type Pair } from '@/lib/set-theory/quotients';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Stepper } from './Stepper';

/**
 * Clock arithmetic, part three: an operation that is not well defined. The mediant “adds tops and
 * bottoms”, (p + r)/(q + s). Write x as p/q and again as x′ = kp/kq, the same fraction: the mediants
 * with y differ, so the mediant is a rule on pairs, not on fractions. Ordinary addition is shown
 * beside it, giving the same answer for both names. A number line marks every value.
 */

const W = 640;
const H = 152;

export function MediantPanel() {
  const [p, setP] = useState(1);
  const [q, setQ] = useState(2);
  const [r, setR] = useState(1);
  const [s, setS] = useState(3);
  const [k, setK] = useState(2);

  const x: Pair = [p, q];
  const x2: Pair = [k * p, k * q];
  const y: Pair = [r, s];
  const m1 = mediant(x, y);
  const m2 = mediant(x2, y);
  const sum1 = ratAdd(x, y);
  const sum2 = ratAdd(x2, y);
  const broken = !ratEqual(m1, m2);
  const same = ratEqual(x, y);

  const raw = (z: Pair) => `${signed(z[0])}/${z[1]}`;
  const val = (z: Pair) => z[0] / z[1];

  // The number line covers every value shown, with a little room either side.
  const values = [val(x), val(y), val(m1), val(m2), val(sum1)];
  const lo = Math.floor(Math.min(0, ...values) - 0.25);
  const hi = Math.ceil(Math.max(1, ...values) + 0.25);
  const px = (v: number) => 30 + ((v - lo) / (hi - lo)) * (W - 60);
  const ticks: number[] = [];
  for (let t = lo; t <= hi; t++) ticks.push(t);

  const marks: { v: number; colour: string; text: string; row: number }[] = [
    { v: val(x), colour: INK.a, text: `x = ${formatRat(x)}`, row: 0 },
    { v: val(y), colour: INK.b, text: `y = ${formatRat(y)}`, row: 1 },
    { v: val(sum1), colour: INK.result, text: `x + y = ${formatRat(sum1)}`, row: 2 },
    { v: val(m1), colour: broken ? INK.bad : INK.good, text: `x ⊕ y = ${formatRat(m1)}`, row: 3 },
    { v: val(m2), colour: broken ? INK.bad : INK.good, text: `x′ ⊕ y = ${formatRat(m2)}`, row: 4 },
  ];

  return (
    <>
      <div className="space-y-3 p-3 md:p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <FractionPicker title="x" colour={INK.a} top={p} bottom={q} onTop={setP} onBottom={setQ} />
          <FractionPicker title="y" colour={INK.b} top={r} bottom={s} onTop={setR} onBottom={setS} />
          <div className="rounded-lg border bg-muted/30 p-2.5">
            <div className="mb-1 text-xs text-muted-foreground">
              Rename x as x′ = {k}·{signed(p)}/{k}·{q} = {raw(x2)}
            </div>
            <span className="inline-flex items-center gap-2 text-sm">
              k = <Stepper label="Scale factor k for the second name of x" value={k} min={2} max={6} onChange={setK} colour={INK.a} />
            </span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border p-3 font-mono text-sm" style={{ borderColor: broken ? INK.bad : INK.good }}>
            <div className="mb-1 font-sans text-xs text-muted-foreground">Mediant: add tops and add bottoms</div>
            <div>
              x ⊕ y = {raw(x)} ⊕ {raw(y)} = {raw(m1)} = {formatRat(m1)}
            </div>
            <div>
              x′ ⊕ y = {raw(x2)} ⊕ {raw(y)} = {raw(m2)} = {formatRat(m2)}
            </div>
            <div className="mt-1 font-bold" style={{ color: broken ? INK.bad : INK.good }}>
              {broken ? `${formatRat(m1)} ≠ ${formatRat(m2)}: not well defined` : 'same answer here'}
            </div>
          </div>
          <div className="rounded-lg border p-3 font-mono text-sm" style={{ borderColor: INK.good }}>
            <div className="mb-1 font-sans text-xs text-muted-foreground">Ordinary addition</div>
            <div>
              x + y = {raw(sum1)} = {formatRat(sum1)}
            </div>
            <div>
              x′ + y = {raw(sum2)} = {formatRat(sum2)}
            </div>
            <div className="mt-1 font-bold" style={{ color: INK.good }}>
              same answer for both names: well defined
            </div>
          </div>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full rounded-lg" style={{ background: INK.background }} role="img" aria-label={`Number line: x = ${formatRat(x)}, y = ${formatRat(y)}, the two mediants ${formatRat(m1)} and ${formatRat(m2)}, and the sum ${formatRat(sum1)}`}>
          <line x1={20} x2={W - 20} y1={84} y2={84} stroke={INK.axis} strokeWidth={1.5} />
          {ticks.map((t) => (
            <g key={t}>
              <line x1={px(t)} x2={px(t)} y1={78} y2={90} stroke={INK.axis} />
              <text x={px(t)} y={104} textAnchor="middle" fontSize={12} fill={INK.muted} fontFamily="ui-monospace, monospace">
                {signed(t)}
              </text>
            </g>
          ))}
          {marks.map((m, i) => {
            const cx = px(m.v);
            const above = m.row < 3;
            const ty = above ? 16 + m.row * 17 : 126 + (m.row - 3) * 17;
            const anchor = cx < 90 ? 'start' : cx > W - 90 ? 'end' : 'middle';
            return (
              <g key={i}>
                <line x1={cx} x2={cx} y1={84} y2={above ? ty + 4 : ty - 12} stroke={m.colour} strokeDasharray="2 3" opacity={0.6} />
                <circle cx={cx} cy={84} r={6} fill={m.colour} stroke={INK.background} strokeWidth={1.5} />
                <text x={cx} y={ty} textAnchor={anchor} fontSize={12} fontWeight={700} fill={m.colour} fontFamily="ui-monospace, monospace">
                  {m.text}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <DemoCallout tone={broken ? 'rose' : 'emerald'}>
          {same
            ? `x and y are the same fraction, and then the mediant is that fraction again whatever names you use: (p + kp)/(q + kq). Make x and y different to see it break.`
            : `${raw(x)} and ${raw(x2)} are two names for one fraction (${signed(p)}·${k * q} = ${signed(k * p)}·${q}), yet the mediant gives ${formatRat(m1)} for one and ${formatRat(m2)} for the other. A rule on fractions has to give one answer for each fraction, so the mediant is only a rule on pairs. Addition passes the same test.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.a}>x</Key>
          <Key colour={INK.b}>y</Key>
          <Key colour={INK.bad}>the two mediants</Key>
          <Key colour={INK.result}>the sum</Key>
        </Legend>
        <DemoNote>Denominators stay positive here, so q + s is never 0. The mediant always lies between x and y, which is why it turns up in Farey sequences, but it is not an operation on fractions.</DemoNote>
      </DemoControls>
    </>
  );
}

function FractionPicker({ title, colour, top, bottom, onTop, onBottom }: { title: string; colour: string; top: number; bottom: number; onTop: (v: number) => void; onBottom: (v: number) => void }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-2.5">
      <div className="mb-1 font-mono text-sm font-bold" style={{ color: colour }}>
        {title} = {formatRat([top, bottom])}
      </div>
      <div className="flex flex-col items-start gap-1">
        <Stepper label={`Top of ${title}`} value={top} min={-9} max={9} onChange={onTop} colour={colour} />
        <div className="ml-9 h-px w-12" style={{ background: colour }} />
        <Stepper label={`Bottom of ${title}`} value={bottom} min={1} max={9} onChange={onBottom} colour={colour} />
      </div>
    </div>
  );
}
