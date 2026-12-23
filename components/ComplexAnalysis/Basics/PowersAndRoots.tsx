'use client';

import React, { useState } from 'react';
import { abs, add, arg, cx, formatComplex, formatReal, polar, powInt, TAU, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, Legend, OptionGroup } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Powers of a number spiral; the n-th roots of a number stand at the corners of a regular n-gon. */

const VIEW = { re: 0, im: 0, half: 2.6 };

export function PowersAndRoots() {
  const [mode, setMode] = useState<'roots' | 'powers'>('roots');
  const [w, setW] = useState(cx(1));
  const [n, setN] = useState(5);
  const [z, setZ] = useState(cx(0.8, 0.45));

  const roots: Complex[] = Array.from({ length: n }, (_, k) => polar(abs(w) ** (1 / n), (arg(w) + TAU * k) / n));
  const powers: Complex[] = Array.from({ length: n + 1 }, (_, k) => powInt(z, k));
  const sum = roots.reduce(add, ZERO);
  const isOne = abs(add(w, cx(-1))) < 1e-9;
  const size = abs(z);

  const message = mode === 'roots'
    ? abs(w) < 0.02
      ? 'All the roots have fallen into 0. Zero is the one number with a single n-th root.'
      : n === 1 ? 'With n = 1 the only root is w itself. Raise n.'
      : `${n} different numbers have ${n === 2 ? 'square' : n === 3 ? 'cube' : `${n}th power`} ${formatComplex(w)}. Their angles are ${formatReal(360 / n, 1)}° apart, so they form a regular ${n === 2 ? 'pair' : `${n}-gon`}${isOne ? ', with one corner at 1: the roots of unity' : ''}. Carry w once round 0 and watch every root move on to its neighbour.`
    : size > 1.02 ? `|z| = ${formatReal(size)} is more than 1, so each power is farther out: a spiral that opens.`
    : size < 0.98 ? `|z| = ${formatReal(size)} is less than 1, so the powers spiral in to 0.`
    : `|z| is ${formatReal(size)}, about 1. On the unit circle itself the powers only turn, by ${formatReal((arg(z) * 180) / Math.PI, 0)}° each time.`;

  return (
    <DemoFrame>
      <div className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane
          view={VIEW}
          label={mode === 'roots' ? 'The n-th roots of w' : 'The powers of z'}
          handles={mode === 'roots'
            ? [{ id: 'w', label: 'The number w', z: w, onMove: setW, tag: 'w' }]
            : [{ id: 'z', label: 'The number z', z, onMove: setZ, tag: 'z' }]}
          overlay={(pen) => {
            pen.line(Array.from({ length: 73 }, (_, k) => polar(1, (k * TAU) / 72)), INK.dim, { width: 1, dash: [3, 4] });
            if (mode === 'roots') {
              pen.line(roots, INK.output, { width: 1.5, closed: true, fill: 'rgba(56, 189, 248, 0.1)' });
              pen.line([ZERO, w], INK.input, { width: 1.5, dash: [4, 4] });
              for (const r of roots) pen.arrow(ZERO, r, INK.output, 1.5);
              for (const r of roots) pen.dot(r, INK.output, 5);
            } else {
              pen.line(powers, INK.output, { width: 1.5 });
              powers.forEach((p, k) => {
                pen.dot(p, INK.output, 4);
                if (k !== 1 && k <= 6 && abs(p) > 0.25) pen.text(p, k === 0 ? '1' : `z${'⁰¹²³⁴⁵⁶'[k]}`, INK.output);
              });
            }
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Show" options={[{ value: 'roots', label: 'Roots of w' }, { value: 'powers', label: 'Powers of z' }]} value={mode} onValueChange={setMode} />
        <Legend items={mode === 'roots' ? [[INK.input, 'w, which you drag'], [INK.output, `its ${n} roots`]] : [[INK.input, 'z, which you drag'], [INK.output, '1, z, z², z³, …']]} />
        <div className="grid grid-cols-3 gap-3">
          {mode === 'roots' ? (
            <>
              <DemoStat value={formatComplex(roots[0], 3)} label="principal root r" />
              <DemoStat value={formatComplex(powInt(roots[n - 1], n), 3)} label="another root, raised to the n" />
              <DemoStat value={formatComplex(n > 1 && abs(sum) < 1e-12 ? ZERO : sum, 3)} label="sum of all the roots" />
            </>
          ) : (
            <>
              <DemoStat value={formatReal(size, 3)} label="|z|" />
              <DemoStat value={formatComplex(powers[n], 3)} label="last power, multiplied out" />
              <DemoStat value={formatReal(size ** n, 3)} label="its modulus, |z| to the n" />
            </>
          )}
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider label="n" value={n} min={1} max={16} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setMode('roots'), setW(cx(1)))}>roots of 1</ActionButton>
          <ActionButton onClick={() => (setMode('roots'), setW(cx(-1)), setN(2))}>square roots of −1</ActionButton>
          <ActionButton onClick={() => (setMode('powers'), setZ(cx(Math.cos(TAU / 7), Math.sin(TAU / 7))), setN(7))}>powers of a seventh root</ActionButton>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
