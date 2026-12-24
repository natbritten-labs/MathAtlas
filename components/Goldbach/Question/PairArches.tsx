'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { pairsOf, primeTable } from '@/lib/goldbach/partitions';
import { Board, Chip, Key, PixelSvg, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const MAX = 400;
const TABLE = primeTable(MAX);

/** Every split of one even number, drawn as arches on the number line. */
export function PairArches() {
  const [n, setN] = useState(100);
  const [at, setAt] = useState(0);
  const pairs = useMemo(() => pairsOf(n, TABLE), [n]);
  const i = Math.min(at, pairs.length - 1);
  const [p, q] = pairs[i];
  const primes = useMemo(() => Array.from({ length: n }, (_, m) => m).filter((m) => TABLE[m]), [n]);

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(300, w * 0.55)} label={`The number line from 0 to ${n}. ${pairs.length} arches join pairs of primes that add to ${n}. The chosen pair is ${p} and ${q}.`}>
          {(w, h) => {
            const x = (v: number) => 14 + (v / n) * (w - 28);
            const base = h - 26;
            const squash = Math.min(1, (base - 12) / ((w - 28) / 2));
            const arch = (a: number, b: number) => {
              const r = (x(b) - x(a)) / 2;
              return a === b ? `M${x(a)},${base}v-14` : `M${x(a)},${base}A${r},${r * squash} 0 0 1 ${x(b)},${base}`;
            };
            return (
              <>
                {pairs.map(([a, b], k) => <path key={a} d={arch(a, b)} fill="none" stroke={INK.sum} strokeWidth={k === i ? 0 : 1.5} opacity={0.65} />)}
                <path d={arch(p, q)} fill="none" stroke={INK.picked} strokeWidth={3} />
                <line x1={x(0)} x2={x(n)} y1={base} y2={base} stroke={INK.slate} />
                {primes.map((m) => <line key={m} x1={x(m)} x2={x(m)} y1={base - 4} y2={base + 4} stroke={INK.prime} strokeWidth={n > 200 ? 1 : 2} />)}
                {[0, n / 2, n].map((m) => <text key={m} x={x(m)} y={h - 6} fontSize={12} fill={INK.dim} textAnchor={m === 0 ? 'start' : m === n ? 'end' : 'middle'}>{m}</text>)}
              </>
            );
          }}
        </PixelSvg>
        <p className="text-center">
          <Chip>{p}</Chip> + <Chip>{q}</Chip> = <Chip c={INK.sum} solid>{n}</Chip>
        </p>
        <Key items={[[INK.prime, 'primes'], [INK.sum, 'pairs that add up'], [INK.picked, 'the pair you are looking at']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Even number" value={n} min={4} max={MAX} step={2} onValueChange={(v) => { setN(v); setAt(0); }} />
        <LabeledSlider label="Which pair" value={i + 1} displayValue={`${i + 1} of ${pairs.length}`} min={1} max={Math.max(1, pairs.length)} onValueChange={(v) => setAt(v - 1)} />
        <div className="flex flex-wrap gap-2">
          {[12, 68, 98, 128, 210].map((v) => <ActionButton key={v} onClick={() => { setN(v); setAt(0); }}>{v}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(pairs.length)} label={pairs.length === 1 ? 'way to split it' : 'ways to split it'} />
          <DemoStat value={pairs[0][0]} label="smallest prime that works" />
        </div>
        <DemoCallout>
          {pairs.length === 1
            ? `${n} has a single split, ${p} + ${q}. Only 4, 6, 8 and 12 are this short of choices.`
            : n === 98
              ? 'With 98 you must skip 3, 5, 7, 11, 13 and 17 before a prime works: 19 + 79. No smaller even number makes you wait that long.'
              : n % 6 === 0
                ? `${n} has ${pairs.length} splits. Multiples of 6 tend to do well: compare ${n === MAX - 4 ? n - 2 : n + 2}, a neighbour with ${pairsOf(n + 2, TABLE).length || pairsOf(n - 2, TABLE).length}.`
                : `${n} has ${pairs.length} splits. All the arches share one centre, ${n / 2}, because the two primes in a pair are equally far from the middle.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
