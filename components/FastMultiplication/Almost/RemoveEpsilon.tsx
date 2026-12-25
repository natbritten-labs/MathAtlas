'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { fraction, plus, showFraction, times, type Fraction } from '@/lib/fast-multiplication/numbers';
import { Axes, Board, Caption, Key, PixelSvg, count, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';

/** The two products at one value of ε, returned exactly: z₀ and z₁ as fractions. */
function atEps(x: number[], y: number[], e: Fraction) {
  const p = times(plus(fraction(x[0]), times(e, fraction(x[1]))), plus(fraction(y[0]), times(e, fraction(y[1]))));
  const q = fraction(x[0] * y[0]);
  const z1 = times(plus(p, times(fraction(-1), q)), fraction(e.d, e.n));
  return { z0: p, z1 };
}

/**
 * Remove ε exactly: run the two-product scheme at three values of ε, then combine the answers so every power of ε
 * cancels. Each output is a polynomial in ε of degree at most 2, so three values pin it down.
 */
export function RemoveEpsilon() {
  const [x0, setX0] = useState(3);
  const [x1, setX1] = useState(-2);
  const [y0, setY0] = useState(5);
  const [y1, setY1] = useState(4);
  const [N, setN] = useState(8);
  const x = [x0, x1];
  const y = [y0, y1];
  const points = [1, 2, 3].map((v) => fraction(v));
  const runs = points.map((e) => atEps(x, y, e));
  // Lagrange weights for the value at 0 from values at 1, 2, 3: 3, −3, 1.
  const weights = [3, -3, 1].map((w) => fraction(w));
  const combine = (key: 'z0' | 'z1') => runs.reduce((s, r, i) => plus(s, times(weights[i], r[key])), fraction(0));
  const z0 = combine('z0');
  const z1 = combine('z1');
  const ok = z0.n === BigInt(x0 * y0) && z0.d === BigInt(1) && z1.n === BigInt(x0 * y1 + x1 * y0) && z1.d === BigInt(1);
  const approx = (m: number) => (3 * m + 1) * 2 ** m;

  return (
    <DemoFrame>
      <Board>
        <Caption>The approximate answers at ε = 1, 2 and 3, worked out exactly. Each is a polynomial in ε; the weights 3, −3 and 1 pick out its value at ε = 0.</Caption>
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="py-1 pr-3 text-left font-normal">ε</th>
                <th className="py-1 pr-3 text-left font-normal">weight</th>
                <th className="py-1 pr-3 text-left font-normal">z<sub>0</sub> from two products</th>
                <th className="py-1 text-left font-normal">z<sub>1</sub> from two products</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r, i) => (
                <tr key={i} className="border-t" style={{ borderColor: INK.faint }}>
                  <td className="py-1 pr-3">{i + 1}</td>
                  <td className="py-1 pr-3">{showFraction(weights[i])}</td>
                  <td className="py-1 pr-3" style={{ color: INK.product }}>{showFraction(r.z0)}</td>
                  <td className="py-1" style={{ color: INK.product }}>{showFraction(r.z1)}</td>
                </tr>
              ))}
              <tr className="border-t" style={{ borderColor: INK.faint }}>
                <td className="py-1 pr-3" colSpan={2}>combined</td>
                <td className="py-1 pr-3" style={{ color: INK.c }}>{showFraction(z0)}</td>
                <td className="py-1" style={{ color: INK.c }}>{showFraction(z1)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Caption>Used once, this costs six products for a three-product job. Used on N copies of the job at once, the price of exactness grows only like N while the saving grows like a power:</Caption>
        <PixelSvg height={180} label="Products for N copies at once: three per copy against two per copy with the ε removed">
          {(w, h) => {
            const b = { left: 48, right: w - 12, top: 26, bottom: h - 34 };
            const xs = linear(1, 20, b.left, b.right);
            const ys = linear(0, 10, b.bottom, b.top);
            const range = Array.from({ length: 20 }, (_, i) => i + 1);
            return (
              <>
                <Axes box={b} x={xs} y={ys} xTicks={[1, 5, 10, 15, 20]} yTicks={[0, 2, 4, 6, 8, 10]} formatY={(v) => `10${'⁰¹²³⁴⁵⁶⁷⁸⁹'[v] ?? ''}`} xLabel="copies N" yLabel="products" />
                <path d={pathThrough(range.map((m) => [xs(m), ys(Math.log10(3 ** m))] as const))} fill="none" stroke={INK.wrong} strokeWidth={2} />
                <path d={pathThrough(range.map((m) => [xs(m), ys(Math.log10(approx(m)))] as const))} fill="none" stroke={INK.c} strokeWidth={2} />
                <line x1={xs(N)} x2={xs(N)} y1={b.top} y2={b.bottom} stroke={INK.picked} strokeDasharray="3 3" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.product, 'approximate answers'], [INK.c, 'exact, ε removed'], [INK.wrong, '3 products per copy'], [INK.picked, 'chosen N']]} />
      </Board>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <LabeledSlider label={<>x<sub>0</sub></>} aria-label="x 0" value={x0} min={-9} max={9} onValueChange={setX0} />
          <LabeledSlider label={<>x<sub>1</sub></>} aria-label="x 1" value={x1} min={-9} max={9} onValueChange={setX1} />
          <LabeledSlider label={<>y<sub>0</sub></>} aria-label="y 0" value={y0} min={-9} max={9} onValueChange={setY0} />
          <LabeledSlider label={<>y<sub>1</sub></>} aria-label="y 1" value={y1} min={-9} max={9} onValueChange={setY1} />
        </div>
        <LabeledSlider label="Copies N" value={N} min={1} max={20} onValueChange={setN} />
        <DemoCallout tone={ok ? 'emerald' : 'rose'}>
          {ok ? <>Exact: z<sub>0</sub> = {x0 * y0} and z<sub>1</sub> = {x0 * y1 + x1 * y0}, with no rounding anywhere.</> : 'Not exact.'} For {N} copies at once: {count(3 ** N)} products done one copy at a time, against at most {count(approx(N))} with the ε removed{' '}
          {approx(N) < 3 ** N ? '— already fewer.' : '— not yet fewer; the saving wins from N = 8.'}
        </DemoCallout>
        <DemoNote>
          For N copies the scheme’s products multiply out to 2<sup>N</sup>, and each answer becomes a polynomial in ε of degree at most 3N, so 3N + 1 values of ε are enough to remove it. This is why border rank, the fewest products in an
          approximate scheme, bounds ω just as rank does.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
