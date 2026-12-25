'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { freivalds, product } from '@/lib/fast-multiplication/graphs';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, MatrixView } from '../shared/Kit';
import { INK } from '../shared/palette';

const N = 4;

/** Check a claimed product with random vectors, far cheaper than recomputing it. */
export function FreivaldsCheck() {
  const [seed, setSeed] = useState(5);
  const [planted, setPlanted] = useState(true);
  const [trials, setTrials] = useState<{ x: number[]; agree: boolean }[]>([]);
  const { a, b, c, wrongAt } = useMemo(() => {
    const r = makeRandom(seed);
    const m = () => Array.from({ length: N }, () => Array.from({ length: N }, () => Math.floor(r() * 7) - 3));
    const [a, b] = [m(), m()];
    const c = product(a, b);
    const wrongAt = Math.floor(r() * N * N);
    return { a, b, c, wrongAt };
  }, [seed]);
  const claimed = useMemo(() => c.map((row, i) => row.map((v, j) => (planted && i * N + j === wrongAt ? v + 1 : v))), [c, planted, wrongAt]);
  const rand = useMemo(() => makeRandom(seed * 101 + (planted ? 1 : 0)), [seed, planted]);
  const reset = () => setTrials([]);
  const test = (count: number) => setTrials((t) => [...t, ...Array.from({ length: count }, () => freivalds(a, b, claimed, rand))].slice(-200));
  const caught = trials.filter((t) => !t.agree).length;
  const last = trials[trials.length - 1];
  return (
    <DemoFrame>
      <Board>
        <Caption>Someone hands you C and claims C = A·B. Instead of multiplying, pick a random vector x of 0s and 1s and compare A(Bx) with Cx.</Caption>
        <div className="flex flex-wrap items-center gap-3">
          <MatrixView values={a.flat()} columns={N} colour={INK.a} label="A" size={28} />
          <span aria-hidden>×</span>
          <MatrixView values={b.flat()} columns={N} colour={INK.b} label="B" size={28} />
          <span aria-hidden>=?</span>
          <MatrixView values={claimed.flat()} columns={N} colour={INK.c} label="Claimed C" size={28} tint={(i) => (planted && i === wrongAt && trials.length > 0 && caught > 0 ? INK.wrong : undefined)} />
        </div>
        {last && (
          <p className="font-mono text-xs" style={{ color: INK.dim }}>
            last x = ({last.x.join(', ')}): {last.agree ? 'A(Bx) = Cx, no difference seen' : 'A(Bx) ≠ Cx, C is wrong'}
          </p>
        )}
        <div className="flex flex-wrap gap-1" aria-label="Results of the trials">
          {trials.map((t, i) => <span key={i} className="h-3 w-3 rounded-sm" style={{ background: t.agree ? INK.panel : INK.wrong }} />)}
        </div>
        <Key items={[[INK.panel, 'trial that saw no difference'], [INK.wrong, 'trial that caught an error']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => test(1)}>One trial</ActionButton>
          <ActionButton onClick={() => test(20)}>Twenty trials</ActionButton>
          <ToggleButton pressed={planted} onPressedChange={(p) => { setPlanted(p); reset(); }}>An error is planted in C</ToggleButton>
          <ActionButton onClick={() => { setSeed((s) => s + 1); reset(); }}>New matrices</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={trials.length} label="trials" />
          <DemoStat value={caught} label="caught an error" tone={caught ? 'rose' : 'emerald'} />
          <DemoStat value={trials.length ? (caught / trials.length).toFixed(2) : '–'} label="share caught" />
        </div>
        <DemoCallout>
          {!trials.length
            ? <>Run some trials. Each costs three matrix–vector products, about 3n<sup>2</sup> multiplications instead of n<sup>3</sup>.</>
            : caught
              ? `Caught in ${caught} of ${trials.length} trials. One catch proves C is wrong. With a wrong C, each trial catches it with probability at least 1/2.`
              : `No difference seen in ${trials.length} trials. If C were wrong, that would happen with probability at most 1/2 per trial, so at most ${(0.5 ** trials.length).toPrecision(2)} here.${planted ? '' : ' C is in fact right.'}`}
        </DemoCallout>
        <DemoNote>
          Rūsiņš Freivalds found this check in 1977. It cannot prove C is right, only make a mistake ever less likely, but it means a fast multiplication on an unreliable machine can be checked cheaply.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
