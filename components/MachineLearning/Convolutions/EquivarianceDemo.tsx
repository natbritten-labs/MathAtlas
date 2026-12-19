'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { applyDense, convolve, img, pad, randomDense, relativeDifference, shift, type Img } from '@/lib/machine-learning/cnn';
import { INK } from '../shared/palette';
import { ImageGrid } from './ImageGrid';

/**
 * Shift, then apply the layer; or apply the layer, then shift. For a convolution the two routes
 * give the same image (translation equivariance). For a dense layer with random weights they do not.
 */

const N = 16;
const EDGE = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
type Layer = 'conv' | 'dense';

export function EquivarianceDemo() {
  const [layer, setLayer] = useState<Layer>('conv');
  const [dx, setDx] = useState(3);
  const [dy, setDy] = useState(-2);
  const [digitIndex, setDigitIndex] = useState(0);
  const x = useMemo(() => pad(img(8, 8, DIGITS[[5, 11, 22][digitIndex]].pixels), N, N), [digitIndex]);
  const W = useMemo(() => randomDense(N * N, 3), []);
  const f = (v: Img) => (layer === 'conv' ? convolve(v, EDGE) : applyDense(W, v));
  const shifted = shift(x, dx, dy);
  const a = f(shifted);
  const fx = f(x);
  const b = shift(fx, dx, dy);
  const diff = relativeDifference(a, b);
  const scale = Math.max(1e-9, ...Array.from(a.data, Math.abs), ...Array.from(b.data, Math.abs));
  const [ref, width] = useWidth<HTMLDivElement>();
  const size = Math.max(90, Math.min(150, (width - 60) / 3));
  const label = layer === 'conv' ? 'convolve' : 'dense layer';
  const diffText = diff === 0 ? '0' : diff < 1e-3 ? diff.toExponential(0) : diff.toFixed(2);

  const callout =
    layer === 'conv' ? (
      dx === 0 && dy === 0 ? (
        <>No shift: both routes are the same computation. Move the sliders.</>
      ) : (
        <>
          Shift then convolve, or convolve then shift: the results match exactly (relative difference {diffText}). The same nine weights are applied at every
          position, so moving the input just moves the output. A feature detector learned in one place works everywhere.
        </>
      )
    ) : (
      <>
        A dense layer has a separate weight for every pair of input and output pixels, {(N * N * N * N).toLocaleString('en-US')} of them here. Shifting the input changes the
        output completely: relative difference {diffText}{dx === 0 && dy === 0 ? ', zero only because there is no shift' : ''}. Such a layer would have to learn
        to recognise a stroke separately at every position.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        {[
          { first: shifted, firstLabel: `shift by (${dx}, ${dy})`, second: a, secondLabel: `then ${label}` },
          { first: fx, firstLabel: label, second: b, secondLabel: `then shift by (${dx}, ${dy})` },
        ].map((row, r) => (
          <div key={r} className="flex items-center justify-center gap-2">
            <figure className="text-center">
              <ImageGrid image={x} size={size} label="The input digit" />
              <figcaption>input</figcaption>
            </figure>
            <span aria-hidden>→</span>
            <figure className="text-center">
              <ImageGrid image={row.first} size={size} signed={r === 1} scale={scale} label={row.firstLabel} />
              <figcaption>{row.firstLabel}</figcaption>
            </figure>
            <span aria-hidden>→</span>
            <figure className="text-center">
              <ImageGrid image={row.second} size={size} signed scale={scale} label={row.secondLabel} />
              <figcaption>{row.secondLabel}</figcaption>
            </figure>
          </div>
        ))}
      </div>
      <DemoControls>
        <OptionGroup<Layer>
          aria-label="Layer"
          value={layer}
          onValueChange={setLayer}
          options={[
            { value: 'conv', label: 'Convolution (9 weights)' },
            { value: 'dense', label: 'Dense layer (65,536 weights)' },
          ]}
        />
        <OptionGroup<number>
          aria-label="Digit"
          value={digitIndex}
          onValueChange={setDigitIndex}
          options={[0, 1, 2].map((i) => ({ value: i, label: `Digit ${DIGITS[[5, 11, 22][i]].label}` }))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Shift right" value={dx} displayValue={String(dx)} min={-4} max={4} step={1} onValueChange={(v) => setDx(Math.round(v))} />
          <LabeledSlider label="Shift down" value={dy} displayValue={String(dy)} min={-4} max={4} step={1} onValueChange={(v) => setDy(Math.round(v))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={diffText} label="relative difference between the two routes" />
          <DemoStat value={layer === 'conv' ? '9' : '65,536'} label="weights in the layer" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Relative difference |A − B| / |B|, with A the top-right image and B the bottom-right one. The 8 × 8 digit sits in a blank 16 × 16 frame, so shifts of up to 4 pixels never push it off
          the edge.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
