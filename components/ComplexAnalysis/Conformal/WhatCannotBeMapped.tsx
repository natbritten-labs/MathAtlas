'use client';

import React, { useState } from 'react';
import { abs, cx, formatReal, polar, scale, TAU, type Complex } from '@/lib/complex/arithmetic';
import { circlePath, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, Legend, OptionGroup } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane, type Pen } from '../shared/Plane';

/** Two rings match only if their radii are in the same ratio, and the whole plane does not fit in a disc. */

type Mode = 'rings' | 'plane';

export function WhatCannotBeMapped() {
  const [mode, setMode] = useState<Mode>('rings');
  const [from, setFrom] = useState(2);
  const [to, setTo] = useState(3);
  const [R, setR] = useState(2);
  // the best map between the rings: angles kept, log-radius stretched by k
  const k = Math.log(to) / Math.log(from);
  const stretch = Math.max(k, 1 / k);
  const same = stretch < 1.001;
  const ringMap = (z: Complex) => scale(z, abs(z) ** (k - 1));
  const small: Complex[][] = [];
  const middles = [0.2, 0.5, 0.8].map((s) => from ** s);
  middles.forEach((r) => {
    for (let j = 0; j < 12; j++) small.push(circlePath(polar(r, (TAU * j) / 12), 0.09 * r * Math.log(from), 40));
  });
  const ring = (pen: Pen, outer: number, shapes: Complex[][], colour: string) => {
    pen.line(circlePath(cx(0), 1), INK.path, { closed: true });
    pen.line(circlePath(cx(0), outer), INK.path, { closed: true });
    for (let j = 0; j < 12; j++) pen.line([polar(1, (TAU * (j + 0.5)) / 12), polar(outer, (TAU * (j + 0.5)) / 12)], INK.axis, { width: 1 });
    for (const s of shapes) pen.line(s, colour, { closed: true, width: 1.5, fill: `${colour}55` });
  };
  const unitCell = Array.from({ length: 9 }, (_, j) => (j - 4) / 4);
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        {mode === 'rings' ? (
          <>
            <Plane view={{ re: 0, im: 0, half: 4.3 }} axes={false} label="The first ring" caption={`Ring with radii 1 and ${formatReal(from)}, and small circles in it`} overlay={(pen) => ring(pen, from, small, INK.input)} />
            <Plane view={{ re: 0, im: 0, half: 4.3 }} axes={false} label="The second ring" caption={`Ring with radii 1 and ${formatReal(to)}, and their best images`} overlay={(pen) => ring(pen, to, small.map((s) => s.map(ringMap)), INK.output)} />
          </>
        ) : (
          <>
            <Plane view={{ re: 0, im: 0, half: 1.1 * R }} axes={false} label="A large disc" caption={`A disc of radius ${formatReal(R)}, and a square of side 2 in it`} overlay={(pen) => {
              pen.line(circlePath(cx(0), R), INK.path, { closed: true });
              for (const s of unitCell) for (const l of [[cx(s, -1), cx(s, 1)], [cx(-1, s), cx(1, s)]]) pen.line(l, INK.input, { width: 1 });
            }} />
            <Plane view={{ re: 0, im: 0, half: 1.1 }} axes={false} label="The unit disc" caption="The unit disc, and the largest image the square can have near 0" overlay={(pen) => {
              pen.line(circlePath(cx(0), 1), INK.path, { closed: true });
              for (const s of unitCell) for (const l of [[cx(s / R, -1 / R), cx(s / R, 1 / R)], [cx(-1 / R, s / R), cx(1 / R, s / R)]]) pen.line(l, INK.output, { width: 1 });
            }} />
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Obstacle" className="flex-wrap" options={[{ value: 'rings' as Mode, label: 'ring to ring' }, { value: 'plane' as Mode, label: 'the whole plane to a disc' }]} value={mode} onValueChange={setMode} />
        {mode === 'rings' ? (
          <>
            <LabeledSlider label="outer radius of the first ring" value={from} min={1.2} max={4} step={0.1} displayValue={formatReal(from)} onValueChange={setFrom} />
            <LabeledSlider label="outer radius of the second" value={to} min={1.2} max={4} step={0.1} displayValue={formatReal(to)} onValueChange={setTo} />
            <DemoStat value={formatReal(stretch, 2)} label="how many times longer than wide the small circles must become, at the least" alarming={!same} />
          </>
        ) : (
          <>
            <LabeledSlider label="radius of the disc" value={R} min={1.5} max={40} step={0.5} displayValue={formatReal(R)} onValueChange={setR} />
            <DemoStat value={formatReal(1 / R, 3)} label="largest possible |f′(0)|" />
          </>
        )}
        <Legend items={mode === 'rings' ? [[INK.input, 'small circles'], [INK.output, 'their images']] : [[INK.input, 'a square of side 2'], [INK.output, 'its image under z/R']]} />
        <DemoCallout tone={mode === 'rings' && same ? undefined : 'rose'}>
          {mode === 'rings'
            ? same
              ? 'The ratios agree, and small circles stay circles: the rings are conformally the same.'
              : 'The ratios differ, and no map between these rings keeps small circles round. Some must be stretched at least this much, and the map shown does it evenly.'
            : 'As the disc grows to fill the plane, the slope at 0 is forced down to 0. The same holds at every other point, so a map from the whole plane into a disc would be constant.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
