'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { schonhageBound, solveIncreasing } from '@/lib/fast-multiplication/exponent';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';

/**
 * Schönhage's τ-theorem on his own example: pieces of volume k·n and (k − 1)(n − 1), approximately for k·n + 1
 * products. Solve (kn)^τ + ((k − 1)(n − 1))^τ = kn + 1; then ω ≤ 3τ.
 */
export function TauTheorem() {
  const [k, setK] = useState(4);
  const [n, setN] = useState(4);
  const [v1, v2, R] = [k * n, (k - 1) * (n - 1), k * n + 1];
  const f = (t: number) => v1 ** t + v2 ** t;
  const tau = solveIncreasing((t) => f(t) - R, 0, 1);
  let best = { k: 2, n: 2, w: 3 };
  for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) {
    const w = schonhageBound(a, b);
    if (w < best.w) best = { k: a, n: b, w };
  }
  return (
    <DemoFrame>
      <Board>
        <Caption>
          The left side, (kn)<sup>τ</sup> + ((k − 1)(n − 1))<sup>τ</sup>, rises with τ. Where it meets the products available, kn + 1 = {R}, is τ; and ω ≤ 3τ.
        </Caption>
        <PixelSvg height={230} label={`Solving for tau: ${tau.toFixed(4)}`}>
          {(w, h) => {
            const b = { left: 44, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(2 / 3, 1, b.left, b.right);
            const y = linear(0, Math.max(R, f(1)) * 1.05, b.bottom, b.top);
            const ts = Array.from({ length: 101 }, (_, i) => 2 / 3 + (i / 100) / 3);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[2 / 3, 0.75, 5 / 6, 11 / 12, 1]} yTicks={[...new Set([0, Math.round(R / 2), R, Math.round(f(1))])]} formatX={(t) => `${(3 * t).toFixed(2)}`} xLabel="3τ, the bound on ω" yLabel="products" />
                <line x1={b.left} x2={b.right} y1={y(R)} y2={y(R)} stroke={INK.c} strokeDasharray="5 3" />
                <path d={pathThrough(ts.map((t) => [x(t), y(f(t))] as const))} fill="none" stroke={INK.product} strokeWidth={2.5} />
                {tau > 2 / 3 && <circle cx={x(tau)} cy={y(R)} r={6} fill={INK.picked} />}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.product, 'left side'], [INK.c, 'products available'], [INK.picked, 'the solution']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="k" value={k} min={2} max={12} onValueChange={setK} />
          <LabeledSlider label="n" value={n} min={2} max={12} onValueChange={setN} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={v1} label="volume of the column times row" />
          <DemoStat value={v2} label="volume of the dot product" />
          <DemoStat value={(3 * tau).toFixed(4)} label="bound on ω" tone="violet" />
        </div>
        <DemoCallout>
          {3 * tau < Math.log2(7)
            ? `ω ≤ ${(3 * tau).toFixed(4)}, better than Strassen’s 2.8074, from a construction where no single piece has any saving at all.`
            : `ω ≤ ${(3 * tau).toFixed(4)}: no better than Strassen here.`}{' '}
          The best choice is k = {best.k}, n = {best.n}, giving {best.w.toFixed(4)}.
        </DemoCallout>
        <DemoNote>
          Volume means the number of products the ordinary method needs: a column of k times a row of n needs kn, and a dot product of length (k − 1)(n − 1) needs (k − 1)(n − 1). Schönhage’s theorem says that if pieces of volumes V<sub>1</sub>, V<sub>2</sub>, … can be
          done together with R products, even approximately, then ω ≤ 3τ where V<sub>1</sub><sup>τ</sup> + V<sub>2</sub><sup>τ</sup> + … = R. His record of 2.522 in 1981 used a more elaborate example.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
