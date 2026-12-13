'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { dirichletBoxes, parseReal } from '@/lib/proofs/pigeonhole';
import { INK } from '../shared/palette';

/**
 * Dirichlet's approximation theorem as a pigeonhole argument. The fractional parts of 0α, 1α, …,
 * Nα are N + 1 points in [0, 1), cut into N boxes of width 1/N; two land in one box, and their
 * difference gives q ≤ N with qα within 1/N of a whole number p.
 */

const W = 360;
const H = 250;
const L = 30;
const R = 12;
const TOP = 14;
const BOTTOM = 26;

const PRESETS = [
  { value: 'sqrt2', label: '√2', alpha: Math.SQRT2 },
  { value: 'pi', label: 'π', alpha: Math.PI },
  { value: 'e', label: 'e', alpha: Math.E },
  { value: 'phi', label: 'φ', alpha: (1 + Math.sqrt(5)) / 2 },
  { value: 'custom', label: 'Your own', alpha: 0 },
] as const;

type Preset = (typeof PRESETS)[number]['value'];

const fmt = (x: number) => (x === 0 ? '0' : x < 1e-4 ? x.toExponential(2) : x.toPrecision(3));

export function DirichletBoxes() {
  const [preset, setPreset] = useState<Preset>('sqrt2');
  const [custom, setCustom] = useState('0.3183');
  const [N, setN] = useState(7);
  const parsed = parseReal(custom);
  const alpha = preset === 'custom' ? (parsed.ok ? parsed.value : null) : PRESETS.find((p) => p.value === preset)!.alpha;
  const d = useMemo(() => (alpha === null ? null : dirichletBoxes(alpha, N)), [alpha, N]);

  const x = (f: number) => L + f * (W - L - R);
  const y = (q: number) => TOP + (q * (H - TOP - BOTTOM)) / Math.max(1, N);
  const pairBox = d ? d.points[d.q2].box : -1;
  const sameBoxExact = d !== null && d.error === 0;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Fractional parts of qα for q from 0 to ${N}, in ${N} boxes.`}>
          {d &&
            Array.from({ length: N }, (_, j) => (
              <rect key={j} x={x(j / N)} y={TOP - 6} width={(W - L - R) / N} height={H - TOP - BOTTOM + 12} fill={j === pairBox ? 'rgba(253, 224, 71, 0.12)' : j % 2 ? INK.panel : 'transparent'} stroke={INK.grid} />
            ))}
          {d && N <= 40 && (
            <g fontSize={9} fill={INK.muted}>
              <text x={x(0)} y={H - 8} textAnchor="middle">
                0
              </text>
              <text x={x(1)} y={H - 8} textAnchor="middle">
                1
              </text>
              <text x={L - 6} y={TOP + 3} textAnchor="end">
                q=0
              </text>
              <text x={L - 6} y={y(N) + 3} textAnchor="end">
                {N}
              </text>
            </g>
          )}
          {d && (
            <line x1={x(d.points[d.q1].frac)} y1={y(d.q1)} x2={x(d.points[d.q2].frac)} y2={y(d.q2)} stroke={INK.highlight} strokeWidth={1.5} strokeDasharray="3 2" />
          )}
          {d?.points.map((pt) => {
            const hit = pt.q === d.q1 || pt.q === d.q2;
            return (
              <g key={pt.q}>
                <circle cx={x(pt.frac)} cy={y(pt.q)} r={hit ? 5 : N > 60 ? 2 : 3.5} fill={hit ? INK.highlight : INK.object} />
                {N <= 20 && (
                  <text x={x(pt.frac) + 7} y={y(pt.q) + 3} fontSize={9} fill={hit ? INK.highlight : INK.dim}>
                    {pt.q}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Number α" options={PRESETS.map(({ value, label }) => ({ value, label }))} value={preset} onValueChange={setPreset} />
        {preset === 'custom' && (
          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">α as a decimal or a fraction</span>
            <input className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" value={custom} spellCheck={false} aria-label="Your α" onChange={(e) => setCustom(e.target.value)} />
          </label>
        )}
        {preset === 'custom' && !parsed.ok && <p className="text-sm" style={{ color: INK.fails }}>{parsed.error[0].toUpperCase() + parsed.error.slice(1)}.</p>}
        <LabeledSlider label="Boxes N" value={N} min={1} max={120} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={d ? `${d.p}/${d.q}` : '—'} label="p/q from the shared box" />
          <DemoStat value={d ? fmt(d.error) : '—'} label="|qα − p|" tone="emerald" />
          <DemoStat value={fmt(1 / N)} label="1/N, the bound" />
          <DemoStat value={d ? `${d.best.p}/${d.best.q}` : '—'} label={`Best q ≤ N, by search (|qα − p| = ${d ? fmt(d.best.error) : '—'})`} />
        </div>
        <DemoCallout tone={d ? 'emerald' : undefined}>
          {!d ? (
            <>Type a number α to approximate.</>
          ) : sameBoxExact ? (
            <>
              {d.q1}α and {d.q2}α have the same fractional part, so {d.q}α is exactly the whole number {d.p}: α = {d.p}/{d.q} is rational, and the pigeonhole step found
              it.
            </>
          ) : (
            <>
              {N + 1} points (q = 0 to {N}), {N} boxes of width 1/{N}: two must share a box. Here q = {d.q1} and q = {d.q2} share box {pairBox + 1} (yellow), so their
              fractional parts differ by less than 1/{N}. Subtracting, {d.q}α − {d.p} = {d.q2}α − {d.q1}α minus a whole number, and |{d.q}α − {d.p}| = {fmt(d.error)} &lt; 1/
              {N}. Dividing by q, α is within 1/(qN) ≤ 1/q² of {d.p}/{d.q}.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The pigeonhole pair is the first shared box met in order of q; a direct search over every q ≤ N can do better, but the argument only promises the bound. Points are
          computed in double precision, ample for these sizes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
