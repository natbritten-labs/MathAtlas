'use client';

import React, { Fragment, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { W_SCHEME, W_TARGET, borderTensor, evaluate, worstError, type Laurent } from '@/lib/fast-multiplication/border';
import { Board, Caption, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const CELLS = borderTensor(W_SCHEME);
const NAMES = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([i, j]) => <Fragment key={`${i}${j}`}>x<sub>{i}</sub>y<sub>{j}</sub></Fragment>);

/** A polynomial in ε written out: 1 + ε − ε², with ε⁻¹ for negative powers. */
function Poly({ p }: { p: Laurent }) {
  const terms = [...p].sort((a, b) => a[0] - b[0]);
  if (!terms.length) return <>0</>;
  return (
    <>
      {terms.map(([power, c], i) => {
        const sign = c < 0 ? (i ? ' − ' : '−') : i ? ' + ' : '';
        const size = Math.abs(c);
        const body = power === 0 ? String(size) : `${size === 1 ? '' : size}ε`;
        return (
          <span key={power}>
            {sign}
            {body}
            {power !== 0 && power !== 1 && <sup>{power}</sup>}
          </span>
        );
      })}
    </>
  );
}

/**
 * Multiplying (x₀ + x₁t)(y₀ + y₁t) and keeping only the constant and t terms needs three products. Two products,
 * with a small number ε inside them, come as close as you like.
 */
export function TwoForThree() {
  const [k, setK] = useState(10);
  const eps = 10 ** (-k / 10);
  const err = worstError(CELLS, W_TARGET, eps);
  return (
    <DemoFrame>
      <Board>
        <Caption>
          The job: from (x<sub>0</sub> + x<sub>1</sub>t)(y<sub>0</sub> + y<sub>1</sub>t), find z<sub>0</sub> = x<sub>0</sub>y<sub>0</sub> and z<sub>1</sub> = x<sub>0</sub>y<sub>1</sub> + x<sub>1</sub>y<sub>0</sub>. That needs three products. These two
          come close:
        </Caption>
        <p className="font-mono text-xs leading-relaxed">
          <span style={{ color: INK.product }}>P</span> = (x<sub>0</sub> + εx<sub>1</sub>)(y<sub>0</sub> + εy<sub>1</sub>), <span style={{ color: INK.product }}>Q</span> = x<sub>0</sub>y<sub>0</sub>; z<sub>0</sub> ≈ P, z<sub>1</sub> ≈ (P − Q)/ε
        </p>
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="py-1 pr-2 text-left font-normal">term</th>
                <th className="py-1 pr-2 text-left font-normal">in z<sub>0</sub>: wanted, got</th>
                <th className="py-1 text-left font-normal">in z<sub>1</sub>: wanted, got</th>
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2, 3].map((ab) => (
                <tr key={ab} className="border-t" style={{ borderColor: INK.faint }}>
                  <td className="py-1 pr-2">{NAMES[ab]}</td>
                  {/* the tensor's third index: 1 is z₀ (x₀y₀), 0 is z₁ */}
                  {[1, 0].map((c) => {
                    const cell = CELLS[ab * 2 + c];
                    const want = W_TARGET[ab * 2 + c];
                    const got = evaluate(cell, eps);
                    const off = Math.abs(got - want) > 1e-12;
                    return (
                      <td key={c} className="py-1 pr-2">
                        {want}, <span style={{ color: off ? INK.wrong : INK.c }}><Poly p={cell} /></span>
                        {off && <span style={{ color: INK.dim }}> = {got.toPrecision(3)}</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Key items={[[INK.c, 'exactly right'], [INK.wrong, 'off by a multiple of ε'], [INK.product, 'the two products']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="ε" value={k} min={0} max={40} displayValue={eps.toPrecision(2)} aria-label="Epsilon, smaller to the right" onValueChange={setK} />
        <DemoCallout>
          With ε = {eps.toPrecision(2)} the largest error in any coefficient is {err.toPrecision(2)}. Every error carries a factor of ε, so a smaller ε makes it as small as you like, but never zero: no choice of ε gives the exact answer, because
          the exact job needs three products.
        </DemoCallout>
        <DemoNote>
          The table lists, for each product of an x and a y, how many times it should appear in each answer and how many times the two products put it there. Computers can’t use a tiny ε directly, because dividing by it magnifies rounding. The
          last demo on this page removes ε exactly instead.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
