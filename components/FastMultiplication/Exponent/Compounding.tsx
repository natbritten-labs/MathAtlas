'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { Board, Caption, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Best known product counts for s × s matrices, with the numbers they work for. */
const KNOWN: Record<number, { r: number; note: string }[]> = {
  2: [{ r: 7, note: 'Strassen, any numbers' }],
  3: [{ r: 23, note: 'Laderman, any numbers' }],
  4: [{ r: 49, note: 'Strassen twice, any numbers' }, { r: 48, note: 'complex numbers, AlphaEvolve; fractions, Dumas, Pernet and Sedoglavic' }, { r: 47, note: 'modulo 2, AlphaTensor' }],
  5: [{ r: 93, note: 'Moosbauer and Poole, any numbers' }],
  6: [{ r: 153, note: 'Moosbauer and Poole, any numbers' }],
};

/** How few products an s × s scheme needs to beat a given exponent, against the best known. */
export function Compounding() {
  const [target, setTarget] = useState(2807);
  const omega = target / 1000;
  return (
    <DemoFrame>
      <Board>
        <Caption>For each size s, the most products an s × s scheme may use to reach the chosen exponent: r must be below s<sup>ω</sup>. Dots are the best schemes known.</Caption>
        <PixelSvg height={260} label="Products allowed against products known, for s from 2 to 6">
          {(w, h) => {
            const b = { left: 44, right: w - 12, top: 20, bottom: h - 30 };
            const x = linear(1.5, 6.5, b.left, b.right);
            const y = linear(0, 1, b.bottom, b.top);
            return [2, 3, 4, 5, 6].map((s) => {
              const full = s ** 3;
              const allowed = Math.ceil(s ** omega) - 1;
              return (
                <g key={s}>
                  <rect x={x(s) - 16} y={y(1)} width={32} height={y(0) - y(1)} fill={INK.panel} />
                  <rect x={x(s) - 16} y={y(allowed / full)} width={32} height={y(0) - y(allowed / full)} fill={`${INK.c}55`} />
                  <text x={x(s)} y={y(allowed / full) + 16} fontSize={11} textAnchor="middle" fill={INK.text}>{allowed}</text>
                  {KNOWN[s].map((k, i) => (
                    <g key={i}>
                      <circle cx={x(s) + (i - (KNOWN[s].length - 1) / 2) * 12} cy={y(k.r / full)} r={5} fill={k.r <= allowed ? INK.c : INK.wrong} stroke="#0a0a1a" />
                    </g>
                  ))}
                  <text x={x(s)} y={b.bottom + 18} fontSize={12} textAnchor="middle" fill={INK.text}>{s} × {s}</text>
                </g>
              );
            });
          }}
        </PixelSvg>
        <Key items={[[`${INK.c}55`, 'products allowed'], [INK.c, 'a known scheme that reaches the exponent'], [INK.wrong, 'a known scheme that does not']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Exponent to beat" value={target} min={2250} max={3000} step={1} displayValue={omega.toFixed(3)} onValueChange={setTarget} />
        <DemoCallout>
          {omega >= 2.807 && omega < 2.808
            ? 'To beat Strassen with one square scheme you need fewer than s^2.807 products: 21 for 3 × 3, 48 for 4 × 4, 91 for 5 × 5. Laderman’s 23 and the 93 for 5 × 5 fall short. Only 4 × 4 schemes, with fractions, complex numbers or arithmetic modulo 2, have beaten Strassen this way.'
            : omega < 2.6
              ? `Even 6 × 6 matrices would need at most ${Math.ceil(6 ** omega) - 1} products to reach ${omega.toFixed(3)}. Nobody expects small schemes to get near this: every bound below 2.5 came from other methods, using enormous constructions.`
              : `For ${omega.toFixed(3)}: at most ${[2, 3, 4, 5, 6].map((s) => Math.ceil(s ** omega) - 1).join(', ')} products for sizes 2 to 6.`}
        </DemoCallout>
        <DemoNote>Counts are the fewest known for square schemes, as of December 2026. Rectangular schemes give bounds too, through the symmetries of the tensor.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
