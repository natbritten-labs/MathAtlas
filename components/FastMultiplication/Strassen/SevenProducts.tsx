'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { STRASSEN, WINOGRAD, applyScheme, multiply } from '@/lib/fast-multiplication/scheme';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, MatrixView } from '../shared/Kit';
import { Entry, LinearForm, ProductSum } from '../shared/formulas';
import { INK } from '../shared/palette';

const SCHEMES = { strassen: STRASSEN, winograd: WINOGRAD };

/** Strassen's seven products worked out on numbers you choose, and the four entries built from them. */
export function SevenProducts() {
  const [which, setWhich] = useState<keyof typeof SCHEMES>('strassen');
  const [a, setA] = useState([3, 1, 4, 1]);
  const [b, setB] = useState([5, 9, 2, 6]);
  const [picked, setPicked] = useState<{ m: 'A' | 'B'; i: number }>({ m: 'A', i: 0 });
  const [focus, setFocus] = useState(0);
  const s = SCHEMES[which];
  const { c, products } = applyScheme(s, a, b);
  const truth = multiply(2, 2, 2, a, b);
  const right = c.every((v, i) => v === truth[i]);
  const value = picked.m === 'A' ? a[picked.i] : b[picked.i];
  const set = (v: number) => (picked.m === 'A' ? setA : setB)((m) => m.map((x, i) => (i === picked.i ? v : x)));

  return (
    <DemoFrame>
      <Board>
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <MatrixView values={a} columns={2} colour={INK.a} label="A" onPick={(i) => setPicked({ m: 'A', i })} picked={picked.m === 'A' ? picked.i : undefined} />
          <span>×</span>
          <MatrixView values={b} columns={2} colour={INK.b} label="B" onPick={(i) => setPicked({ m: 'B', i })} picked={picked.m === 'B' ? picked.i : undefined} />
          <span>=</span>
          <MatrixView values={c} columns={2} colour={INK.c} label="C from the seven products" tint={(i) => (s.w[focus][i] ? INK.c : undefined)} />
        </div>
        <Caption>The seven products. Press one to see which entries of C use it.</Caption>
        <div className="grid gap-1 sm:grid-cols-2">
          {s.u.map((u, k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFocus(k)}
              aria-label={`Product ${k + 1}, value ${products[k]}. Press to show where it is used.`}
              className="flex justify-between gap-2 rounded px-2 py-1 text-left font-mono text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
              style={{ background: k === focus ? `${INK.product}33` : INK.panel, border: `1px solid ${k === focus ? INK.product : 'transparent'}` }}
            >
              <span>
                <span style={{ color: INK.product }}>M<sub>{k + 1}</sub></span> = <LinearForm coeffs={u} letter="a" columns={2} colour={INK.a} /> <LinearForm coeffs={s.v[k]} letter="b" columns={2} colour={INK.b} />
              </span>
              <span style={{ color: INK.product }}>{products[k]}</span>
            </button>
          ))}
        </div>
        <Caption>The answer, using additions only:</Caption>
        <div className="grid gap-1 font-mono text-xs sm:grid-cols-2">
          {[0, 1, 2, 3].map((e) => (
            <p key={e}>
              <span style={{ color: INK.c }}><Entry letter="c" index={e} columns={2} /></span> = <ProductSum coeffs={s.w.map((w) => w[e])} colour={INK.product} /> = <span style={{ color: INK.c }}>{c[e]}</span>
            </p>
          ))}
        </div>
        <Key items={[[INK.a, 'entries of A'], [INK.b, 'entries of B'], [INK.product, 'the seven products'], [INK.c, 'entries of C that use the chosen product']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Version" value={which} onValueChange={setWhich} options={[{ value: 'strassen', label: 'Strassen 1969' }, { value: 'winograd', label: 'Winograd’s variant' }]} />
        <LabeledSlider label={`${picked.m}, entry ${picked.i + 1}`} value={value} min={-9} max={9} onValueChange={set} />
        <ActionButton
          onClick={() => {
            const r = makeRandom(Date.now() % 100000);
            const v = () => Math.floor(r() * 19) - 9;
            setA([v(), v(), v(), v()]);
            setB([v(), v(), v(), v()]);
          }}
        >
          Random numbers
        </ActionButton>
        <DemoCallout tone={right ? 'emerald' : 'rose'}>
          {right
            ? `Seven products, and C agrees with the ordinary method’s eight: ${truth.join(', ')}. Every unwanted piece of the seven products cancels in the additions, whatever the numbers.`
            : 'C disagrees with the ordinary method.'}
        </DemoCallout>
        <DemoNote>Press any entry of A or B to change it with the slider. No step uses ab = ba, so the same seven formulas work when the entries are blocks.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
