'use client';

import Link from 'next/link';
import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { schonhageAt, schonhageExact, schonhageProducts } from '@/lib/fast-multiplication/border';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, MatrixView } from '../shared/Kit';
import { INK } from '../shared/palette';

/**
 * Schönhage's example: a column times a row (k·n products) and an unrelated dot product of length (k − 1)(n − 1),
 * together, from k·n + 1 products, up to an error that shrinks with ε.
 */
export function SchonhageTwoForOne() {
  const [k, setK] = useState(3);
  const [n, setN] = useState(3);
  const [e, setE] = useState(20);
  const [seed, setSeed] = useState(1);
  const eps = 10 ** (-e / 10);
  const data = useMemo(() => {
    const r = makeRandom(seed * 101 + k * 7 + n);
    const v = () => Math.floor(r() * 7) - 3;
    return {
      x: Array.from({ length: k }, v),
      y: Array.from({ length: n }, v),
      u: Array.from({ length: k - 1 }, () => Array.from({ length: n - 1 }, v)),
      w: Array.from({ length: k - 1 }, () => Array.from({ length: n - 1 }, v)),
    };
  }, [k, n, seed]);
  const res = schonhageAt(data.x, data.y, data.u, data.w, eps);
  const worst = Math.max(...res.outer.flatMap((row, i) => row.map((v, j) => Math.abs(v - res.trueOuter[i][j]))));
  const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2));

  return (
    <DemoFrame>
      <Board>
        <Caption>
          Two unrelated jobs. First, column x times row y: a {k} × {n} table of products. Second, a dot product of two lists of length {(k - 1) * (n - 1)}, written here as two {k - 1} × {n - 1} grids, u and v. Done separately they need{' '}
          {schonhageExact(k, n)} products. Product (i, j) below is (x<sub>i</sub> + εu<sub>ij</sub>)(y<sub>j</sub> + εv<sub>ij</sub>), with u and v filled out so every row and column adds to zero, and one extra product removes (Σx)(Σy).
        </Caption>
        <div className="flex flex-wrap items-start gap-4 font-mono">
          <div>
            <Caption>Table from the {k * n} products</Caption>
            <MatrixView values={res.outer.flat()} columns={n} colour={INK.c} label="Approximate column times row" size={56} format={fmt} tint={(t) => (Math.abs(res.outer.flat()[t] - res.trueOuter.flat()[t]) > 1e-9 ? `${INK.wrong}` : undefined)} />
          </div>
          <div>
            <Caption>Exact table</Caption>
            <MatrixView values={res.trueOuter.flat()} columns={n} colour={INK.dim} label="Exact column times row" size={36} />
          </div>
          <div>
            <Caption>Dot product</Caption>
            <p className="text-sm" style={{ color: INK.product }}>{res.dot.toFixed(3)} <span style={{ color: INK.dim }}>(exact {res.trueDot})</span></p>
          </div>
        </div>
        <Key items={[[INK.c, 'right'], [INK.wrong, 'off by a multiple of ε'], [INK.product, 'the dot product, read from the same products']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Column length k" value={k} min={2} max={5} onValueChange={setK} />
          <LabeledSlider label="Row length n" value={n} min={2} max={5} onValueChange={setN} />
        </div>
        <LabeledSlider label="ε" value={e} min={0} max={40} displayValue={eps.toPrecision(2)} aria-label="Epsilon, smaller to the right" onValueChange={setE} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New numbers</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={schonhageExact(k, n)} label="products, done separately" />
          <DemoStat value={schonhageProducts(k, n)} label="products, done together" tone="violet" />
          <DemoStat value={worst.toPrecision(2)} label="largest error in the table" />
        </div>
        <DemoCallout>
          {schonhageProducts(k, n)} products instead of {schonhageExact(k, n)}: the dot product comes almost free, hidden in the part of each product proportional to ε<sup>2</sup>. The table is off by at most {worst.toPrecision(2)}, and the error shrinks with ε.
        </DemoCallout>
        <DemoNote>
          Arnold Schönhage used this in 1981 to show that even two products with no exact saving between them can lower ω, once used many times over. <Link href="/fast-multiplication/the-exponent" className="underline">The Exponent ω</Link> turns his example into the bound ω &lt; 2.55. Reading the dot product from the ε<sup>2</sup> parts
          amplifies rounding, so with ε very small the computer’s value of it drifts.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
