'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { dirichletKernel, fejerKernel, kernelL1, lebesgueConstant } from '@/lib/fourier/gibbs';

/**
 * A partial sum is the wave averaged against the Dirichlet kernel; a Fejér mean is the wave
 * averaged against the Fejér kernel. Both have area 1 and a tall spike at 0, but only the Fejér
 * kernel is never negative, and the Dirichlet kernel's total absolute area grows without bound.
 */

type Show = 'both' | 'dirichlet' | 'fejer';
const W = 600;
const N_MAX = 40;
const NOTE =
  'D_N(x) = sin((N + ½)x)/sin(x/2) and F_N(x) = sin²((N + 1)x/2)/((N + 1) sin²(x/2)). The Fejér integral is a midpoint sum with 4000 panels; the Lebesgue constants use their exact formula, 1/(2N + 1) + (2/π)Σ tan(πk/(2N + 1))/k.';

export function Kernels() {
  const [n, setN] = useState(8);
  const [show, setShow] = useState<Show>('both');

  const lebesgue = useMemo(() => Array.from({ length: N_MAX + 1 }, (_, k) => lebesgueConstant(k)), []);
  const fejerL1 = useMemo(() => kernelL1((x) => fejerKernel(x, n)), [n]);
  const dMin = useMemo(() => {
    let m = Infinity;
    for (let i = 0; i <= 4000; i++) m = Math.min(m, dirichletKernel(-Math.PI + (2 * Math.PI * i) / 4000, n));
    return m;
  }, [n]);

  const top = 2 * n + 1;
  const kernel = makeFrame(W, 240, [-Math.PI, Math.PI], [Math.min(-0.3 * top, -1), top * 1.05], { left: 40 });
  // The asymptote (4/π²) ln N + c, with c matched at N = N_MAX.
  const c = lebesgue[N_MAX] - (4 / Math.PI ** 2) * Math.log(N_MAX);
  const lf = makeFrame(W, 176, [0, N_MAX], [0, Math.max(3, lebesgue[N_MAX] * 1.1)], { left: 40, right: 18, top: 26, bottom: 34 });

  let message: string;
  if (n === 0) message = 'With N = 0 both kernels are the constant 1: the “partial sum” is just the average of the wave.';
  else if (show === 'fejer')
    message = `The Fejér kernel F${sub(n)} is a square divided by N + 1, so it is never negative. Averaging against it can never push a value above the wave’s maximum: no overshoot, ever. Its total area is ${fmt(fejerL1, 4)}, always 1.`;
  else
    message = `The Dirichlet kernel D${sub(n)} dips to ${fmt(dMin, 2)}. Those negative lobes are what make a partial sum overshoot: just past a jump, the kernel’s side lobes weigh the far side with the wrong sign. Its total absolute area, the Lebesgue constant, is ${fmt(
      lebesgue[n],
      3,
    )} and keeps growing like (4/π²) ln N.`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <svg viewBox={`0 0 ${W} 240`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The Dirichlet and Fejér kernels over one period">
          <Axes frame={kernel} xTicks={[-Math.PI, 0, Math.PI]} formatX={(v) => (v === 0 ? '0' : v > 0 ? 'π' : '−π')} />
          {show !== 'fejer' && <path d={functionPath((x) => dirichletKernel(x, n), kernel, 1200)} fill="none" stroke={INK.signal} strokeWidth={1.8} />}
          {show !== 'dirichlet' && <path d={functionPath((x) => fejerKernel(x, n), kernel, 1200)} fill="none" stroke={INK.approx} strokeWidth={2.2} />}
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            <tspan fill={INK.signal}>{`Dirichlet D${sub(n)}`}</tspan> · <tspan fill={INK.approx}>{`Fejér F${sub(n)}`}</tspan>
          </text>
        </svg>
        <svg viewBox={`0 0 ${W} ${lf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Lebesgue constants against N, with their logarithmic growth">
          <Axes frame={lf} />
          <text x={lf.right} y={lf.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            N
          </text>
          <path d={functionPath((x) => (x >= 1 ? (4 / Math.PI ** 2) * Math.log(x) + c : NaN), lf, 300)} fill="none" stroke={INK.exact} strokeDasharray="5 3" />
          <line x1={lf.left} x2={lf.right} y1={lf.y(1)} y2={lf.y(1)} stroke={INK.approx} strokeDasharray="2 3" />
          <path d={linePath(lebesgue.map((_, k) => k), lebesgue, lf)} fill="none" stroke={INK.signal} strokeWidth={1.5} />
          {lebesgue.map((v, k) => (
            <circle key={k} cx={lf.x(k)} cy={lf.y(v)} r={k === n ? 5 : 2.2} fill={k === n ? INK.highlight : INK.signal} />
          ))}
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            <tspan fill={INK.signal}>
              <SvgMathText>{'∫|D_N|/2π'}</SvgMathText>
            </tspan>{' '}
            · <tspan fill={INK.exact}>(4/π²) ln N + c</tspan> ·{' '}
            <tspan fill={INK.approx}>
              <SvgMathText>{'∫F_N/2π = 1'}</SvgMathText>
            </tspan>
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(lebesgue[n], 4)} label="Lebesgue constant (1/2π)∫|D_N|" />
          <DemoStat value={fmt(fejerL1, 4)} label="(1/2π)∫|F_N|" />
          <DemoStat value={fmt(dMin, 3)} label="lowest value of D_N" alarming={dMin < 0} />
        </div>
        <DemoCallout tone={show === 'fejer' ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup
          aria-label="Kernels shown"
          options={[
            { value: 'both', label: 'Both' },
            { value: 'dirichlet', label: 'Dirichlet' },
            { value: 'fejer', label: 'Fejér' },
          ]}
          value={show}
          onValueChange={setShow}
        />
        <LabeledSlider label="N" value={n} min={0} max={N_MAX} onValueChange={setN} />
        <DemoNote>{`${NOTE} The constant c in the green curve is fitted at N = ${N_MAX}.`}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function sub(n: number): string {
  return String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);
}
