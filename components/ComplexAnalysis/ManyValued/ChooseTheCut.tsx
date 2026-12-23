'use client';

import React, { useState } from 'react';
import { add, arg, cx, formatReal, polar, sub, type Complex } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, PortraitKey } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** One function, many ways to cut the plane so that it has a single value everywhere else. */

const VIEW = { re: 0, im: 0, half: 2.6 };
// log with its cut along the ray at angle α is log(z·u) + v, with u = e^(−i(α − π)) and v = i(α − π)
const ONE = formula('exp((log(z*u) + v)/2)', ['u', 'v']);
const LOG = formula('log(z*u) + v', ['u', 'v']);
const TWO = formula('exp((log((z-1)*u) + v)/2)*exp((log((z+1)*s) + t)/2)', ['u', 'v', 's', 't']);
const branch = (alpha: number): [Complex, Complex] => [polar(1, Math.PI - alpha), cx(0, alpha - Math.PI)];
/** An angle in degrees from 0 up to 360. */
const deg = (a: number) => (((a * 180) / Math.PI) % 360 + 360) % 360;
const near = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180) < 2;

export function ChooseTheCut() {
  const [kind, setKind] = useState<'root' | 'log' | 'two'>('root');
  const [a, setA] = useState(120);
  const [b, setB] = useState(250);
  const [alpha, beta] = [(a * Math.PI) / 180, (b * Math.PI) / 180];
  const two = kind === 'two';
  const p = two ? cx(1) : cx(0);
  const ray = (from: Complex, angle: number, reach = 12) => [from, add(from, polar(reach, angle))];
  const params = two ? [...branch(alpha), ...branch(beta)] : branch(alpha);
  // both cuts along the real axis the same way: beyond the second point the two sign changes cancel
  const joined = two && ((near(a, 180) && near(b, 180)) || (near(a, 0) && near(b, 0)));

  const aim = (first: number, second: number) => {
    setA(first);
    setB(second);
  };
  const swing = (from: Complex, set: (d: number) => void) => (z: Complex) => {
    let d = Math.round(deg(arg(sub(z, from))));
    for (const snap of [0, 90, 180, 270, 360]) if (Math.abs(d - snap) <= 3) d = snap % 360;
    set(d);
  };
  return (
    <DemoFrame>
      <div className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane
          view={VIEW}
          paint={kind === 'root' ? ONE : kind === 'log' ? LOG : TWO}
          params={params}
          label="Phase portrait with movable branch cuts"
          handles={[
            { id: 'cut', label: 'The direction of the cut', z: add(p, polar(1.1, alpha)), onMove: swing(p, setA), colour: INK.path },
            ...(two ? [{ id: 'cut2', label: 'The direction of the second cut', z: add(cx(-1), polar(1.1, beta)), onMove: swing(cx(-1), setB), colour: INK.output }] : []),
          ]}
          overlay={(pen) => {
            if (joined) pen.line([cx(-1), cx(1)], INK.white, { width: 2, dash: [6, 5], halo: true });
            else {
              pen.line(ray(p, alpha), INK.white, { width: 2, dash: [6, 5] });
              if (two) pen.line(ray(cx(-1), beta), INK.white, { width: 2, dash: [6, 5] });
            }
            pen.dot(p, INK.white, 5);
            if (two) pen.dot(cx(-1), INK.white, 5);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={[{ value: 'root', label: '√z' }, { value: 'log', label: 'log z' }, { value: 'two', label: '√(z² − 1)' }]} value={kind} onValueChange={setKind} />
        <LabeledSlider label={two ? 'cut from 1' : 'cut from 0'} value={a} min={0} max={359} displayValue={`${a}°`} onValueChange={setA} />
        {two && <LabeledSlider label="cut from −1" value={b} min={0} max={359} displayValue={`${b}°`} onValueChange={setB} />}
        {two && (
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => aim(180, 180)}>both to the left</ActionButton>
            <ActionButton onClick={() => aim(0, 180)}>outwards</ActionButton>
            <ActionButton onClick={() => aim(90, 90)}>both up</ActionButton>
          </div>
        )}
        <PortraitKey />
        <DemoCallout>
          {joined
            ? 'Where the two cuts overlap, the sign changes twice, which is no change at all. The overlap has healed, and only the stretch from −1 to 1 is left. You cannot get round one of the points without crossing it, but you can go round both.'
            : two
              ? 'Crossing either cut flips the sign. The colours on the two sides are opposite ones on the wheel. Try sending both cuts the same way along the real axis.'
              : kind === 'log'
                ? `Crossing the cut changes log z by 2πi. The values now have imaginary parts between ${formatReal(((a - 360) * Math.PI) / 180)} and ${formatReal((a * Math.PI) / 180)}. Turn the cut and the jump goes with it: no place in the plane is special except 0.`
                : 'The cut is the only place where the colours break, and it is wherever you put it. The point 0 is different: every cut has to start there.'}
        </DemoCallout>
        <DemoNote>The dashed line is the cut. The standard, or principal, choice for √z and log z runs it to the left, along the negative real axis: 180°.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
