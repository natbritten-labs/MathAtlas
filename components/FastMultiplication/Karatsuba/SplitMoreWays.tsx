'use client';

import React, { Fragment, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { readDigits, toomCook, toomExponent } from '@/lib/fast-multiplication/numbers';
import { Axes, Board, Caption, Key, PixelSvg, TextField, linear, whole } from '../shared/Kit';
import { INK } from '../shared/palette';

const term = (c: bigint, k: number) => (k === 0 ? `${c}` : k === 1 ? `${c}t` : <>{`${c}t`}<sup>{k}</sup></>);
const polynomial = (cs: readonly bigint[]) =>
  cs.map((c, k) => ({ c, k })).reverse().map(({ c, k }, i) => <Fragment key={k}>{i > 0 && ' + '}{term(c, k)}</Fragment>);

/** Toom and Cook: cut each number into k pieces, multiply values at 2k − 1 points, and rebuild. */
export function SplitMoreWays() {
  const [left, setLeft] = useState('123456789');
  const [right, setRight] = useState('987654321');
  const [parts, setParts] = useState(3);
  const a = readDigits(left, 24);
  const b = readDigits(right, 24);
  const ok = 'digits' in a && 'digits' in b;
  const step = useMemo(() => (ok ? toomCook(BigInt(a.digits), BigInt(b.digits), parts) : null), [ok, a, b, parts]);

  return (
    <DemoFrame>
      <Board>
        {step && (
          <>
            <Caption>Each number becomes a polynomial in t whose coefficients are its pieces of {step.size} digit{step.size === 1 ? '' : 's'}. Put t = 10<sup>{step.size}</sup> back and you have the number again.</Caption>
            <p className="font-mono text-xs leading-relaxed" style={{ color: INK.a }}>{polynomial(step.a)}</p>
            <p className="font-mono text-xs leading-relaxed" style={{ color: INK.b }}>{polynomial(step.b)}</p>
            <Caption>Their values at {step.values.length} points, and the {step.values.length} products of those values: the only multiplications of any size.</Caption>
            <div className="overflow-x-auto">
              <table className="font-mono text-xs tabular-nums">
                <thead>
                  <tr style={{ color: INK.dim }}>
                    <th className="pr-3 text-left font-normal">t</th>
                    <th className="pr-3 text-right font-normal">first</th>
                    <th className="pr-3 text-right font-normal">second</th>
                    <th className="text-right font-normal">product</th>
                  </tr>
                </thead>
                <tbody>
                  {step.values.map((v) => (
                    <tr key={v.at}>
                      <td className="pr-3">{v.at}</td>
                      <td className="pr-3 text-right" style={{ color: INK.a }}>{v.a.toString()}</td>
                      <td className="pr-3 text-right" style={{ color: INK.b }}>{v.b.toString()}</td>
                      <td className="text-right" style={{ color: INK.product }}>{v.product.toString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Caption>A polynomial with {step.values.length} coefficients is fixed by its values at {step.values.length} points, so the products give back the product polynomial, by additions and exact division by small numbers:</Caption>
            <p className="font-mono text-xs leading-relaxed" style={{ color: INK.c }}>{polynomial(step.c)}</p>
            <p className="font-mono text-sm" style={{ color: INK.c }}>= {whole(step.product)}</p>
          </>
        )}
        <ExponentChart parts={parts} />
        <Key items={[[INK.a, 'first number'], [INK.b, 'second number'], [INK.product, 'the products of values'], [INK.c, 'the answer'], [INK.picked, 'the number of pieces chosen']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="First number (up to 24 digits)" value={left} onChange={setLeft} error={'error' in a ? a.error : null} />
          <TextField label="Second number (up to 24 digits)" value={right} onChange={setRight} error={'error' in b ? b.error : null} />
        </div>
        <LabeledSlider label="Pieces per number" value={parts} min={2} max={6} onValueChange={setParts} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${2 * parts - 1} for ${parts * parts}`} label="products, against the school method’s" tone="violet" />
          <DemoStat value={toomExponent(parts).toFixed(3)} label="exponent if repeated all the way down" />
        </div>
        <DemoCallout>
          {parts === 2
            ? 'Two pieces and three points is Karatsuba’s method again, with the points 0, 1 and −1.'
            : `${parts} pieces need ${2 * parts - 1} products instead of ${parts * parts}, so the work grows like n to the power ${toomExponent(parts).toFixed(3)}. More pieces push the exponent towards 1, but the rebuilding step needs more and more additions and divisions, which is why libraries stop at a few pieces and switch to transforms.`}
        </DemoCallout>
        <DemoNote>Points 0, 1, −1, 2, −2, … are used, as Andrei Toom did in 1963. Stephen Cook made it into a general method in his 1966 thesis.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ExponentChart({ parts }: { parts: number }) {
  const ks = [2, 3, 4, 5, 6, 8, 10, 16];
  return (
    <PixelSvg height={160} label="Exponent of Toom–Cook for each number of pieces">
      {(w, h) => {
        const box = { left: 44, right: w - 12, top: 26, bottom: h - 34 };
        const x = linear(1, 16, box.left, box.right);
        const y = linear(1, 2, box.bottom, box.top);
        return (
          <>
            <Axes box={box} x={x} y={y} xTicks={[2, 4, 6, 8, 10, 12, 14, 16]} yTicks={[1, 1.25, 1.5, 1.75, 2]} xLabel="pieces" yLabel="exponent" />
            <line x1={box.left} x2={box.right} y1={y(2)} y2={y(2)} stroke={INK.wrong} strokeDasharray="4 3" />
            {ks.map((k) => (
              <circle key={k} cx={x(k)} cy={y(toomExponent(k))} r={k === parts ? 6 : 4} fill={k === parts ? INK.picked : INK.c} />
            ))}
          </>
        );
      }}
    </PixelSvg>
  );
}
