'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { PARSEVAL, parsevalPartials, type ParsevalId } from '@/lib/fourier/gibbs';

/**
 * Parseval's identity: the energy of a wave equals the sum of the squares of its coefficients.
 * For the square wave and the sawtooth that sum is a multiple of 1 + 1/4 + 1/9 + …, so the
 * identity evaluates it: π²/6. The triangle wave gives 1 + 1/16 + 1/81 + … = π⁴/90.
 */

const W = 600;
const N_MAX = 10000;
// The slider moves in powers of ten so that 1 to 10 000 terms all fit on it.
const toN = (s: number) => Math.max(1, Math.round(10 ** s));

export function ParsevalBasel() {
  const [id, setId] = useState<ParsevalId>('square');
  const [s, setS] = useState(1);
  const n = Math.min(N_MAX, toN(s));
  const c = PARSEVAL[id];
  const partials = useMemo(() => parsevalPartials(c, N_MAX), [c]);
  const estimate = c.estimate(partials[n]);
  const err = c.target - estimate;
  const digits = err > 0 ? Math.max(0, Math.floor(-Math.log10(err / c.target))) : 16;

  // Estimate against N on a log axis, sampled at about 200 points.
  const curve = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i <= 200; i++) {
      const k = Math.min(N_MAX, toN((4 * i) / 200));
      xs.push(Math.log10(k));
      ys.push(c.estimate(partials[k]));
    }
    return { xs, ys };
  }, [c, partials]);
  const lo = Math.min(...curve.ys);
  const frame = makeFrame(W, 236, [0, 4], [lo - (c.target - lo) * 0.08, c.target + (c.target - lo) * 0.12], { left: 46, top: 26, bottom: 24, right: 26 });
  const errFrame = makeFrame(W, 156, [0, 4], [-9, 0], { left: 46, top: 26, bottom: 24, right: 26 });
  const errCurve = curve.ys.map((y) => Math.log10(Math.max(1e-9, Math.abs(c.target - y) / c.target)));

  const rate = id === 'triangle' ? '1/N³' : '1/N';
  let message: string;
  if (n < 5)
    message = `Parseval’s identity says the energy (1/π)∫f² = ${fmt(c.energy, 4)} equals a₀²/2 + Σ(aₙ² + bₙ²). After ${n} term${n === 1 ? '' : 's'} the sum of squares has ${fmt(
      (partials[n] / c.energy) * 100,
      1,
    )}% of the energy, and the estimate of ${c.identity.split(' =')[0]} is ${fmt(estimate, 5)}.`;
  else
    message = `${n.toLocaleString('en-GB')} terms: the estimate ${fmt(estimate, 8)} agrees with ${c.identity.split(' = ').pop()} = ${fmt(c.target, 8)} to ${digits} significant figure${
      digits === 1 ? '' : 's'
    }. The missing energy is in the harmonics not yet added, which shrinks like ${rate}${id === 'triangle' ? ': a corner’s coefficients fall faster, so its sum converges faster.' : '.'}`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <svg viewBox={`0 0 ${W} ${frame.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The estimate from Parseval's identity against the number of terms">
          <Axes frame={frame} xTicks={[0, 1, 2, 3, 4]} formatX={(v) => (10 ** v).toLocaleString('en-GB')} formatY={(v) => fmt(v, 2)} />
          <line x1={frame.left} x2={frame.right} y1={frame.y(c.target)} y2={frame.y(c.target)} stroke={INK.exact} strokeDasharray="6 4" />
          <path d={linePath(curve.xs, curve.ys, frame)} fill="none" stroke={INK.approx} strokeWidth={2.2} />
          <circle cx={frame.x(Math.log10(n))} cy={frame.y(estimate)} r={5} fill={INK.highlight} />
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            <tspan fill={INK.approx}>estimate from Σ(aₙ² + bₙ²), N terms</tspan> · <tspan fill={INK.exact}>{c.identity}</tspan>
          </text>
        </svg>
        <svg viewBox={`0 0 ${W} ${errFrame.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Relative error on a logarithmic scale">
          <Axes frame={errFrame} xTicks={[0, 1, 2, 3, 4]} formatX={(v) => (10 ** v).toLocaleString('en-GB')} yTicks={[-8, -4, 0]} formatY={(v) => (v === 0 ? '1' : `10${sup(v)}`)} />
          <path d={linePath(curve.xs, errCurve, errFrame)} fill="none" stroke={INK.error} strokeWidth={2} />
          <circle cx={errFrame.x(Math.log10(n))} cy={errFrame.y(Math.log10(Math.max(1e-9, Math.abs(err) / c.target)))} r={4.5} fill={INK.highlight} />
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.error}>
            relative error, against the number of terms N
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fmt(estimate, 8)} label="estimate" />
          <DemoStat value={fmt(c.target, 8)} label={c.identity.split(' = ').pop() ?? ''} tone="emerald" />
          <DemoStat value={`${fmt((partials[n] / c.energy) * 100, 4)}%`} label="energy captured" />
        </div>
        <DemoCallout tone={digits >= 4 ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Wave" options={(Object.keys(PARSEVAL) as ParsevalId[]).map((k) => ({ value: k, label: PARSEVAL[k].label }))} value={id} onValueChange={setId} />
        <LabeledSlider label="number of terms N" value={s} min={0} max={4} step={0.05} onValueChange={setS} displayValue={n.toLocaleString('en-GB')} />
        <DemoNote>
          {id === 'square'
            ? 'The square wave (±1) has energy 2 and bₙ = 4/(nπ) for odd n, so Σ over odd n of 1/n² = π²/8. Every whole number is an odd number times a power of 2, so ζ(2) = (1 + 1/4 + 1/16 + …) × π²/8 = (4/3)(π²/8) = π²/6.'
            : id === 'sawtooth'
              ? 'The sawtooth f(x) = x has energy 2π²/3 and bₙ = ±2/n, so Parseval reads 2π²/3 = 4 Σ 1/n²: ζ(2) = π²/6 directly.'
              : 'The triangle f(x) = |x| has energy 2π²/3, a₀ = π and aₙ = −4/(πn²) for odd n. Parseval gives Σ over odd n of 1/n⁴ = π⁴/96, and then ζ(4) = (16/15)(π⁴/96) = π⁴/90.'}{' '}
          The coefficients come from their formulas, which the module’s tests check against numerical integration.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function sup(n: number): string {
  return String(n).replace(/[-\d]/g, (d) => (d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]));
}
