'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { readDigits } from '@/lib/fast-multiplication/numbers';
import { Board, Caption, Key, TextField, whole } from '../shared/Kit';
import { INK } from '../shared/palette';

/** School multiplication laid out as a grid: every digit of one number times every digit of the other. */
export function DigitGrid() {
  const [left, setLeft] = useState('4096');
  const [right, setRight] = useState('2375');
  const [picked, setPicked] = useState<number | null>(3);
  const a = readDigits(left, 12);
  const b = readDigits(right, 12);
  const ok = 'digits' in a && 'digits' in b;
  const x = ok ? a.digits : '0';
  const y = ok ? b.digits : '0';
  // Places count from the right: digit i of x (worth 10^i) times digit j of y lands in column i + j.
  const columns = x.length + y.length - 1;
  const sums = new Array<number>(columns).fill(0);
  for (let i = 0; i < x.length; i++) for (let j = 0; j < y.length; j++) sums[i + j] += +x[x.length - 1 - i] * +y[y.length - 1 - j];
  const place = picked !== null && picked < columns ? picked : null;
  const size = Math.max(22, Math.min(36, Math.floor(300 / Math.max(x.length, y.length))));
  const answer = (BigInt(x) * BigInt(y)).toString();

  return (
    <DemoFrame>
      <Board>
        <Caption>Each square is one product of two digits. Squares on the same slanting line are worth the same power of ten. Press a line’s total to see its squares.</Caption>
        <div className="overflow-x-auto">
          <div className="inline-grid gap-0.5" style={{ gridTemplateColumns: `${size}px repeat(${x.length}, ${size}px)` }}>
            <span />
            {x.split('').map((d, i) => (
              <span key={`x${i}`} className="flex items-center justify-center font-mono font-semibold" style={{ color: INK.a, height: size }}>{d}</span>
            ))}
            {y.split('').map((e, r) => (
              <React.Fragment key={`r${r}`}>
                <span className="flex items-center justify-center font-mono font-semibold" style={{ color: INK.b, height: size }}>{e}</span>
                {x.split('').map((d, c) => {
                  const p = x.length - 1 - c + (y.length - 1 - r);
                  const on = place === p;
                  return (
                    <span key={c} className="flex items-center justify-center rounded font-mono text-xs tabular-nums" style={{ height: size, background: on ? INK.picked : INK.panel, color: on ? '#0a0a1a' : INK.product }}>
                      {+d * +e}
                    </span>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
        <div>
          <Caption>Totals of the slanting lines, highest power of ten first. Carrying turns them into the answer.</Caption>
          <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="Totals of each slanting line">
            {sums.map((_, k) => {
              const p = columns - 1 - k;
              return (
                <button key={p} type="button" onClick={() => setPicked(p)} aria-label={`Line worth 10 to the power ${p}: total ${sums[p]}. Press to show its squares.`} className="min-w-9 rounded px-1.5 py-1 font-mono text-xs tabular-nums focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: place === p ? INK.picked : INK.panel, color: place === p ? '#0a0a1a' : INK.text }}>
                  {sums[p]}
                </button>
              );
            })}
          </div>
          <p className="mt-2 font-mono text-sm" style={{ color: INK.c }}>= {whole(BigInt(answer))}</p>
        </div>
        <Key items={[[INK.a, 'digits of the first number'], [INK.b, 'digits of the second'], [INK.product, 'one digit product'], [INK.picked, 'the chosen line']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="First number (up to 12 digits)" value={left} onChange={setLeft} error={'error' in a ? a.error : null} />
          <TextField label="Second number (up to 12 digits)" value={right} onChange={setRight} error={'error' in b ? b.error : null} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(x.length * y.length)} label="digit products" tone="violet" />
          <DemoStat value={whole(x.length * y.length * 4)} label="products if both were twice as long" />
        </div>
        <DemoCallout>
          {x.length === y.length
            ? `Two ${x.length}-digit numbers need ${whole(x.length * y.length)} digit products this way: the square of the length. Doubling the length quadruples the work.`
            : `A ${x.length}-digit number times a ${y.length}-digit one needs ${x.length} × ${y.length} = ${whole(x.length * y.length)} digit products: the work is the area of the grid.`}
        </DemoCallout>
        <DemoNote>The additions and carries cost something too, but there are fewer of them than products, so the products set the pace.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
