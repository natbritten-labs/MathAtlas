'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, arg, cx, formatComplex, formatReal, inv, isFinite2, sub, type Complex } from '@/lib/complex/arithmetic';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { circle } from '@/lib/complex/find';
import { phaseCss } from '@/lib/complex/portrait';
import { laurent, sumSeries } from '@/lib/complex/series';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, FormulaInput, LabeledSlider, Legend, PortraitKey, tidyZero, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { onlyAnalytic } from '../shared/loops';
import { Plane } from '../shared/Plane';
import { usePalette } from '../shared/usePalette';

/** One function, one centre, and a different series of powers in each ring between singularities. */

const VIEW = { re: 0, im: 0, half: 3.4 };
const MAX = 40;
const PRESETS = [
  { label: '1/((z − 1)(z + 2))', value: '1/((z-1)*(z+2))' },
  { label: '1/(z(z² + 1))', value: '1/(z*(z^2+1))' },
  { label: 'e^(1/z)/(z − 2)', value: 'exp(1/z)/(z-2)' },
  { label: 'cot z', value: 'cos(z)/sin(z)' },
];
const SHOWN = 7;

export function LaurentRings() {
  const [f, setF] = useFormula('1/((z-1)*(z+2))');
  const [c, setC] = useState(cx(0));
  const [r, setR] = useState(1.5);
  const [n, setN] = useState(12);
  const palette = usePalette();
  const list = singularitiesOf(f, 7).filter((s) => s.kind !== 'removable');
  const far = list.map((s) => abs(sub(s.z, c)));
  const inner = Math.max(0, ...far.filter((d) => d < r));
  const outer = Math.min(9, ...far.filter((d) => d >= r));
  const tight = far.some((d) => d > 0.01 && Math.abs(d - r) < 0.03);
  const a = useMemo(() => laurent(f.at, c, r, -MAX, MAX, 512), [f, c, r]);
  const ok = !tight && a.every(isFinite2);
  const sum = useMemo(() => {
    if (!ok) return null;
    const up = a.slice(MAX, MAX + n + 1);
    const down = [cx(0), ...a.slice(MAX - n, MAX).reverse()];
    return (x: number, y: number): Complex => {
      const z = cx(x, y);
      const h = sub(z, c);
      return add(sumSeries(up, c, z), abs(h) > 0 ? sumSeries(down, cx(0), inv(h)) : cx(NaN, NaN));
    };
  }, [a, c, n, ok]);
  // sizes on the circle itself, |a_n| rⁿ, are what can be compared
  const bars = Array.from({ length: 2 * SHOWN + 1 }, (_, k) => {
    const p = k - SHOWN;
    return { p, a: a[MAX + p], size: abs(a[MAX + p]) * r ** p };
  });
  const top = Math.max(1e-12, ...bars.map((b) => (Number.isFinite(b.size) ? b.size : 0)));
  const negatives = bars.filter((b) => b.p < 0 && b.size > 1e-9 * top).length;
  const ring = (pen: Parameters<NonNullable<React.ComponentProps<typeof Plane>['overlay']>>[0]) => {
    if (inner > 0.02) pen.line(circle(c, inner, 160), INK.path, { closed: true, halo: true, dash: [6, 4] });
    if (outer < 9) pen.line(circle(c, outer, 160), INK.path, { closed: true, halo: true });
    pen.line(circle(c, r, 160), INK.white, { closed: true, width: 1.5 });
  };
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={VIEW} paint={f} label={`Phase portrait of ${f.text}, with a ring`} caption={f.text} handles={[{ id: 'c', label: 'The centre c', z: c, onMove: (z) => setC(abs(z) < 0.12 ? cx(0) : z), tag: 'c', keyStep: 0.13 }]} overlay={(pen) => {
          ring(pen);
          for (const s of list) pen.dot(s.z, INK.background, 5);
        }} />
        <Plane view={VIEW} paint={sum} label="Phase portrait of the Laurent series" caption={`Its series in this ring, powers −${n} to ${n}`} overlay={ring} />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} check={onlyAnalytic} />
        <LabeledSlider label="white circle" value={r} min={0.2} max={3.3} step={0.05} displayValue={`radius ${formatReal(r)}`} onValueChange={setR} />
        <LabeledSlider label="powers used" value={n} min={1} max={MAX} onValueChange={setN} />
        <Legend items={[[INK.white, 'circle where the coefficients are measured'], [INK.path, 'edges of the ring']]} />
        <div className="rounded-lg p-3" style={{ background: INK.background }}>
          <div className="mb-1 text-xs text-slate-300">Size of each term on the white circle, coloured by the direction of its coefficient</div>
          <svg viewBox="0 0 330 110" className="mx-auto block w-full max-w-lg" role="img" aria-label="Sizes of the Laurent terms">
            {ok && bars.map((b) => {
              const h = Math.max(1, (78 * b.size) / top);
              const x = 165 + b.p * 21;
              return (
                <g key={b.p}>
                  <rect x={x - 8} y={86 - h} width={16} height={h} rx={2} fill={b.size > 1e-9 * top ? phaseCss(arg(b.a), palette) : '#475569'} />
                  <text x={x} y={102} fontSize={11} textAnchor="middle" fill={b.p === -1 ? INK.path : INK.dim}>{String(b.p).replace('-', '−')}</text>
                </g>
              );
            })}
          </svg>
        </div>
        <DemoCallout tone={ok ? undefined : 'rose'}>
          {!ok
            ? 'The white circle runs into a singularity. Change its radius.'
            : `${inner > 0.02 ? `Ring from ${formatReal(inner)} to ${outer < 9 ? formatReal(outer) : 'infinity'}` : far.some((d) => d < 0.02) ? `Everything within ${outer < 9 ? formatReal(outer) : 'reach'} of c except c itself` : `Disc of radius ${outer < 9 ? formatReal(outer) : 'without limit'}`}. ${negatives ? 'Negative powers appear, because there is a singularity on the inner side.' : 'No negative powers: nothing goes wrong inside the circle, so this is a Taylor series.'} The coefficient a₋₁ is ${formatComplex(tidyZero(a[MAX - 1], 1e-6), 3)}.`}
        </DemoCallout>
        <PortraitKey />
        <DemoNote>Move the white circle across a singularity and every coefficient changes. Inside one ring they stay the same.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
