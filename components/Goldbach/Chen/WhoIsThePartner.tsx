'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { factorNumber } from '@/lib/abc/factor';
import { chenBound, chenCount, kindOf, partners } from '@/lib/goldbach/sieve';
import { omegaTable } from '@/lib/twin-primes/omega';
import { Board, Caption, Key, PixelSvg, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const MAX = 40_000;
const COLOUR = { prime: INK.sum, two: INK.good, more: INK.slate } as const;

/** Take each prime p from n and ask what kind of number is left. */
export function WhoIsThePartner() {
  const [half, setHalf] = useState(500);
  const [at, setAt] = useState(3);
  const n = 2 * half;
  const omega = useMemo(() => omegaTable(MAX), []);
  const list = useMemo(() => partners(n, omega), [n, omega]);
  const c = chenCount(list);
  const i = Math.min(at, list.length - 1);
  const mine = list[i];
  const kind = kindOf(mine.omega);
  const factors = factorNumber(mine.m).flatMap(([p, e]) => Array<number>(e).fill(p));
  const shown = list.slice(0, 240);

  return (
    <DemoFrame>
      <Board>
        <p>
          {whole(n)} = <span className="font-mono font-semibold" style={{ color: INK.prime }}>{whole(mine.p)}</span> + <span className="font-mono font-semibold" style={{ color: COLOUR[kind] }}>{whole(mine.m)}</span>
          {kind !== 'prime' && <span style={{ color: INK.dim }}> and {whole(mine.m)} = {factors.map((f) => whole(f)).join(' · ')}</span>}
        </p>
        <Caption>One square for each prime p below n, coloured by what n − p turns out to be{list.length > shown.length ? ` (the first ${shown.length})` : ''}</Caption>
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(13px, 1fr))' }} role="img" aria-label={`${c.prime} primes, ${c.two} products of two primes, ${c.more} with more factors.`}>
          {shown.map((x, j) => <div key={x.p} title={`${x.p} + ${x.m}`} className="aspect-square rounded-[2px]" onClick={() => setAt(j)} style={{ background: COLOUR[kindOf(x.omega)], boxShadow: j === i ? `0 0 0 2px ${INK.picked}` : undefined }} />)}
        </div>
        <PixelSvg height={34} label="Shares of each kind.">
          {(w) => {
            let x = 0;
            return (['prime', 'two', 'more'] as const).map((k) => {
              const len = (w * c[k]) / list.length;
              const bar = <rect key={k} x={x} y={6} width={len} height={22} fill={COLOUR[k]} />;
              x += len;
              return bar;
            });
          }}
        </PixelSvg>
        <Key items={[[INK.sum, 'n − p is prime'], [INK.good, 'a product of two primes'], [INK.slate, 'three or more prime factors'], [INK.picked, 'your p']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Even number n" value={half} displayValue={whole(n)} min={10} max={MAX / 2} onValueChange={setHalf} />
        <LabeledSlider label="Prime p" value={i} displayValue={whole(mine.p)} min={0} max={list.length - 1} onValueChange={setAt} />
        <ActionButton onClick={() => { const next = list.findIndex((x, j) => j > i && x.omega <= 2); setAt(next < 0 ? list.findIndex((x) => x.omega <= 2) : next); }}>Next p that Chen would accept</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(c.prime)} label="prime partners (Goldbach)" />
          <DemoStat value={whole(c.prime + c.two)} label="with at most two factors (Chen)" tone="emerald" />
          <DemoStat value={chenBound(n).toFixed(0)} label="what Chen’s formula promises" tone="violet" />
        </div>
        <DemoCallout>
          {`${whole(c.prime + c.two)} of the ${whole(list.length)} primes leave a partner Chen would accept. ${c.two > c.prime ? `${whole(c.two)} of those are products of two primes, and his theorem cannot say that even one is a true prime.` : `Among numbers this small, ${c.two === c.prime ? 'half' : 'most'} of them are true primes.`}`}
        </DemoCallout>
        <DemoNote>The prime 2, primes that divide n, and p = n − 1 are left out. Chen’s formula, 0.67 𝔖(n)n/(2 log² n), is proved only for very large n.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
