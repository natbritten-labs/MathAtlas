'use client';

import React, { useState } from 'react';
import { abs, add, arg, conj, cx, formatReal, isFinite2, mul, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { localMap } from '@/lib/complex/fields';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, LabeledSlider, Legend, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** A small shape and its image, against the shape turned and stretched by f′(z). */

const VIEW = { re: 0, im: 0, half: 2.2 };
const PRESETS = [
  { label: 'z²', value: 'z^2' },
  { label: 'eᶻ', value: 'exp(z)' },
  { label: '1/z', value: '1/z' },
  { label: 'sin z', value: 'sin(z)' },
  { label: 'conj(z)', value: 'conj(z)' },
  { label: 'z + 0.4 conj(z)', value: 'z + 0.4*conj(z)' },
];
/** The letter F, which has no symmetry. */
const CORNERS: [number, number][] = [[-0.55, -1], [-0.2, -1], [-0.2, -0.15], [0.45, -0.15], [0.45, 0.2], [-0.2, 0.2], [-0.2, 0.65], [0.7, 0.65], [0.7, 1], [-0.55, 1]];
const SHAPE: Complex[] = CORNERS.flatMap(([x, y], k) => {
  const [u, v] = CORNERS[(k + 1) % CORNERS.length];
  return Array.from({ length: 8 }, (_, j) => cx(x + ((u - x) * j) / 8, y + ((v - y) * j) / 8));
});

export function SmallShapes() {
  const [f, setF] = useFormula('z^2');
  const [z, setZ] = useState(cx(1, 0.6));
  const [size, setSize] = useState(0.5);
  const w = f.at(z.re, z.im);
  const { a, b } = localMap(f.at, z);
  const shape = SHAPE.map((p) => add(z, scale(p, size)));
  const image = shape.map((p) => f.at(p.re, p.im));
  const guess = shape.map((p) => {
    const h = sub(p, z);
    return add(w, add(mul(a, h), mul(b, conj(h))));
  });
  const ok = isFinite2(w) && isFinite2(a) && isFinite2(b) && abs(w) < 1e6;
  const good = ok ? image.filter((p) => isFinite2(p) && abs(sub(p, w)) < 1e4) : [];
  const turnOnly = abs(b) < 1e-4 * Math.max(1e-3, abs(a));
  const flat = ok && abs(a) + abs(b) < 0.05;
  const far = Math.max(1e-6, ...good.map((p) => abs(sub(p, w))), ...(ok ? guess.map((p) => abs(sub(p, w))) : []));
  const error = ok && good.length === image.length ? Math.max(...image.map((p, k) => abs(sub(p, guess[k])))) / far : NaN;
  const flipped = abs(b) > abs(a);
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane
          view={VIEW}
          label="The shape at z"
          caption="A letter F, standing at z"
          handles={[{ id: 'z', label: 'The point z', z, onMove: setZ, tag: 'z' }]}
          overlay={(pen) => pen.line(shape, INK.input, { closed: true, fill: 'rgba(251, 146, 60, 0.35)' })}
        />
        <Plane
          view={{ re: ok ? w.re : 0, im: ok ? w.im : 0, half: Math.max(1.25 * far, 1e-9) }}
          label="The image of the shape"
          caption="Its image, seen through a lens centred on f(z)"
          overlay={(pen) => {
            if (!ok) return;
            pen.line(image, INK.output, { closed: true, fill: 'rgba(56, 189, 248, 0.25)' });
            pen.line(guess, INK.exact, { closed: true, width: 1.8, dash: [5, 4] });
            pen.dot(w, INK.output, 4);
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <LabeledSlider label="size of the letter" value={size} min={0.02} max={0.8} step={0.02} displayValue={formatReal(size)} onValueChange={setSize} />
        <Legend items={[[INK.input, 'the letter'], [INK.output, 'its true image'], [INK.exact, turnOnly ? 'the letter multiplied by f′(z)' : 'the best straight-line approximation']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={!ok ? '–' : turnOnly ? `× ${formatReal(abs(a))}` : `${formatReal(Math.abs(abs(a) - abs(b)))} to ${formatReal(abs(a) + abs(b))}`} label="stretch" />
          <DemoStat value={!ok || flat || !turnOnly ? '–' : `${formatReal((arg(a) * 180) / Math.PI, 0)}°`} label="turn" />
          <DemoStat value={Number.isFinite(error) ? `${formatReal(100 * error, 1)}%` : '–'} label="largest error of the green outline" />
        </div>
        <DemoCallout tone={ok && !turnOnly && !flat ? 'rose' : undefined}>
          {!ok
            ? 'f has no value here. Move z.'
            : flat
              ? 'f′ is zero or nearly so, and the green outline shrinks to a point. Here f does not act like a turn and a stretch: angles at the point are multiplied instead.'
              : !turnOnly
                ? flipped
                  ? 'The letter comes out as its mirror image. Multiplying by a complex number can turn and stretch but never reflect, so no f′(z) can do this.'
                  : 'The letter is stretched more in one direction than another. No multiplication does that, so there is no complex derivative here.'
                : error > 0.15
                  ? 'The image is bent: the letter is large enough to feel f′ change across it. Make it smaller.'
                  : 'Small enough, and the image is the letter turned and stretched, hardly bent at all. The derivative is that one complex number.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
