'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, superscript } from '@/components/CollatzConjecture/shared/chart';
import { nextPowerOfTwo, fft, ifft } from '@/lib/fourier/fft';
import { evaluateAt } from '@/lib/algorithms/core/multiply';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { TextField } from '../shared/TextField';
import { useStepper } from '../shared/useStepper';

const MAX_TERMS = 8;

function parseCoeffs(text: string): { value: number[] } | { error: string } {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  if (!parts.length) return { error: 'enter coefficients, lowest power first' };
  if (parts.length > MAX_TERMS) return { error: `use at most ${MAX_TERMS} coefficients` };
  const value: number[] = [];
  for (const p of parts) {
    if (!/^-?\d+$/.test(p)) return { error: 'use whole numbers, separated by commas' };
    const v = Number(p);
    if (Math.abs(v) > 99) return { error: 'keep each coefficient between −99 and 99' };
    value.push(v);
  }
  return { value };
}

const num = (v: number) => {
  const r = Math.abs(v) < 0.005 ? 0 : v;
  return (Number.isInteger(Math.round(r * 100) / 100) ? Math.round(r).toString() : r.toFixed(2)).replace('-', '−');
};
const cx = (re: number, im: number) => (Math.abs(im) < 0.005 ? num(re) : Math.abs(re) < 0.005 ? `${num(im)}i` : `${num(re)} ${im < 0 ? '−' : '+'} ${num(Math.abs(im))}i`);
const poly = (c: readonly number[]) =>
  c
    .map((v, k) => (v === 0 ? '' : `${v < 0 ? '−' : '+'} ${Math.abs(v) === 1 && k > 0 ? '' : Math.abs(v)}${k === 0 ? '' : k === 1 ? 'x' : `x${superscript(k)}`}`))
    .filter(Boolean)
    .join(' ')
    .replace(/^\+ /, '')
    .replace(/^− /, '−') || '0';

/**
 * Multiplying polynomials through their values. Evaluate A and B at the n-th roots of unity, multiply
 * the values pointwise, and interpolate back to the coefficients of A·B. The roots are chosen so
 * that squaring them gives the (n/2)-th roots, which is what lets the FFT split the work in half.
 */
export function RootsOfUnityDemo() {
  const [aText, setAText] = useState('1, 2, 3');
  const [bText, setBText] = useState('4, 0, -1, 2');
  const [squares, setSquares] = useState(false);
  const pa = parseCoeffs(aText);
  const pb = parseCoeffs(bText);
  const a = 'value' in pa ? pa.value : [0];
  const b = 'value' in pb ? pb.value : [0];
  const key = `${a.join(',')}|${b.join(',')}`;
  const work = useMemo(() => {
    const [a, b] = key.split('|').map((part) => part.split(',').map(Number));
    const n = Math.max(4, nextPowerOfTwo(a.length + b.length - 1));
    const roots = Array.from({ length: n }, (_, k) => [Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n)] as [number, number]);
    // Values at ω^k with ω = e^(2πi/n), by Horner's rule; the FFT below computes the same numbers.
    const va = roots.map(([re, im]) => evaluateAt(a, re, im));
    const vb = roots.map(([re, im]) => evaluateAt(b, re, im));
    const vc = va.map(([ar, ai], k) => [ar * vb[k][0] - ai * vb[k][1], ar * vb[k][1] + ai * vb[k][0]] as [number, number]);
    // Interpolate: the inverse transform of the values at ω^k. lib/fourier's forward transform uses
    // e^(−2πi/n), so values at ω^k sit in its bin (n − k) mod n.
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    vc.forEach(([r, i], k) => {
      re[(n - k) % n] = r;
      im[(n - k) % n] = i;
    });
    const back = ifft(re, im);
    const c = Array.from(back.re.slice(0, a.length + b.length - 1), (v) => Math.round(v));
    const direct = new Array<number>(a.length + b.length - 1).fill(0);
    a.forEach((x, i) => b.forEach((y, j) => (direct[i + j] += x * y)));
    const check = fft(Array.from({ length: n }, (_, i) => a[i] ?? 0));
    const fftAgrees = va.every(([r, i], k) => Math.abs(r - check.re[(n - k) % n]) < 1e-9 && Math.abs(i - check.im[(n - k) % n]) < 1e-9);
    return { n, roots, va, vb, vc, c, direct, fftAgrees };
  }, [key]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, 3, work, 1);
  const stage = stepper.step;
  const { n, roots } = work;

  let callout: string;
  if (stage === 0)
    callout = `A has ${a.length} coefficients and B has ${b.length}, so A·B has ${a.length + b.length - 1}, and is fixed by its values at ${a.length + b.length - 1} points. The method uses ${n} points, the ${n}th roots of unity on the circle. Press Step.`;
  else if (stage === 1) callout = `Step 1: evaluate A and B at each root. Done one point at a time this costs about n² operations; the FFT gets all ${n} values in about n log n.`;
  else if (stage === 2) callout = `Step 2: multiply the values point by point: (A·B)(ω) = A(ω)·B(ω). Only ${n} multiplications.`;
  else
    callout = `Step 3: interpolate, turning ${n} values back into coefficients with the inverse transform, again in n log n. The result, ${poly(work.c)}, ${work.c.every((v, i) => v === work.direct[i]) ? 'matches multiplying out term by term' : 'does not match the direct product'}.`;
  if (squares) callout = `Squaring the ${n} roots of unity gives only ${n / 2} different points, the ${n / 2}th roots, each hit twice. So A(x) = E(x²) + x·O(x²), with E and O made of the even and odd coefficients, needs E and O at only ${n / 2} points: two half-size problems, and the recursion gives n log n.`;

  const rows = Array.from({ length: n }, (_, k) => k);
  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-2" style={{ background: INK.background }}>
        <div className="font-mono text-xs" style={{ color: INK.text }}>
          <div>
            <span style={{ color: INK.item }}>A(x)</span> = {poly(a)}
          </div>
          <div>
            <span style={{ color: INK.data }}>B(x)</span> = {poly(b)}
          </div>
          <div>
            <span style={{ color: INK.done }}>A·B</span> = {stage >= 3 ? poly(work.c) : '?'}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,220px)_1fr]">
          <PixelSvg height={(w) => Math.min(220, w)} label={`The ${n}th roots of unity${squares ? ' and their squares' : ''}`}>
            {(w, h) => {
              const R = Math.min(w, h) / 2 - 22;
              const ox = w / 2;
              const oy = h / 2;
              const P = (re: number, im: number) => [ox + R * re, oy - R * im] as const;
              return (
                <g>
                  <circle cx={ox} cy={oy} r={R} fill="none" stroke={INK.grid} />
                  <line x1={ox - R - 8} x2={ox + R + 8} y1={oy} y2={oy} stroke={INK.grid} />
                  <line y1={oy - R - 8} y2={oy + R + 8} x1={ox} x2={ox} stroke={INK.grid} />
                  {squares &&
                    roots.map(([re, im], k) => {
                      const [x1, y1] = P(re, im);
                      const [x2, y2] = P(roots[(2 * k) % n][0], roots[(2 * k) % n][1]);
                      return <line key={`s${k}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.moving} strokeOpacity={0.6} />;
                    })}
                  {roots.map(([re, im], k) => {
                    const [x, y] = P(re, im);
                    const isSquare = squares && k % 2 === 0;
                    const lx = ox + (R + 13) * re;
                    const ly = oy - (R + 13) * im;
                    return (
                      <g key={k}>
                        <circle cx={x} cy={y} r={isSquare ? 6 : 4} fill={isSquare ? INK.moving : INK.special} />
                        {n <= 8 && (
                          <text x={lx} y={ly + 4} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                            {k === 0 ? '1' : k === 1 ? 'ω' : `ω${superscript(k)}`}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            }}
          </PixelSvg>
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-[11px] tabular-nums" style={{ color: INK.text }}>
              <thead>
                <tr style={{ color: INK.dim }}>
                  <th className="px-1 text-left font-normal">point</th>
                  <th className="px-1 text-right font-normal" style={{ color: INK.item }}>
                    A
                  </th>
                  <th className="px-1 text-right font-normal" style={{ color: INK.data }}>
                    B
                  </th>
                  <th className="px-1 text-right font-normal" style={{ color: INK.done }}>
                    A·B
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((k) => (
                  <tr key={k}>
                    <td className="px-1">{k === 0 ? '1' : k === 1 ? 'ω' : `ω${superscript(k)}`}</td>
                    <td className="whitespace-nowrap px-1 text-right">{stage >= 1 ? cx(...work.va[k]) : ''}</td>
                    <td className="whitespace-nowrap px-1 text-right">{stage >= 1 ? cx(...work.vb[k]) : ''}</td>
                    <td className="whitespace-nowrap px-1 text-right">{stage >= 2 ? cx(...work.vc[k]) : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="A: coefficients, constant first" value={aText} onChange={setAText} error={'error' in pa ? pa.error : null} />
          <TextField label="B: coefficients, constant first" value={bText} onChange={setBText} error={'error' in pb ? pb.error : null} />
        </div>
        <StepControls stepper={stepper} label="steps" showSpeed={false} />
        <ToggleButton pressed={squares} onPressedChange={setSquares}>
          Square every root
        </ToggleButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label="points used" />
          <DemoStat value={a.length + b.length - 1} label="points needed" />
          <DemoStat value={work.fftAgrees ? 'yes' : 'no'} label="FFT gives the same values?" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>ω = e<sup>2πi/n</sup>, a rotation by one nth of a turn; its powers are the violet points. Values are rounded to two decimals. Orange lines join each root to its square.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
