'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { abs, add, cx, div, formatComplex, formatReal, mul, neg, ZERO } from '@/lib/complex/arithmetic';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { circle } from '@/lib/complex/find';
import { formula } from '@/lib/complex/formula';
import { residueAt } from '@/lib/complex/series';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, Legend, OptionGroup, tidyZero, TwoSides } from '../shared/kit';
import { INK } from '../shared/palette';
import { Scene3D } from '../shared/Scene3D';
import { ball, onSphere, paintedSphere, ringOnSphere } from '../shared/sphere';
import { usePalette } from '../shared/usePalette';

/** The same loop seen from its two sides: residues inside, residues outside, and one at infinity. */

const CASES = [
  { label: '(z² + 1)/(z(z − 1)(z + 2))', f: formula('(z^2+1)/(z*(z-1)*(z+2))') },
  { label: '1/(z³ − 1)', f: formula('1/(z^3-1)') },
  { label: '1/z', f: formula('1/z') },
  { label: '(3z + 1)/(z² + 4)', f: formula('(3z+1)/(z^2+4)') },
];

/** −Res of f(1/w)/w² at w = 0, measured on a small circle in the w-plane. */
function residueAtInfinity(k: number) {
  const g = (x: number, y: number) => {
    const w = cx(x, y);
    const z = div(cx(1), w);
    return div(CASES[k].f.at(z.re, z.im), mul(w, w));
  };
  return neg(residueAt(g, ZERO, 0.05, 256));
}

export function ResiduesOnTheSphere() {
  const [k, setK] = useState(0);
  const [logR, setLogR] = useState(0.2);
  const palette = usePalette();
  const R = 10 ** logR;
  const { f } = CASES[k];
  const list = singularitiesOf(f, 6);
  const radius = useRef(R);
  radius.current = R;
  const drawn = useRef(0);
  const infinity = residueAtInfinity(k);
  const inside = list.filter((s) => abs(s.z) < R);
  const outside = list.filter((s) => abs(s.z) >= R);
  const onOne = list.some((s) => abs(s.z) > 1e-9 && Math.abs(Math.log10(abs(s.z)) - logR) < 0.01);
  const sum = (l: typeof list) => l.reduce((t, s) => add(t, s.residue), ZERO);
  const left = sum(inside);
  const right = neg(add(sum(outside), infinity));

  const build = () => {
    const root = new THREE.Group();
    root.add(paintedSphere((z) => f.at(z.re, z.im), palette));
    for (const s of list) root.add(ball(onSphere(s.z, 1.02), INK.background, 0.055));
    root.add(ball(onSphere('infinity', 1.02), abs(infinity) > 1e-9 ? INK.path : INK.white, 0.055));
    const ring = new THREE.Group();
    ring.name = 'ring';
    root.add(ring);
    drawn.current = 0;
    root.scale.setScalar(1.75);
    return root;
  };
  const onFrame = (root: THREE.Object3D) => {
    if (drawn.current === radius.current) return;
    drawn.current = radius.current;
    const ring = root.getObjectByName('ring');
    if (!ring) return;
    for (const child of [...ring.children]) {
      ring.remove(child);
      (child as THREE.Mesh).geometry.dispose();
      ((child as THREE.Mesh).material as THREE.Material).dispose();
    }
    ring.add(ringOnSphere(circle(ZERO, radius.current, 72), INK.white, 0.018));
  };
  const line = (z: string, value: ReturnType<typeof cx>, key: string) => (
    <li key={key}>residue {formatComplex(tidyZero(value, 1e-6), 3)} at {z}</li>
  );
  return (
    <DemoFrame>
      <div className="p-3 sm:p-4">
        <Scene3D build={build} contentKey={`${k}-${palette}`} onFrame={onFrame} label={`The Riemann sphere painted with ${f.text}, and a circle on it`} height={380} distance={7} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" className="flex-wrap" options={CASES.map((c, j) => ({ value: j, label: c.label }))} value={k} onValueChange={setK} />
        <LabeledSlider label="radius of the circle" value={logR} min={-1.5} max={1.5} step={0.05} displayValue={formatReal(R)} onValueChange={setLogR} />
        <Legend items={[[INK.white, 'the circle |z| = R'], ['#475569', 'poles'], [INK.path, 'the point ∞, at the top']]} />
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div><strong>Below the circle</strong><ul className="font-mono text-xs leading-relaxed">{inside.length ? inside.map((s, j) => line(formatComplex(tidyZero(s.z, 1e-6)), s.residue, `i${j}`)) : <li>nothing</li>}</ul></div>
          <div><strong>Above it</strong><ul className="font-mono text-xs leading-relaxed">{outside.map((s, j) => line(formatComplex(tidyZero(s.z, 1e-6)), s.residue, `o${j}`))}{line('∞', infinity, 'inf')}</ul></div>
        </div>
        <TwoSides left={onOne ? null : left} right={onOne ? null : right} leftLabel="sum of the residues below" rightLabel="minus the sum of those above" />
        <DemoCallout>
          {onOne
            ? 'The circle passes through a pole. Change its radius.'
            : inside.length === list.length
              ? 'The circle is close round the top now, with only ∞ on the far side. All the finite residues together equal minus the one at ∞.'
              : 'A loop on a sphere has two insides. Go round it anticlockwise as seen from one side and you go clockwise as seen from the other, so the two sums are opposite.'}
        </DemoCallout>
        <DemoNote>The residue at ∞ is minus the residue of f(1/w)/w² at w = 0. For {f.text} it is {formatComplex(tidyZero(infinity, 1e-6), 3)}, measured in the w-plane.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
