'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, linear } from '@/components/CollatzConjecture/shared/chart';
import { classify, normExponent, quantityExponents } from '@/lib/navier-stokes/scaling';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Which measurements of a flow see a concentration coming? Choose a dimension and a norm; the
 * calculator gives its scaling exponent and says whether it is sub-, super- or critical.
 */

type Kind = 'energy' | 'enstrophy' | 'Lp' | 'Hs';
const COLOUR = { subcritical: INK.energy, critical: INK.enstrophy, supercritical: INK.dissipation };

function exponentOf(kind: Kind, d: number, p: number, s: number): number {
  if (kind === 'energy') return quantityExponents(d).energy;
  if (kind === 'enstrophy') return quantityExponents(d).enstrophy;
  return kind === 'Lp' ? normExponent('Lp', p, d) : normExponent('Hs', s, d);
}

export function CriticalityCalculator() {
  const [dim, setDim] = useState<'2' | '3'>('3');
  const [kind, setKind] = useState<Kind>('energy');
  const [p, setP] = useState(3);
  const [s4, setS4] = useState(2);
  const d = Number(dim);
  const s = s4 / 4;
  const e = exponentOf(kind, d, p, s);
  const cls = classify(e);
  const name = kind === 'energy' ? 'the energy ½∫|u|²' : kind === 'enstrophy' ? 'the enstrophy ½∫|ω|²' : kind === 'Lp' ? `the norm of u in L${p === 3 ? '³' : p === 2 ? '²' : `^${p}`}` : `the norm of u in Ḣ^${s}`;
  const rows: { label: string; e: number }[] = [
    { label: 'energy', e: quantityExponents(d).energy },
    { label: 'enstrophy', e: quantityExponents(d).enstrophy },
    { label: 'L³ norm', e: normExponent('Lp', 3, d) },
    { label: 'L⁶ norm', e: normExponent('Lp', 6, d) },
    { label: 'largest speed', e: normExponent('Lp', Infinity, d) },
    { label: 'half-derivative norm', e: normExponent('Hs', 0.5, d) },
  ];

  let callout: string;
  if (cls === 'critical')
    callout = `In ${d}D, ${name} is critical: shrinking a flow by any factor leaves it unchanged. A bound on a critical quantity weighs the same at every scale, and that is ${kind === 'energy' ? 'why the energy identity is enough to settle two dimensions' : 'just enough to work with: theorems of this kind do rule out blow-up'}.`;
  else if (cls === 'supercritical')
    callout = `In ${d}D, ${name} is supercritical: shrinking a flow by a factor of 10 multiplies it by ${fmt(10 ** e)}. A bound on it gets weaker the closer you zoom in, so a blow-up could hide under it at small scales.${kind === 'energy' ? ' This is the only kind of global bound we have in three dimensions.' : ''}`;
  else
    callout = `In ${d}D, ${name} is subcritical: shrinking a flow by a factor of 10 multiplies it by ${fmt(10 ** e)}. A bound on it would forbid concentration and prove smoothness. ${d === 3 ? 'There is no accepted proof of such a bound in three dimensions.' : ''}`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label={`How ${name} changes when the flow is shrunk.`}
          series={[
            {
              points: [
                [1, 1],
                [1000, 1],
              ],
              color: INK.dim,
              dashed: true,
              label: 'unchanged',
            },
            {
              points: [
                [1, 1],
                [1000, 1000 ** e],
              ],
              color: COLOUR[cls],
              width: 3,
              label: 'your quantity',
            },
          ]}
          logX
          logY
          xDomain={[1, 1000]}
          yDomain={[1e-4, 1e4]}
          height={240}
          xLabel="flow shrunk by a factor λ"
          yLabel="multiplied by"
        />
        <PixelSvg height={240} label="Scaling exponents of six quantities, from supercritical on the left to subcritical on the right.">
          {(w, h) => {
            const x = linear(-1.5, 2.5, 8, w - 8);
            const row = (h - 44) / rows.length;
            return (
              <>
                <rect x={8} y={18} width={x(0) - 8} height={h - 40} fill={INK.dissipation} opacity={0.08} />
                <rect x={x(0)} y={18} width={w - 8 - x(0)} height={h - 40} fill={INK.energy} opacity={0.08} />
                <text x={12} y={12} fontSize={11} fill={INK.dissipation}>
                  supercritical
                </text>
                <text x={w - 8} y={12} fontSize={11} fill={INK.energy} textAnchor="end">
                  subcritical
                </text>
                <line x1={x(0)} x2={x(0)} y1={18} y2={h - 22} stroke={INK.enstrophy} strokeWidth={1.5} />
                {rows.map((r, i) => {
                  const y = 18 + (i + 0.5) * row;
                  const c = COLOUR[classify(r.e)];
                  return (
                    <g key={r.label}>
                      <line x1={x(0)} x2={x(r.e)} y1={y} y2={y} stroke={c} strokeWidth={3} />
                      <circle cx={x(r.e)} cy={y} r={5} fill={c} />
                      <text x={r.e > 1.2 ? x(r.e) - 10 : r.e < 0 ? 12 : x(r.e) + 10} y={r.e > 1.2 || r.e < 0 ? y - 8 : y + 4} textAnchor={r.e > 1.2 ? 'end' : 'start'} fontSize={11.5} fill={INK.text}>
                        {r.label}
                      </text>
                    </g>
                  );
                })}
                {[-1, 0, 1, 2].map((t) => (
                  <text key={t} x={x(t)} y={h - 8} fontSize={11} fill={INK.dim} textAnchor="middle">
                    {t < 0 ? `−${-t}` : t}
                  </text>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Dimension"
          options={[
            { value: '2', label: 'Two dimensions' },
            { value: '3', label: 'Three dimensions' },
          ]}
          value={dim}
          onValueChange={setDim}
        />
        <OptionGroup
          aria-label="Quantity"
          options={[
            { value: 'energy', label: 'Energy' },
            { value: 'enstrophy', label: 'Enstrophy' },
            { value: 'Lp', label: 'An Lᵖ norm' },
            { value: 'Hs', label: 'A Sobolev norm' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        {kind === 'Lp' && <LabeledSlider label="Power p: higher p notices tall, narrow peaks more" value={p} min={1} max={12} onValueChange={(v) => setP(Math.round(v))} />}
        {kind === 'Hs' && <LabeledSlider label="Number of derivatives s" value={s4} min={-4} max={8} displayValue={String(s).replace('-', '−')} onValueChange={(v) => setS4(Math.round(v))} />}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`λ^${fmt(e)}`} label="Factor when the flow is shrunk λ times" tone={cls === 'critical' ? 'amber' : cls === 'subcritical' ? 'emerald' : 'rose'} />
          <DemoStat value={cls} label="Verdict" tone={cls === 'critical' ? 'amber' : cls === 'subcritical' ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Exponents come from substituting u<sub>λ</sub>(x) = λu(λx) into each integral: energy λ<sup>2−d</sup>, enstrophy λ<sup>4−d</sup>, the Lᵖ norm λ<sup>1−d/p</sup> and the Ḣˢ norm λ<sup>1+s−d/2</sup>. The half-derivative norm is Ḣˢ with s = ½. The
          second chart shows six of them for the dimension you chose.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
