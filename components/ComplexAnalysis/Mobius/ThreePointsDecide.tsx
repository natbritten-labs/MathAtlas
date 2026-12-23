'use client';

import React, { useMemo, useState } from 'react';
import { cx, formatComplex, formatReal, ONE, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { applyMobius, circleThrough, crossRatio, inverseMobius, throughThree, withCrossRatio, type Point } from '@/lib/complex/mobius';
import { ActionButton, circlePath, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, Legend, PortraitKey, tidyZero, TwoSides, within } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane, type Handle, type Pen } from '../shared/Plane';
import { drawAll, gridLines, imageOf, wholeLine } from './curves';

/** Three points and their images fix a Möbius map; circles go to circles; the cross-ratio does not change. */

type Triple = readonly [Complex, Complex, Complex];
const FROM: Triple = [cx(-1, -0.6), cx(0.2, 1.1), cx(1.3, -0.4)];
const TO: Triple = [cx(-1.4, 0.3), cx(0.4, -1), cx(1.2, 0.9)];
const VIEW = { re: 0, im: 0, half: 2.6 };
const GRID = gridLines(3, 0.5);
const COLOURS = [INK.input, INK.output, INK.exact];
const PAINT = formula('(a*z+b)/(c*z+d)', ['a', 'b', 'c', 'd']);
const PLAIN = [ONE, ZERO, ZERO, ONE];

function drawCircle(pen: Pen, [p, q, r]: Triple) {
  const c = circleThrough(p, q, r);
  if ('radius' in c && c.radius < 200) pen.line(circlePath(c.centre, c.radius, 720), INK.path, { width: 2.5, closed: true, halo: true });
  else pen.line(wholeLine(p, 'radius' in c ? cx(q.re - p.re, q.im - p.im) : c.direction), INK.path, { width: 2.5, halo: true });
}

export function ThreePointsDecide() {
  const [from, setFrom] = useState<Triple>(FROM);
  const [to, setTo] = useState<Triple>(TO);
  const [along, setAlong] = useState(60);
  const [off, setOff] = useState(0);
  const m = useMemo(() => throughThree(from, to), [from, to]);
  const images = useMemo(() => (m ? GRID.map((c) => imageOf(m, c)) : []), [m]);
  // a point placed by its cross-ratio with the three: real means on their circle
  const target = cx(Math.tan((along * Math.PI) / 360), off);
  const finite = (p: Point | null) => (p && p !== 'infinity' ? tidyZero(p, 1e-9) : null);
  const z = m ? finite(withCrossRatio(target, ...from)) : null;
  const image = m && z ? finite(applyMobius(m, z)) : null;
  const back = m ? inverseMobius(m) : null;
  const handles = (t: Triple, set: (t: Triple) => void, names: readonly string[]): Handle[] =>
    t.map((point, k) => ({ id: names[k], label: `point ${names[k]}`, z: point, colour: COLOURS[k], tag: names[k], onMove: (v: Complex) => set(t.map((old, j) => (j === k ? within(v, 2.5) : old)) as unknown as Triple) }));
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={VIEW} paint={PAINT} params={PLAIN} label="The plane before the map" caption="Before. Drag the three points" handles={handles(from, setFrom, ['p', 'q', 'r'])} overlay={(pen) => {
          drawAll(pen, GRID, 'rgba(10,10,26,0.45)');
          drawCircle(pen, from);
          if (z) pen.dot(z, INK.white, 6);
        }} />
        <Plane view={VIEW} paint={back ? PAINT : undefined} params={back ? [back.a, back.b, back.c, back.d] : undefined} label="The plane after the map" caption="After. Drag where they should go" handles={handles(to, setTo, ['P', 'Q', 'R'])} overlay={(pen) => {
          drawAll(pen, images, 'rgba(10,10,26,0.6)', 1.2);
          drawCircle(pen, to);
          if (image) pen.dot(image, INK.white, 6);
        }} />
      </div>
      <DemoControls>
        <LabeledSlider label="move the white point along the circle" value={along} min={-175} max={175} displayValue={`${along}°`} onValueChange={setAlong} />
        <LabeledSlider label="move it off the circle" value={off} min={-1} max={1} step={0.05} displayValue={formatReal(off)} onValueChange={setOff} />
        <ActionButton onClick={() => {
          setFrom(FROM);
          setTo(TO);
        }}>Put the points back</ActionButton>
        <Legend items={[[INK.path, 'the circle through the three points'], [INK.white, 'z, and where the map sends it'], ['#475569', 'square grid, and its image']]} />
        <TwoSides left={z ? finite(crossRatio(z, ...from)) : null} right={image ? finite(crossRatio(image, ...to)) : null} leftLabel="cross-ratio of z with p, q, r" rightLabel="cross-ratio of its image with P, Q, R" />
        <DemoCallout tone={m ? undefined : 'rose'}>
          {!m
            ? 'Two of the points coincide. The three have to be different, before and after.'
            : off === 0
              ? 'The white point is on the circle, its image is on the image circle, and their cross-ratio is a real number.'
              : 'Off the circle the cross-ratio is not real. The two sides still agree: the map keeps every cross-ratio.'}
        </DemoCallout>
        {m && <DemoNote>The map is z ↦ (az + b)/(cz + d), here with {(['a', 'b', 'c', 'd'] as const).map((k) => `${k} = ${formatComplex(m[k], 2)}`).join(', ')}. Multiplying all four by the same number gives the same map.</DemoNote>}
        <PortraitKey />
      </DemoControls>
    </DemoFrame>
  );
}
