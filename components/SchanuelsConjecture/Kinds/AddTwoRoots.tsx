'use client';

import React, { useMemo, useState } from 'react';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, mul, add, type Complex } from '@/lib/complex/arithmetic';
import { polyText, rootsOf } from '@/lib/schanuel/sky';
import { combinePolynomials } from '@/lib/schanuel/sums';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, OptionGroup, Panels, Stat, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Monic polynomials, constant term first. `which` is the root with the given name. */
const NUMBERS = [
  { id: 'r2', label: '√2', p: [-2n, 0n, 1n] },
  { id: 'r3', label: '√3', p: [-3n, 0n, 1n] },
  { id: 'gold', label: 'golden ratio', p: [-1n, -1n, 1n] },
  { id: 'i', label: 'i', p: [1n, 0n, 1n] },
  { id: 'c2', label: '∛2', p: [-2n, 0n, 0n, 1n] },
  { id: 'plastic', label: 'root of x^3 − x − 1', p: [-1n, -1n, 0n, 1n] },
  { id: 'fifth', label: 'fifth root of 2', p: [-2n, 0n, 0n, 0n, 0n, 1n] },
] as const;
type Id = (typeof NUMBERS)[number]['id'];

const roots = (p: readonly bigint[]): Complex[] => {
  const z = rootsOf(p.map(Number))!;
  const all = Array.from({ length: p.length - 1 }, (_, k) => cx(z[2 * k], Math.abs(z[2 * k + 1]) < 1e-9 ? 0 : z[2 * k + 1]));
  // The named number first: the largest real root, or i itself.
  return all.sort((a, b) => Math.abs(a.im) - Math.abs(b.im) || b.re - a.re || b.im - a.im);
};

/** Add or multiply two algebraic numbers together with all their conjugates. */
export function AddTwoRoots() {
  const [a, setA] = useState<Id>('r2');
  const [b, setB] = useState<Id>('c2');
  const [op, setOp] = useState<'+' | '×'>('+');
  const [A, B] = [NUMBERS.find((n) => n.id === a)!, NUMBERS.find((n) => n.id === b)!];
  const { ra, rb, results, poly } = useMemo(() => {
    const [x, y] = [roots(A.p), roots(B.p)];
    return { ra: x, rb: y, results: x.flatMap((u) => y.map((v) => (op === '+' ? add(u, v) : mul(u, v)))), poly: combinePolynomials(A.p, B.p, op) };
  }, [A, B, op]);
  const half = 1.25 * Math.max(...results.map((z) => Math.hypot(z.re, z.im)), 1.2);
  const n = poly.length - 1;
  const seen = new Set(results.map((z) => `${z.re.toFixed(6)},${z.im.toFixed(6)}`.replace(/-0\.000000/g, '0.000000'))).size;
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <Plane
            view={{ re: 0, im: 0, half: 1.9 }}
            label={`The ${ra.length} roots of ${polyText(A.p)} and the ${rb.length} roots of ${polyText(B.p)}`}
            caption="First picture: both numbers with their partners"
            overlay={(pen) => {
              ra.forEach((z, k) => pen.dot(z, INK.input, k ? 5 : 8));
              rb.forEach((z, k) => pen.ring(z, INK.other, k ? 5 : 9));
            }}
          />
          <Plane
            view={{ re: 0, im: 0, half }}
            label={`All ${n} ${op === '+' ? 'sums' : 'products'}, the roots of one polynomial`}
            caption={`Second picture: every ${op === '+' ? 'sum' : 'product'} of one of each`}
            overlay={(pen) => {
              if (op === '+') for (const u of ra) for (const v of rb) pen.line([u, add(u, v)], 'rgba(148,163,184,0.35)', { width: 1 });
              results.forEach((z, k) => pen.dot(z, INK.algebraic, k ? 5 : 8));
            }}
          />
        </Panels>
        <Key items={[[INK.input, <React.Fragment key="a">{withMath(A.label)} and its partners</React.Fragment>], [INK.other, <React.Fragment key="b">{withMath(B.label)} and its partners</React.Fragment>], [INK.algebraic, `the ${op === '+' ? 'sums' : 'products'}`]]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="First number" value={a} onValueChange={setA} options={NUMBERS.map((x) => ({ value: x.id, label: x.label }))} />
        <OptionGroup aria-label="Operation" value={op} onValueChange={setOp} options={[{ value: '+', label: 'plus' }, { value: '×', label: 'times' }]} />
        <OptionGroup aria-label="Second number" value={b} onValueChange={setB} options={NUMBERS.map((x) => ({ value: x.id, label: x.label }))} />
        <Stat value={withMath(polyText(poly))} label={`a whole-number polynomial with every ${op === '+' ? 'sum' : 'product'} as a root`} />
        <DemoCallout>
          {A.p.length - 1} partners times {B.p.length - 1} partners makes {n} {op === '+' ? 'sums' : 'products'}. Swapping partners only shuffles the points in the second picture, so the polynomial with exactly these roots does not change, and its coefficients come out whole. Your {op === '+' ? 'sum' : 'product'} is one of the roots, so it is algebraic{seen < n ? `. Some of the ${op === '+' ? 'sums' : 'products'} coincide here, so ${seen} different points carry all ${n} roots` : ''}.
        </DemoCallout>
        <DemoNote>The partners of a number are the other roots of its simplest polynomial. The large dot and the large ring are the numbers themselves.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
