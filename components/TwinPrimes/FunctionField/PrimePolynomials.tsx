'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { irreducibleCount, smallestExponent } from '@/lib/twin-primes/function-field';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The prime polynomial theorem: n·I(n)/qⁿ → 1, with an error of size q^(−n/2), the analogue of the
 * Riemann hypothesis, here elementary. And the condition q > 685090·p² under which Sawin and
 * Shusterman's theorem applies: the smallest field for each characteristic p.
 */

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superscript = (n: number) => String(n).replace(/\d/g, (d) => SUPERSCRIPT[Number(d)]);
const SUP_E = 'ᵉ';

const NMAX = 16;
const CURVES: { q: number; colour: string }[] = [
  { q: 2, colour: INK.claim },
  { q: 3, colour: INK.twin },
  { q: 5, colour: INK.prime },
  { q: 7, colour: INK.proved },
];
const PRIMES = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 101, 1009, 10007, 100003, 685093];

export function PrimePolynomials() {
  const [pi, setPi] = useState(0);
  const p = PRIMES[pi];
  const e = useMemo(() => smallestExponent(p), [p]);
  const digits = Math.floor(e * Math.log10(p)) + 1;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, NMAX], [0.4, 1.05], { left: 48, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [1, 4, 8, 12, 16], [0.4, 0.6, 0.8, 1], { xLabel: 'degree n', yLabel: 'n·I(n) / qⁿ' });
      drawCurve(ctx, plot, [[1, 1], [NMAX, 1]], INK.muted, 1, [4, 4]);
      for (const c of CURVES) {
        const pts: [number, number][] = [];
        for (let n = 1; n <= NMAX; n++) pts.push([n, (n * irreducibleCount(c.q, n)) / c.q ** n]);
        drawCurve(ctx, plot, pts, c.colour, 2);
        label(ctx, `q = ${c.q}`, plot.x(2.1), plot.y(pts[1][1]), c.colour);
      }
    },
    []
  );

  const i10 = irreducibleCount(3, 10);
  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[260px] w-full sm:h-[300px]" role="img" aria-label="The prime polynomial theorem: n times the number of irreducibles over q to the n" />
      <DemoControls>
        <Legend>
          {CURVES.map((c) => (
            <Key key={c.q} colour={c.colour}>
              q = {c.q}
            </Key>
          ))}
        </Legend>
        <DemoCallout>
          {`Gauss’s formula gives the number of monic irreducible polynomials of degree n exactly; over F₃ in degree 10 it is ${grouped(i10)}, against 3¹⁰/10 = ${grouped(Math.round(3 ** 10 / 10))}. Multiplied by n/qⁿ every curve rushes to 1, with an error about q^(−n/2): the polynomial prime number theorem comes with the square-root error that the Riemann hypothesis would give for the integers, and here it drops straight out of Gauss’s formula. The deeper finite-field results, Weil’s Riemann hypothesis for curves (1948) and Deligne’s bounds for exponential sums, are among the tools behind Sawin and Shusterman’s proof.`}
        </DemoCallout>
      </DemoControls>
      <DemoControls>
        <LabeledSlider label="characteristic p" min={0} max={PRIMES.length - 1} step={1} value={pi} displayValue={grouped(p)} onValueChange={setPi} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={<>{grouped(p)}<sup>{e}</sup></>} label={<>smallest field size q = p<sup>e</sup> covered</>} tone="amber" />
          <DemoStat value={grouped(digits)} label="digits in q" tone="cyan" />
          <DemoStat value={grouped(685090 * p * p)} label="the bound 685090·p²" tone="cyan" />
        </div>
        <DemoCallout tone="amber">
          {p === 685093
            ? `For p above 685090 the cube p³ already beats 685090·p², so the field with p³ elements qualifies: their list of examples ends with 685093³.`
            : `Sawin and Shusterman’s theorem needs q = p${SUP_E} > 685090·p². For p = ${p} the smallest such field has ${grouped(p)}${superscript(e)} elements, ${/^(8|11|18)$|^8\d$/.test(String(digits)) ? 'an' : 'a'} ${digits}-digit number.${
                [3, 5, 7, 11].includes(p) ? ' It is one of the examples in their paper.' : ''
              } The fields counted live above, with 3, 5 and 7 elements, are far too small for the theorem; there the twin prime conjecture for polynomials is as open as it is for integers, though the counts agree with it.`}
        </DemoCallout>
        <DemoNote>
          Sawin and Shusterman, “On the Chowla and twin primes conjectures over F<sub>q</sub>[T]”, arXiv 1808.04001 (2018, revised September 2019); Annals of
          Mathematics 196 (2022), 457–506, Theorem 1.1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
