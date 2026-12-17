'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { SvgMathText } from '@/components/shared/MathText';
import { dftAngle, dftNaive, rowTerms, unitarityDefect } from '@/lib/fourier/dft';
import { seededRandom } from '@/lib/fourier/random';
import type { Complex } from '@/lib/fourier/types';

/**
 * The DFT as a matrix. Each entry of W is a unit arrow e^(−2πi·kn/N); row k spins k times round
 * the circle across the row. X = W·x, and the chain on the right adds up row k's terms
 * x[n]·W[k][n] head to tail, so the reader sees why matching rows add up and the rest cancel.
 */

type InputKind = 'cosine' | 'impulse' | 'square' | 'random';

const INPUTS: { value: InputKind; label: string }[] = [
  { value: 'cosine', label: 'Cosine' },
  { value: 'impulse', label: 'Impulse' },
  { value: 'square', label: 'Square' },
  { value: 'random', label: 'Random' },
];

function makeInput(kind: InputKind, n: number, m: number): Complex[] {
  const r = seededRandom(17);
  return Array.from({ length: n }, (_, j) => {
    let v = 0;
    if (kind === 'cosine') v = Math.cos((2 * Math.PI * m * j) / n);
    else if (kind === 'impulse') v = j === 0 ? 1 : 0;
    else if (kind === 'square') v = j < n / 2 ? 1 : -1;
    else v = Math.round((r() * 2 - 1) * 100) / 100;
    return { re: v, im: 0 };
  });
}

export function DftMatrix() {
  const [n, setN] = useState(8);
  const [kind, setKind] = useState<InputKind>('cosine');
  const [m, setM] = useState(2);
  const [row, setRow] = useState(2);
  const mm = Math.min(m, n - 1);
  const k = Math.min(row, n - 1);

  const x = useMemo(() => makeInput(kind, n, mm), [kind, n, mm]);
  const X = useMemo(() => {
    const s = dftNaive(
      x.map((z) => z.re),
      x.map((z) => z.im),
    );
    return Array.from(s.re, (re, i) => ({ re, im: s.im[i] }));
  }, [x]);
  const terms = useMemo(() => rowTerms(x, k), [x, k]);
  const defect = useMemo(() => unitarityDefect(n), [n]);

  // Matrix layout: an x column, the N × N grid, and an |X| column, in one SVG.
  const cell = 26;
  const pad = 30;
  const gridLeft = pad + cell + 12;
  const W = gridLeft + n * cell + 12 + cell * 1.6 + 8;
  const H = pad + n * cell + 12;
  const maxX = Math.max(1e-9, ...x.map((z) => Math.abs(z.re)));
  const maxF = Math.max(1e-9, ...X.map((z) => Math.hypot(z.re, z.im)));
  const fLeft = gridLeft + n * cell + 12;

  // Phasor chain for row k.
  const chain: { x0: number; y0: number; x1: number; y1: number }[] = [];
  let cx = 0;
  let cy = 0;
  for (const t of terms) {
    chain.push({ x0: cx, y0: cy, x1: cx + t.re, y1: cy + t.im });
    cx += t.re;
    cy += t.im;
  }
  const reach = Math.max(1, ...chain.flatMap((c) => [Math.abs(c.x0), Math.abs(c.y0), Math.abs(c.x1), Math.abs(c.y1)])) * 1.15;
  const S = 280;
  const sx = (v: number) => S / 2 + (v / reach) * (S / 2 - 14);
  const sy = (v: number) => S / 2 - (v / reach) * (S / 2 - 14);
  const Xk = X[k];
  const magK = Math.hypot(Xk.re, Xk.im);

  let message: string;
  if (kind === 'cosine') {
    if (mm === 0) message = `A constant signal: only row 0, which does not spin at all, adds up (to N = ${n}). Every other row turns a whole number of times and cancels.`;
    else if (k === mm || k === (n - mm) % n)
      message = `Row ${k} spins at the cosine’s own frequency${k !== mm ? ' (backwards, as −' + mm + ')' : ''}, so its arrows keep lining up and the chain marches off to |X[${k}]| = ${fmt(magK, 2)} = N/2${2 * mm === n ? ' twice over, since the two frequencies coincide' : ''}.`;
    else message = `Row ${k} spins ${k} times across the row, the cosine ${mm} times. They never stay in step, and the chain closes up: X[${k}] is 0. Try row ${mm} or row ${n - mm}.`;
  } else if (kind === 'impulse')
    message = `The impulse is 1 at n = 0 and 0 elsewhere, so every row picks out its first entry, which is always 1. The spectrum is flat: an instant contains every frequency equally.`;
  else if (kind === 'square')
    message =
      n % 2 === 1
        ? `With an odd N the two halves of the square wave have different lengths, so no row cancels exactly: |X[${k}]| = ${fmt(magK, 2)}. Pick an even N to see the even rows vanish.`
        : k % 2 === 0 && k !== 0
        ? `Even rows turn a whole number of times over each half of the square wave, so the two halves cancel: X[${k}] = 0. A square wave has only odd harmonics.`
        : `Row ${k}: |X[${k}]| = ${fmt(magK, 2)}. The odd rows carry the square wave, falling off roughly as 1/k.`;
  else message = `For a random input no row lines up perfectly and none cancels completely. Row ${k}’s chain wanders to |X[${k}]| = ${fmt(magK, 2)}.`;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 md:grid-cols-[3fr_2fr]">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label={`The ${n} by ${n} DFT matrix as arrows, the input x on the left and the output magnitudes on the right`}>
          <text x={pad - 4 + cell / 2} y={18} fontSize={11} fill={INK.signal} textAnchor="middle">
            x
          </text>
          <text x={gridLeft + (n * cell) / 2} y={18} fontSize={11} fill={INK.dim} textAnchor="middle">
            <SvgMathText>{'W, entries e^(−2πi·kn/N)'}</SvgMathText>
          </text>
          <text x={fLeft + cell * 0.8} y={18} fontSize={11} fill={INK.spectrum} textAnchor="middle">
            |X|
          </text>
          {x.map((z, j) => {
            const y = pad + j * cell + cell / 2;
            const len = (z.re / maxX) * (cell * 0.45);
            return (
              <g key={`x${j}`}>
                <line x1={pad} x2={pad + cell - 4} y1={y} y2={y} stroke={INK.grid} />
                <line x1={pad + (cell - 4) / 2} x2={pad + (cell - 4) / 2 + len} y1={y} y2={y} stroke={INK.signal} strokeWidth={6} />
              </g>
            );
          })}
          <rect x={gridLeft - 2} y={pad + k * cell} width={n * cell + 4} height={cell} fill="none" stroke={INK.highlight} strokeWidth={1.5} rx={4} />
          {Array.from({ length: n }, (_, r) =>
            Array.from({ length: n }, (_, j) => {
              const a = dftAngle(n, r, j);
              const cxp = gridLeft + j * cell + cell / 2;
              const cyp = pad + r * cell + cell / 2;
              const rr = cell * 0.38;
              return (
                <g key={`${r}-${j}`} opacity={r === k ? 1 : 0.55} onClick={() => setRow(r)} style={{ cursor: 'pointer' }}>
                  <circle cx={cxp} cy={cyp} r={rr} fill="none" stroke={INK.grid} />
                  <line x1={cxp} y1={cyp} x2={cxp + rr * Math.cos(a)} y2={cyp - rr * Math.sin(a)} stroke={r === k ? INK.highlight : INK.spectrum} strokeWidth={1.6} />
                </g>
              );
            }),
          )}
          {X.map((z, r) => {
            const y = pad + r * cell + cell / 2;
            const len = (Math.hypot(z.re, z.im) / maxF) * cell * 1.5;
            return (
              <g key={`X${r}`}>
                <rect x={fLeft} y={y - 5} width={Math.max(0, len)} height={10} fill={r === k ? INK.highlight : INK.spectrum} opacity={0.9} rx={2} />
                <text x={gridLeft - 6} y={y + 3} fontSize={9} fill={INK.dim} textAnchor="end">
                  {r}
                </text>
              </g>
            );
          })}
        </svg>
        <svg viewBox={`0 0 ${S} ${S}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label={`Row ${k}: the terms x[n]·W[${k}][n] added head to tail, ending at X[${k}]`}>
          <line x1={sx(-reach)} x2={sx(reach)} y1={sy(0)} y2={sy(0)} stroke={INK.grid} />
          <line x1={sx(0)} x2={sx(0)} y1={sy(-reach)} y2={sy(reach)} stroke={INK.grid} />
          {chain.map((c, i) => (
            <line key={i} x1={sx(c.x0)} y1={sy(c.y0)} x2={sx(c.x1)} y2={sy(c.y1)} stroke={INK.signal} strokeWidth={2} strokeLinecap="round" opacity={0.85} />
          ))}
          <line x1={sx(0)} y1={sy(0)} x2={sx(Xk.re)} y2={sy(Xk.im)} stroke={INK.exact} strokeWidth={2.5} strokeDasharray="5 3" />
          <circle cx={sx(Xk.re)} cy={sy(Xk.im)} r={4.5} fill={INK.exact} />
          <circle cx={sx(0)} cy={sy(0)} r={3} fill={INK.dim} />
          <text x={8} y={16} fontSize={11} fill={INK.dim}>
            row {k}: terms head to tail
          </text>
          <text x={8} y={S - 8} fontSize={11} fill={INK.exact}>
            sum = X[{k}]
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(Xk.re, 2)} ${Xk.im < -0.005 ? '−' : '+'} ${fmt(Math.abs(Xk.im), 2)}i`} label={`X[${k}]`} />
          <DemoStat value={fmt(magK, 3)} label={`|X[${k}]|`} />
          <DemoStat value={n * n} label="multiply-adds for all of X" />
          <DemoStat value={defect.toExponential(1)} label="largest entry of W·Wᴴ − N·I" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Input signal" options={INPUTS} value={kind} onValueChange={setKind} />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="N, the number of samples" value={n} min={2} max={16} onValueChange={setN} />
          <LabeledSlider label="row k" value={k} min={0} max={n - 1} onValueChange={setRow} tone="amber" />
          {kind === 'cosine' && <LabeledSlider label="cosine frequency m" value={mm} min={0} max={n - 1} onValueChange={setM} />}
        </div>
        <DemoNote>
          Each arrow in the grid is one entry of W, a power of e<sup>−2πi/N</sup>; click a row to follow it. The chain on the right is that row times x, term by term;
          the dashed green arrow is the sum, X[k]. W·Wᴴ = N·I says the rows are orthogonal, which is why the transform can be undone.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
