'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ActionButton } from '@/components/shared/DemoControls';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Bar, Board, Caption, Key, compact, count } from '../shared/Kit';
import { INK } from '../shared/palette';

type M = [number, number, number, number];
const mm = ([a, b, c, d]: M, [e, f, g, h]: M): M => [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
const add = (x: M, y: M): M => x.map((v, i) => v + y[i]) as M;
const sub = (x: M, y: M): M => x.map((v, i) => v - y[i]) as M;
const show = (m: M) => `[${m[0]} ${m[1]}; ${m[2]} ${m[3]}]`;

/**
 * Winograd's 1968 trick: when entries commute, a row times a column of length n needs only n/2 products of its own,
 * if each row and each column pays n/2 products once. It fails when the entries are blocks.
 */
export function CommutativeTrick() {
  const [kind, setKind] = useState<'numbers' | 'blocks'>('numbers');
  const [n, setN] = useState(64);
  const [seed, setSeed] = useState(4);
  const r = makeRandom(seed);
  const v = () => Math.floor(r() * 7) - 3;
  const length = 4;
  const x = Array.from({ length }, v);
  const y = Array.from({ length }, v);
  const X = Array.from({ length }, (): M => [v(), v(), v(), v()]);
  const Y = Array.from({ length }, (): M => [v(), v(), v(), v()]);
  // x·y = Σ (x₁ + y₂)(x₂ + y₁) − Σ x₁x₂ − Σ y₁y₂ over pairs of places.
  const plain = x.reduce((s, a, i) => s + a * y[i], 0);
  let trick = 0;
  for (let k = 0; k < length; k += 2) trick += (x[k] + y[k + 1]) * (x[k + 1] + y[k]) - x[k] * x[k + 1] - y[k] * y[k + 1];
  let plainM: M = [0, 0, 0, 0];
  X.forEach((a, i) => (plainM = add(plainM, mm(a, Y[i]))));
  let trickM: M = [0, 0, 0, 0];
  for (let k = 0; k < length; k += 2) trickM = sub(sub(add(trickM, mm(add(X[k], Y[k + 1]), add(X[k + 1], Y[k]))), mm(X[k], X[k + 1])), mm(Y[k + 1], Y[k]));
  const same = kind === 'numbers' ? plain === trick : show(plainM) === show(trickM);
  const ordinary = n ** 3;
  const winograd = n ** 3 / 2 + n * n;

  return (
    <DemoFrame>
      <Board>
        <Caption>A row times a column of length four. The ordinary way makes four products. Winograd’s way pairs up the places:</Caption>
        <p className="font-mono text-xs leading-relaxed">
          (x<sub>1</sub> + y<sub>2</sub>)(x<sub>2</sub> + y<sub>1</sub>) + (x<sub>3</sub> + y<sub>4</sub>)(x<sub>4</sub> + y<sub>3</sub>) − <span style={{ color: INK.a }}>(x<sub>1</sub>x<sub>2</sub> + x<sub>3</sub>x<sub>4</sub>)</span> −{' '}
          <span style={{ color: INK.b }}>(y<sub>1</sub>y<sub>2</sub> + y<sub>3</sub>y<sub>4</sub>)</span>
        </p>
        <Caption>The blue part depends only on the row and the amber part only on the column, so in a matrix product each is worked out once and reused.</Caption>
        {kind === 'numbers' ? (
          <p className="font-mono text-sm">
            x = ({x.join(', ')}), y = ({y.join(', ')}): ordinary <span style={{ color: INK.c }}>{plain}</span>, Winograd <span style={{ color: same ? INK.c : INK.wrong }}>{trick}</span>
          </p>
        ) : (
          <div className="font-mono text-xs">
            <p>Each entry is a 2 × 2 matrix.</p>
            <p>ordinary: <span style={{ color: INK.c }}>{show(plainM)}</span></p>
            <p>Winograd: <span style={{ color: same ? INK.c : INK.wrong }}>{show(trickM)}</span></p>
          </div>
        )}
        <div className="space-y-2">
          <Bar share={1} colour={INK.wrong} label={`Ordinary, n = ${n}`} value={count(ordinary)} />
          <Bar share={winograd / ordinary} colour={INK.c} label="Winograd’s trick, entries that commute" value={count(winograd)} />
        </div>
        <Key items={[[INK.a, 'paid once per row'], [INK.b, 'paid once per column'], [INK.c, 'agrees with the ordinary answer'], [INK.wrong, 'disagrees']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Entries" value={kind} onValueChange={setKind} options={[{ value: 'numbers', label: 'Entries are numbers' }, { value: 'blocks', label: 'Entries are 2 × 2 blocks' }]} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New entries</ActionButton>
        <LabeledSlider label="Size n of the matrices" value={n} min={2} max={256} step={2} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={compact(ordinary)} label="products, ordinary" />
          <DemoStat value={compact(winograd)} label="products, Winograd’s trick" tone="emerald" />
        </div>
        <DemoCallout tone={same ? 'emerald' : 'rose'}>
          {kind === 'numbers'
            ? <>The two answers agree, as they always do for numbers: the extra products cancel because y<sub>2</sub>x<sub>2</sub> = x<sub>2</sub>y<sub>2</sub>. For n × n matrices this needs n<sup>3</sup>/2 + n<sup>2</sup> products, about half.</>
            : same
              ? 'These happen to agree, which is rare; press New entries.'
              : <>The answers differ. Expanding (X<sub>1</sub> + Y<sub>2</sub>)(X<sub>2</sub> + Y<sub>1</sub>) gives Y<sub>2</sub>X<sub>2</sub> where X<sub>2</sub>Y<sub>2</sub> is needed, and for matrices the order matters. So this trick cannot be used on blocks, and its saving never compounds.</>}
        </DemoCallout>
        <DemoNote>Shmuel Winograd published the trick in 1968. Halving the products is a constant saving, not a better exponent, because it cannot be applied again inside itself.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
