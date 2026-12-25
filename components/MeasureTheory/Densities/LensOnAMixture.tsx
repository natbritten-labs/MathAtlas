'use client';

import React, { useMemo, useState } from 'react';
import { cantorFunction, meetsCantor } from '@/lib/measure-theory/cantor';
import { density, mixtureMass, type Mixture } from '@/lib/measure-theory/spread';
import { Board, axes, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, Key, LabeledSlider, Legend, clamp, disc, fmt, line } from '../shared/kit';

const DEEP = 12;
const ATOM = 0.6;
const radius = (k: number) => 0.25 * 3 ** -k;
const SPOTS = [{ name: 'the atom', x: ATOM }, { name: '1/4, in the dust', x: 0.25 }, { name: '1/2, in a gap', x: 0.5 }];

export function LensOnAMixture() {
  const [share, setShare] = useState({ smooth: 40, cantor: 40, atom: 20 });
  const [x, setX] = useState(0.25);
  const [k, setK] = useState(1);
  const sum = share.smooth + share.cantor + share.atom;
  const m: Mixture = useMemo(() => {
    const t = sum || 1;
    return { smooth: share.smooth / t, cantor: share.cantor / t, atom: share.atom / t, at: ATOM };
  }, [share, sum]);
  const F = useMemo(() => {
    const before = (v: number, open: boolean) => m.smooth * mixtureMass({ ...m, smooth: 1, cantor: 0, atom: 0 }, 0, v).total + m.cantor * cantorFunction(v) + (v > ATOM || (v === ATOM && !open) ? m.atom : 0);
    const pts = (a: number, b: number, open: boolean) => Array.from({ length: 301 }, (_, i): [number, number] => { const v = a + ((b - a) * i) / 300; return [v, before(v, open)]; });
    return [pts(0, ATOM, true), pts(ATOM, 1, false)];
  }, [m]);
  const ratios = useMemo(() => Array.from({ length: DEEP + 1 }, (_, i) => mixtureMass(m, x - radius(i), x + radius(i)).total / (2 * radius(i))), [m, x]);
  const part = mixtureMass(m, x - radius(k), x + radius(k));
  const slope = m.smooth * density(x);
  const onAtom = Math.abs(x - ATOM) < 1e-9 && m.atom > 0;
  const onDust = m.cantor > 0 && meetsCantor(x - 1e-9, x + 1e-9);
  const lens = (pen: Pen) => {
    axes(pen, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], { yName: 'mass to the left of x' });
    pen.ctx.fillStyle = 'rgba(251,191,36,0.18)';
    pen.ctx.fillRect(pen.x(Math.max(0, x - radius(k))), pen.top, Math.max(1.5, pen.x(Math.min(1, x + radius(k))) - pen.x(Math.max(0, x - radius(k)))), pen.bottom - pen.top);
    F.forEach((p) => curve(pen, p, INK.mass, { width: 2.5 }));
    if (m.atom > 0) line(pen.ctx, pen.x(ATOM), pen.y(F[0][300][1]), pen.x(ATOM), pen.y(F[1][0][1]), INK.mass, 1.5, [3, 3]);
  };
  const log = (v: number) => clamp(Math.log10(Math.max(v, 1e-9)), -1.5, 5);
  const chart = (pen: Pen) => {
    axes(pen, [0, 4, 8, 12], [-1, 0, 1, 2, 3, 4, 5], { yName: 'mass per unit of length in the lens', xName: 'smaller lens', fx: (v) => ['wide', '÷ 3⁴', '÷ 3⁸', '÷ 3¹²'][v / 4], fy: (v) => (v < 0 ? '0.1' : (10 ** v).toLocaleString('en-US')) });
    if (slope > 0.032) curve(pen, [[0, log(slope)], [DEEP, log(slope)]], INK.exact, { dash: [5, 4], width: 1.5 });
    curve(pen, ratios.map((v, i) => [i, log(v)] as [number, number]), INK.inner, { width: 2.5 });
    ratios.forEach((v, i) => disc(pen.ctx, pen.x(i), pen.y(log(v)), i === k ? 6 : 3, INK.inner));
  };
  return (
    <DemoFrame>
      <Board view={[0, 1, 0, 1.03]} height={260} margin={{ left: 34, right: 18, top: 28, bottom: 24 }} draw={lens} label="Mass to the left of each point, with a lens" handles={[{ id: 'lens', label: 'middle of the lens', x, y: 0.08, axis: 'x', colour: INK.inner, step: 0.005, says: fmt(x, 4), onMove: (v) => setX(clamp(v, 0, 1)) }]} />
      <Board view={[0, DEEP, -1.5, 5]} height={240} margin={{ left: 56, right: 18, top: 28, bottom: 40 }} draw={chart} label="Mass per unit of length for smaller and smaller lenses" />
      <DemoControls>
        <Legend>
          <Key colour={INK.inner}>mass in the lens divided by its length</Key>
          <Key colour={INK.exact}>density of the smooth part here</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Put the lens on</span>
          {SPOTS.map((s) => <ActionButton key={s.name} onClick={() => setX(s.x)}>{s.name}</ActionButton>)}
        </div>
        <LabeledSlider label="Shrink the lens by three, this many times" value={k} min={0} max={DEEP} onValueChange={setK} />
        <div className="grid gap-3 sm:grid-cols-3">
          {(['smooth', 'cantor', 'atom'] as const).map((key) => (
            <LabeledSlider key={key} label={{ smooth: 'Smooth mass', cantor: 'Dust', atom: 'One point' }[key]} displayValue={sum ? `${Math.round((100 * share[key]) / sum)}%` : '0%'} value={share[key]} min={0} max={100} onValueChange={(v) => setShare((o) => ({ ...o, [key]: v }))} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={part.total < 1e-4 && part.total > 0 ? part.total.toExponential(1).replace(/e-(\d+)/, ' × 10^{−$1}') : fmt(part.total, 4)} label="mass in the lens" />
          <DemoStat value={ratios[k] > 1e4 ? Math.round(ratios[k]).toLocaleString('en-US') : fmt(ratios[k], 3)} label="mass per unit of length" />
        </div>
        <DemoCallout>
          {sum === 0
            ? 'There is no mass at all. Raise one of the three sliders.'
            : onAtom
              ? 'The lens always holds the whole atom, so each step makes the ratio about three times as large. A single point with mass has no density.'
              : onDust
                ? 'The lens is on a point of the Cantor set. Its ratio grows by about 3/2 at each step, more slowly than on the atom, but also without end. The dust has no density either.'
                : `The ratio settles at ${fmt(slope, 3)}, the density of the smooth mass alone. Off the atom and the dust the lens sees neither of them once it is small enough, and that is the case at almost every point.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
