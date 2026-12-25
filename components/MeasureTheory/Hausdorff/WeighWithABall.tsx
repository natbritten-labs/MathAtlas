'use client';

import React, { useMemo, useState } from 'react';
import { cantorMass, twoCopyDimension } from '@/lib/measure-theory/dimension';
import { Board, axes, box, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, clamp, disc, fmt, label } from '../shared/kit';

const DEEP = 40;
const radius = (k: number) => 0.5 * 10 ** (-k / 8);

/** The point of the dust named by the binary digits of a number between 0 and 1. */
function pointOf(p: number, q: number, code: number): number {
  let [x, size, c] = [0, 1, clamp(code, 0, 0.999999)];
  for (let i = 0; i < 34; i++) {
    c *= 2;
    if (c >= 1) {
      x += size * (1 - q);
      size *= q;
      c -= 1;
    } else size *= p;
  }
  return x;
}
export function WeighWithABall() {
  const [p, setP] = useState(0.25);
  const [q, setQ] = useState(0.4);
  const [code, setCode] = useState(0.7);
  const [k, setK] = useState(6);
  const s = twoCopyDimension(p, q);
  const x0 = useMemo(() => pointOf(p, q, code), [p, q, code]);
  const r = radius(k);
  const mass = cantorMass(p, q, x0 - r, x0 + r);
  const ratios = useMemo(() => Array.from({ length: DEEP + 1 }, (_, i) => cantorMass(p, q, x0 - radius(i), x0 + radius(i)) / (2 * radius(i)) ** s), [p, q, x0, s]);
  const rows = useMemo(() => {
    const out: [number, number][][] = [[[0, 1]]];
    for (let i = 0; i < 7; i++) out.push(out[i].flatMap(([a, b]): [number, number][] => [[a, a + p * (b - a)], [b - q * (b - a), b]]));
    return out;
  }, [p, q]);
  const picture = (pen: Pen) => {
    rows.forEach((row, i) => row.forEach(([a, b]) => box(pen, a, -i, b, -i - 0.62, INK.set)));
    pen.ctx.fillStyle = 'rgba(251,191,36,0.2)';
    pen.ctx.fillRect(pen.x(x0 - r), pen.top, Math.max(2, pen.x(x0 + r) - pen.x(x0 - r)), pen.bottom - pen.top);
    disc(pen.ctx, pen.x(x0), pen.bottom - 5, 5, INK.inner);
  };
  const top = 1.6;
  const chart = (pen: Pen) => {
    axes(pen, pen.narrow ? [0, 16, 32] : [0, 8, 16, 24, 32, 40], [0, 0.5, 1, 1.5], { yName: 'mass in the ball over size to the power s', xName: 'radius', fx: (v) => ['0.5', '0.05', '0.005', '0.0005', '0.00005', '0.000005'][v / 8] });
    curve(pen, ratios.map((v, i) => [i, Math.min(v, top)] as [number, number]), INK.inner, { width: 2.5 });
    disc(pen.ctx, pen.x(k), pen.y(Math.min(top, ratios[k])), 6, INK.inner);
    label(pen.ctx, `s = ${fmt(s, 4)}`, pen.x(DEEP), pen.top + 8, INK.mass, 'right');
  };
  const [low, high] = [Math.min(...ratios.slice(8)), Math.max(...ratios.slice(8))];
  return (
    <DemoFrame>
      <Board view={[0, 1, -7.8, 0]} height={190} margin={{ left: 16, right: 16, top: 10, bottom: 8 }} draw={picture} label="Rounds of a Cantor set with two sizes of copy, and a ball about one of its points" />
      <Board view={[0, DEEP, 0, top]} height={230} margin={{ left: 34, right: 26, top: 28, bottom: 40 }} draw={chart} label="Mass over size to the power s, for smaller and smaller balls" />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Size of the first copy" displayValue={fmt(p, 2)} value={p} min={0.05} max={0.5} step={0.01} onValueChange={setP} />
          <LabeledSlider label="Size of the second copy" displayValue={fmt(q, 2)} value={q} min={0.05} max={0.5} step={0.01} onValueChange={setQ} />
        </div>
        <LabeledSlider label="Which point of the dust" displayValue={fmt(x0, 4)} value={code} min={0} max={1} step={0.001} onValueChange={setCode} />
        <LabeledSlider label="Radius of the ball" displayValue={r < 0.001 ? r.toExponential(1).replace(/e-(\d+)/, ' × 10^{−$1}') : fmt(r, 4)} value={k} min={0} max={DEEP} onValueChange={setK} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setP(0.33), setQ(0.33))}>Nearly thirds</ActionButton>
          <ActionButton onClick={() => (setP(0.5), setQ(0.5))}>No gap at all</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(s, 4)} label="s with p^s + q^s = 1" />
          <DemoStat value={mass < 0.001 ? mass.toExponential(1).replace(/e-(\d+)/, ' × 10^{−$1}') : fmt(mass, 4)} label="mass in the ball" />
          <DemoStat value={`${fmt(low, 2)}–${fmt(high, 2)}`} label="range of the ratio for radius 0.05 or less" />
        </div>
        <DemoCallout>
          {p === 0.5 && q === 0.5
            ? 'Two halves leave no gap. The dust is the whole interval, s is 1, and the mass is length.'
            : `One unit of mass is shared between the copies in the ratio p^s to q^s. While the radius falls by a factor of ten again and again, the ratio stays between ${fmt(low, 2)} and ${fmt(high, 2)}. So mass goes like size to the power ${fmt(s, 3)}, and no cover can be much cheaper than the mass it has to hold.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
