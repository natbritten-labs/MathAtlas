'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { PlaneView, Legend } from '../shared/PlaneView';
import { PixelImage } from '../shared/charts';
import { DIGIT_HEX, INK } from '../shared/palette';
import { digitPca } from './digitPca';

/**
 * PCA of 800 handwritten digits (8 × 8 pixels, so 64 numbers each). Top: the mean digit and the
 * first eight principal components drawn as images (green positive, rose negative). Below: every
 * digit placed by two of its principal coordinates. Tap a dot to see the digit.
 */

type Pair = 0 | 1 | 2;
const PAIRS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
];

export function EigendigitsDemo() {
  const { p, coords } = useMemo(digitPca, []);
  const [pair, setPair] = useState<Pair>(0);
  const [picked, setPicked] = useState(0);
  const [i, j] = PAIRS[pair];
  const xs = coords.map((c) => c[i]);
  const ys = coords.map((c) => c[j]);
  const pad = 0.3;
  const domain = { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad };
  const total = p.variances.reduce((a, b) => a + b, 0);
  const share = (k: number) => `${((100 * p.variances[k]) / total).toFixed(1)}%`;

  // Which pair of digit classes sits furthest apart in this view, measured in pooled standard deviations?
  const verdict = useMemo(() => {
    const stats = Array.from({ length: 10 }, (_, d) => {
      const idx = DIGITS.flatMap((g, n) => (g.label === d ? [n] : []));
      const cx = idx.reduce((s, n) => s + coords[n][i], 0) / idx.length;
      const cy = idx.reduce((s, n) => s + coords[n][j], 0) / idx.length;
      const sd = Math.sqrt(idx.reduce((s, n) => s + (coords[n][i] - cx) ** 2 + (coords[n][j] - cy) ** 2, 0) / idx.length);
      return { cx, cy, sd };
    });
    let far = { a: 0, b: 1, d: -1 };
    let near = { a: 0, b: 1, d: Infinity };
    for (let a = 0; a < 10; a++)
      for (let b = a + 1; b < 10; b++) {
        const d = Math.hypot(stats[a].cx - stats[b].cx, stats[a].cy - stats[b].cy) / ((stats[a].sd + stats[b].sd) / 2);
        if (d > far.d) far = { a, b, d };
        if (d < near.d) near = { a, b, d };
      }
    return { far, near };
  }, [coords, i, j]);

  const nearest = (x: number, y: number) => {
    let best = 0;
    let bd = Infinity;
    coords.forEach((c, n) => {
      const d = (c[i] - x) ** 2 + (c[j] - y) ** 2;
      if (d < bd) [best, bd] = [n, d];
    });
    return best;
  };
  const pick = DIGITS[picked];

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="flex flex-wrap justify-center gap-2" style={{ fontSize: FONT.tick, color: INK.dim }}>
          <figure className="text-center">
            <PixelImage data={p.mean} width={8} height={8} size={52} label="The mean digit" />
            <figcaption>mean</figcaption>
          </figure>
          {p.components.slice(0, 8).map((c, k) => (
            <figure key={k} className="text-center">
              <PixelImage data={c} width={8} height={8} size={52} signed label={`Principal component ${k + 1}`} />
              <figcaption style={{ color: k === i || k === j ? INK.pick : undefined }}>
                PC{k + 1} · {share(k)}
              </figcaption>
            </figure>
          ))}
        </div>
        <PlaneView
          domain={domain}
          axes={false}
          label={`Each of 800 digits placed by principal components ${i + 1} and ${j + 1}, coloured by digit`}
          points={[
            ...coords.map((c, n) => ({ x: c[i], y: c[j], fill: DIGIT_HEX[DIGITS[n].label], r: 2.6 })),
            { x: coords[picked][i], y: coords[picked][j], fill: DIGIT_HEX[pick.label], r: 5, ring: INK.pick },
          ]}
          onTap={(x, y) => setPicked(nearest(x, y))}
        >
          {({ size }) => (
            <g fontSize={FONT.tick} fill={INK.dim}>
              <text x={size - 6} y={size - 6} textAnchor="end">
                PC{i + 1} →
              </text>
              <text x={6} y={14}>
                ↑ PC{j + 1}
              </text>
            </g>
          )}
        </PlaneView>
        <Legend items={DIGIT_HEX.map((c, d) => ({ colour: c, label: String(d) }))} />
      </div>
      <DemoControls>
        <OptionGroup<Pair>
          aria-label="Which components to plot"
          value={pair}
          onValueChange={setPair}
          options={[
            { value: 0, label: 'PC1 and PC2' },
            { value: 1, label: 'PC2 and PC3' },
            { value: 2, label: 'PC3 and PC4' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <PixelImage data={pick.pixels} width={8} height={8} size={64} label={`The selected digit, a ${pick.label}`} />
          <div className="text-sm" style={{ color: INK.text }}>
            Selected: a <strong>{pick.label}</strong>, at PC{i + 1} = {coords[picked][i].toFixed(2)}, PC{j + 1} = {coords[picked][j].toFixed(2)}.
          </div>
          <div className="ml-auto flex gap-2">
            <ActionButton onClick={() => setPicked((n) => (n + DIGITS.length - 1) % DIGITS.length)}>Previous</ActionButton>
            <ActionButton onClick={() => setPicked((n) => (n + 1) % DIGITS.length)}>Next</ActionButton>
          </div>
        </div>
        <DemoCallout>
          Two numbers per digit instead of 64, and the classes already form clumps, though PCA never saw a label. In this view the {verdict.far.a}s and {verdict.far.b}s are
          furthest apart ({verdict.far.d.toFixed(1)} typical spreads), while {verdict.near.a}s and {verdict.near.b}s overlap most ({verdict.near.d.toFixed(1)}). These two
          components carry {share(i)} and {share(j)} of the variance.
        </DemoCallout>
        <DemoNote>
          Tap a dot to see its digit. Data: 800 digits from the UCI Optical Recognition of Handwritten Digits dataset (Alpaydin and Kaynak, 1998), CC BY 4.0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
