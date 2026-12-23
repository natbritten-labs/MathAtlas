'use client';

import React, { useState } from 'react';
import { abs, arg, cx, formatComplex, formatReal, isFinite2 } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { phaseCss } from '@/lib/complex/portrait';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, Legend, PortraitKey, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';
import { usePalette } from '../shared/usePalette';

/** A point on the portrait of f, and beside it the arrow f(z) that decides its colour. */

const IDENTITY = formula('z');
const VIEW = { re: 0, im: 0, half: 2.5 };
const PRESETS = [
  { label: 'z', value: 'z' },
  { label: 'z²', value: 'z^2' },
  { label: '1/z', value: '1/z' },
  { label: 'z² − 1', value: 'z^2 - 1' },
  { label: 'eᶻ', value: 'exp(z)' },
];

const WAYS = ['right', 'up and right', 'straight up', 'up and left', 'left', 'down and left', 'straight down', 'down and right'];

export function ReadAPortrait() {
  const [f, setF] = useFormula('z^2 - 1');
  const [z, setZ] = useState(cx(1.3, 0.9));
  const palette = usePalette();
  const w = f.at(z.re, z.im);
  const ok = isFinite2(w);
  const size = abs(w);
  const out = ok ? Math.max(1.6, Math.min(1e4, 1.3 * size)) : 2.5;
  const way = ok ? WAYS[((Math.round((4 * arg(w)) / Math.PI) % 8) + 8) % 8] : '';
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={VIEW} paint={f} label={`Phase portrait of ${f.text}`} caption="Where you stand: z" handles={[{ id: 'z', label: 'The input z', z, onMove: setZ, tag: 'z', colour: ok ? phaseCss(arg(w), palette) : '#fff' }]} />
        <Plane
          view={{ re: 0, im: 0, half: out }}
          paint={IDENTITY}
          label="The output plane, coloured by direction"
          caption="What f gives there: f(z)"
          overlay={(pen) => {
            if (!ok) return;
            pen.arrow(cx(0), w, INK.background, 5);
            pen.arrow(cx(0), w, INK.white, 2);
            pen.text(w, 'f(z)', INK.white);
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <PortraitKey />
        <Legend items={[[INK.white, 'the arrow f(z), drawn over the colours of the directions']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={formatComplex(z)} label="z" />
          <DemoStat value={ok ? formatComplex(w) : 'undefined'} label="f(z)" />
          <DemoStat value={ok ? formatReal(size) : '–'} label="|f(z)|" />
        </div>
        <DemoCallout>
          {!ok
            ? 'f has no value here, or one too large to write down. Move the point a little.'
            : size < 0.12
              ? 'The arrow has shrunk almost to nothing: you are standing next to a zero. Go round it, and the arrow swings through every direction, which is why all the colours meet there.'
              : size > 40
                ? `The arrow is ${formatReal(size, 0)} long. Near a pole the picture on the left fades to white.`
                : `f(z) points ${way}. Find that direction in the right-hand picture and you have the colour of the point under your finger on the left.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
