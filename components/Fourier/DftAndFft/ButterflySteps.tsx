'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { bitReverse, butterflyStages, dftNaive, maxComplexDifference } from '@/lib/fourier/dft';
import { seededRandom } from '@/lib/fourier/random';
import type { Complex } from '@/lib/fourier/types';

/**
 * The Cooley–Tukey FFT run one stage at a time. Stage 0 reorders the inputs by reversing the
 * bits of their indices; each later stage joins pairs of half-size transforms with N/2
 * butterflies. Each node shows the magnitude of the value on that wire as a bar; click a node to
 * see the butterfly that produced it, with its numbers.
 */

type InputKind = 'cosine' | 'impulse' | 'square' | 'random';

const INPUTS: { value: InputKind; label: string }[] = [
  { value: 'cosine', label: 'Cosine' },
  { value: 'impulse', label: 'Shifted impulse' },
  { value: 'square', label: 'Square' },
  { value: 'random', label: 'Random' },
];

function makeInput(kind: InputKind, n: number): Complex[] {
  const r = seededRandom(5);
  return Array.from({ length: n }, (_, j) => {
    let v = 0;
    if (kind === 'cosine') v = Math.cos((2 * Math.PI * 3 * j) / n);
    else if (kind === 'impulse') v = j === 1 ? 1 : 0;
    else if (kind === 'square') v = j < n / 2 ? 1 : -1;
    else v = Math.round((r() * 2 - 1) * 100) / 100;
    return { re: v, im: 0 };
  });
}

const complexText = (z: Complex) => `${fmt(z.re, 2)} ${z.im < -0.005 ? '−' : '+'} ${fmt(Math.abs(z.im), 2)}i`;

export function ButterflySteps() {
  const [n, setN] = useState(8);
  const [kind, setKind] = useState<InputKind>('cosine');
  const [stage, setStage] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const x = useMemo(() => makeInput(kind, n), [kind, n]);
  const stages = useMemo(() => butterflyStages(x), [x]);
  const exact = useMemo(() => {
    const s = dftNaive(
      x.map((z) => z.re),
      x.map((z) => z.im),
    );
    return Array.from(s.re, (re, i) => ({ re, im: s.im[i] }));
  }, [x]);
  const last = stages.length - 1;
  const s = Math.min(stage, last);
  const bits = Math.round(Math.log2(n));
  const err = maxComplexDifference(stages[last].values, exact);

  const colW = (600 - 130) / last;
  const rowH = n === 8 ? 26 : 18;
  const left = 54;
  const top = 26;
  const W = left + last * colW + 70;
  const H = top + n * rowH + 6;
  const px = (c: number) => left + c * colW;
  const py = (i: number) => top + i * rowH + rowH / 2;
  const maxMag = Math.max(1e-9, ...stages.flatMap((st) => st.values.map((v) => Math.hypot(v.re, v.im))));

  // The butterfly that wrote the picked wire at the current stage.
  const fly = picked !== null && s > 0 ? stages[s].butterflies.find((b) => b.top === picked || b.bottom === picked) : undefined;
  let flyText = '';
  if (fly) {
    const a = stages[s - 1].values[fly.top];
    const b = stages[s - 1].values[fly.bottom];
    const out = stages[s].values[picked!];
    flyText = `Wire ${picked} at stage ${s}: ${picked === fly.top ? 'a + ωᵏb' : 'a − ωᵏb'} with a = ${complexText(a)}, b = ${complexText(b)} and ω^${fly.k} = e^(−2πi·${fly.k}/${fly.size}), giving ${complexText(out)}.`;
  }

  let message: string;
  if (s === 0)
    message = `Stage 0 only reorders: position i receives x[rev(i)], the index with its ${bits} bits reversed. x[1] = x[${'0'.repeat(bits - 1)}1₂] moves to position ${bitReverse(1, bits)} (${bitReverse(1, bits).toString(2).padStart(bits, '0')}₂). Now neighbours are the pairs the first butterflies need.`;
  else if (s < last)
    message = `Stage ${s}: ${n / 2} butterflies join ${n / 2 ** (s - 1)} transforms of length ${2 ** (s - 1)} into ${n / 2 ** s} of length ${2 ** s}. Each butterfly is one multiplication by a twiddle factor ω^k and one addition and subtraction.`;
  else
    message = `Done after log₂${n} = ${bits} stages of ${n / 2} butterflies: the right-hand column is the DFT, and it matches the direct O(N²) sum to ${err.toExponential(1)}. That is ${stages[last].multiplications} twiddle multiplications instead of ${n * n}.`;

  return (
    <DemoFrame>
      <div className="p-4">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label={`Butterfly diagram for an FFT of length ${n}, stage ${s} of ${last}`}>
          {Array.from({ length: last + 1 }, (_, c) => (
            <text key={`h${c}`} x={px(c)} y={14} fontSize={10} fill={c === s ? INK.highlight : INK.dim} textAnchor="middle">
              {c === 0 ? 'reordered' : `stage ${c}`}
            </text>
          ))}
          {stages.slice(1, s + 1).map((st, idx) => {
            const c = idx + 1;
            const current = c === s;
            return st.butterflies.map((b) => (
              <g key={`${c}-${b.top}`} stroke={current ? INK.highlight : INK.spectrum} strokeOpacity={current ? 0.8 : 0.3} strokeWidth={current ? 1.4 : 1}>
                <line x1={px(c - 1)} y1={py(b.top)} x2={px(c)} y2={py(b.top)} />
                <line x1={px(c - 1)} y1={py(b.bottom)} x2={px(c)} y2={py(b.bottom)} />
                <line x1={px(c - 1)} y1={py(b.top)} x2={px(c)} y2={py(b.bottom)} />
                <line x1={px(c - 1)} y1={py(b.bottom)} x2={px(c)} y2={py(b.top)} />
              </g>
            ));
          })}
          {Array.from({ length: n }, (_, i) => (
            <g key={`in${i}`}>
              <text x={left - 10} y={py(i) + 3} fontSize={9} fill={INK.signal} textAnchor="end">
                x[{bitReverse(i, bits)}]
              </text>
              {s === last && (
                <text x={px(last) + 30} y={py(i) + 3} fontSize={9} fill={INK.exact}>
                  X[{i}]
                </text>
              )}
            </g>
          ))}
          {stages.slice(0, s + 1).map((st, c) =>
            st.values.map((v, i) => {
              const mag = Math.hypot(v.re, v.im);
              const len = (mag / maxMag) * (colW * 0.32);
              const isPicked = picked === i && c === s;
              return (
                <g key={`n${c}-${i}`} onClick={() => setPicked(i)} style={{ cursor: 'pointer' }}>
                  <rect x={px(c) - 2} y={py(i) - 3} width={Math.max(0, len) + 2} height={6} fill={c === 0 ? INK.signal : INK.spectrum} opacity={0.85} rx={1} />
                  <circle cx={px(c)} cy={py(i)} r={isPicked ? 5 : 3} fill={isPicked ? INK.highlight : c === s ? INK.text : INK.dim} />
                </g>
              );
            }),
          )}
          {s === last &&
            exact.map((z, i) => (
              <line key={`e${i}`} x1={px(last) + (Math.hypot(z.re, z.im) / maxMag) * colW * 0.32} x2={px(last) + (Math.hypot(z.re, z.im) / maxMag) * colW * 0.32} y1={py(i) - 6} y2={py(i) + 6} stroke={INK.exact} strokeWidth={2} />
            ))}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${s} of ${last}`} label="stage" />
          <DemoStat value={stages[s].multiplications} label="twiddle multiplications so far" />
          <DemoStat value={n * n} label="multiplications in the direct DFT" />
          <DemoStat value={s === last ? err.toExponential(1) : '—'} label="largest difference from the direct DFT" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        {flyText && <DemoCallout tone="amber">{flyText}</DemoCallout>}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setStage(Math.max(0, s - 1))} disabled={s === 0}>
            Back a stage
          </ActionButton>
          <ActionButton primary onClick={() => setStage(Math.min(last, s + 1))} disabled={s === last}>
            Next stage
          </ActionButton>
          <ActionButton onClick={() => setStage(0)}>Start again</ActionButton>
          <OptionGroup
            aria-label="Length"
            options={[
              { value: 8, label: 'N = 8' },
              { value: 16, label: 'N = 16' },
            ]}
            value={n}
            onValueChange={(v) => {
              setN(v);
              setStage(0);
              setPicked(null);
            }}
          />
        </div>
        <OptionGroup aria-label="Input" options={INPUTS} value={kind} onValueChange={setKind} />
        <DemoNote>
          Bars show the size of the complex number on each wire: violet for the input, blue after each stage. Green ticks mark the direct DFT’s magnitudes.
          Click any node to see the butterfly that computed it. Twiddles equal to 1 are not counted as multiplications.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
