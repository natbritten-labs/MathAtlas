'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { cumulativeExplained, project, reconstruct } from '@/lib/machine-learning/pca';
import { LineChart, PixelImage } from '../shared/charts';
import { INK } from '../shared/palette';
import { digitPca } from './digitPca';

/**
 * Compress a digit to its first k principal coordinates and rebuild it. The chart shows the share
 * of the total variance the first k components keep; the stats give the reconstruction error for
 * this digit and averaged over all 800.
 */

/** The first example of each digit 0–9. */
const SHOWN = Array.from({ length: 10 }, (_, d) => DIGITS.findIndex((g) => g.label === d));

export function CompressionDemo() {
  const { p } = useMemo(digitPca, []);
  const [k, setK] = useState(5);
  const [which, setWhich] = useState(0);
  const digit = DIGITS[SHOWN[which]];
  const explained = useMemo(() => cumulativeExplained(p), [p]);
  const rebuilt = reconstruct(p, project(p, digit.pixels, k));
  const residual = rebuilt.map((v, i) => digit.pixels[i] - v);
  const err = residual.reduce((s, r) => s + r * r, 0) / 64;
  // Average squared error per pixel over all digits equals the discarded variance / 64 (times (n − 1)/n).
  const avgErr = ((1 - explained[k]) * p.variances.reduce((a, b) => a + b, 0) * (DIGITS.length - 1)) / DIGITS.length / 64;
  const k90 = explained.findIndex((e) => e >= 0.9);

  let callout: React.ReactNode;
  if (k === 0) callout = <>With no components the best guess for every digit is the mean digit, a smudge. All of the variance is lost.</>;
  else if (k >= 64) callout = <>All 64 components: the rebuild is exact, because the components are just a rotated set of axes for the 64 pixels.</>;
  else
    callout = (
      <>
        {k} number{k === 1 ? '' : 's'} instead of 64 keep{k === 1 ? 's' : ''} {(100 * explained[k]).toFixed(1)}% of the variance. {k < k90 ? `It takes ${k90} components to keep 90%.` : `90% is reached at ${k90} components.`}{' '}
        Most of what is discarded is small-scale variation in stroke thickness and position, which is why the rebuilt digit stays readable well before the error reaches zero.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="flex flex-wrap justify-center gap-4" style={{ fontSize: FONT.tick, color: INK.dim }}>
          <figure className="text-center">
            <PixelImage data={digit.pixels} width={8} height={8} size={96} label={`The original digit, a ${digit.label}`} />
            <figcaption>original</figcaption>
          </figure>
          <figure className="text-center">
            <PixelImage data={rebuilt.map((v) => Math.max(0, Math.min(1, v)))} width={8} height={8} size={96} label={`The digit rebuilt from ${k} principal components`} />
            <figcaption>from {k} numbers</figcaption>
          </figure>
          <figure className="text-center">
            <PixelImage data={residual} width={8} height={8} size={96} signed label="What the rebuild misses" />
            <figcaption>what is missed</figcaption>
          </figure>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Components kept, k" value={k} displayValue={String(k)} min={0} max={64} step={1} onValueChange={(v) => setK(Math.round(v))} />
        <OptionGroup<number> aria-label="Which digit" value={which} onValueChange={setWhich} options={SHOWN.map((_, d) => ({ value: d, label: String(d) }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${(100 * explained[k]).toFixed(1)}%`} label="variance kept" />
          <DemoStat value={err.toFixed(4)} label="this digit: mean squared pixel error" />
          <DemoStat value={avgErr.toFixed(4)} label="all 800: mean squared pixel error" />
        </div>
        <LineChart
          label="Share of the variance kept by the first k principal components"
          xLabel="components kept, k"
          yLabel="variance kept"
          xDomain={[0, 64]}
          yDomain={[0, 1]}
          vLines={[{ x: k, colour: INK.pick }]}
          formatY={(v) => `${Math.round(v * 100)}%`}
          series={[{ points: explained.map((e, i) => [i, e] as const), colour: INK.model }]}
        />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Pixel intensities run from 0 (white paper) to 1 (fully inked), drawn light on dark. In the right-hand image green marks ink the rebuild is missing and rose marks ink it
          added.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
