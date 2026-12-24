'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { primeTable } from '@/lib/goldbach/partitions';
import { density, firstMissing, sumset } from '@/lib/goldbach/schnirelmann';
import { Board, Caption, Key, PixelSvg, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

type Base = 'primes' | 'pairs' | 'squares' | 'triangles' | 'thirds';
const N = 2000;
const CELLS = 400;
const tick = (f: (k: number) => number) => {
  const s = new Uint8Array(N + 1);
  for (let k = 0; f(k) <= N; k++) s[f(k)] = 1;
  return s;
};
const withPrimes = () => {
  const s = primeTable(N);
  s[0] = s[1] = 1;
  return s;
};
const BASES: Record<Base, { label: string; make: () => Uint8Array; name: string }> = {
  primes: { label: 'Primes, with 0 and 1', make: withPrimes, name: 'the primes with 0 and 1' },
  pairs: { label: 'Sums of two of those', make: () => sumset(withPrimes(), withPrimes()), name: 'sums of up to two primes and 1s' },
  squares: { label: 'Squares', make: () => tick((k) => k * k), name: 'the squares' },
  triangles: { label: 'Triangular numbers', make: () => tick((k) => (k * (k + 1)) / 2), name: 'the triangular numbers' },
  thirds: { label: '0, 1, 4, 7, 10, …', make: () => { const s = tick((k) => 3 * k + 1); s[0] = 1; return s; }, name: 'the numbers 1, 4, 7, 10 and so on, with 0' },
};

/** Add a set to itself again and again and watch its Schnirelmann density. */
export function DensityGrows() {
  const [base, setBase] = useState<Base>('thirds');
  const [copies, setCopies] = useState(1);
  const layers = useMemo(() => {
    const A = BASES[base].make();
    const out = [A];
    while (out.length < 6) out.push(sumset(out[out.length - 1], A));
    return out.map((set) => ({ set, ...density(set), missing: firstMissing(set) }));
  }, [base]);
  const me = layers[copies - 1];
  const s = layers[0].value;
  const promise = 1 - (1 - s) ** copies;

  return (
    <DemoFrame>
      <Board>
        <Caption>Whole numbers 1 to {CELLS}: which are {copies === 1 ? 'in the set' : `sums of at most ${copies} members`}?</Caption>
        <div className="grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(11px, 1fr))' }} role="img" aria-label={me.missing ? `The first number missing is ${me.missing}.` : `Every number up to ${N} is reached.`}>
          {Array.from({ length: CELLS }, (_, i) => i + 1).map((n) => <div key={n} title={String(n)} className="aspect-square rounded-[2px]" style={{ background: me.set[n] ? INK.sum : INK.faint, boxShadow: n === me.missing ? `0 0 0 2px ${INK.picked}` : undefined }} />)}
        </div>
        <Caption>Density for one to six copies</Caption>
        <PixelSvg height={130} label={`Densities ${layers.map((l) => l.value.toFixed(3)).join(', ')}.`}>
          {(w, h) => {
            const step = (w - 20) / 6;
            const y = (v: number) => h - 20 - v * (h - 44);
            return layers.map((l, i) => (
              <g key={i} fontSize={12}>
                <rect x={10 + i * step + 6} width={step - 12} y={y(l.value)} height={h - 20 - y(l.value)} fill={i + 1 === copies ? INK.picked : INK.sum} />
                <line x1={10 + i * step + 2} x2={10 + (i + 1) * step - 2} y1={y(1 - (1 - s) ** (i + 1))} y2={y(1 - (1 - s) ** (i + 1))} stroke={INK.model} strokeWidth={2.5} />
                <text x={10 + (i + 0.5) * step} y={h - 5} textAnchor="middle" fill={INK.dim}>{i + 1}</text>
                <text x={10 + (i + 0.5) * step} y={Math.min(y(l.value), y(1 - (1 - s) ** (i + 1))) - 6} textAnchor="middle" fill={INK.text}>{l.value.toFixed(2)}</text>
              </g>
            ));
          }}
        </PixelSvg>
        <Key items={[[INK.sum, 'reached, and its density'], [INK.model, 'Schnirelmann’s promise: at least this much'], [INK.picked, 'your choice, and the first number missing']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Set to add" value={base} onValueChange={setBase} options={(Object.keys(BASES) as Base[]).map((b) => ({ value: b, label: BASES[b].label }))} />
        <LabeledSlider label="Copies added together" value={copies} min={1} max={6} onValueChange={setCopies} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={me.value.toFixed(3)} label={me.value === 1 ? 'density' : `density, reached at ${whole(me.at)}`} />
          <DemoStat value={promise.toFixed(3)} label="promised by Schnirelmann" tone="violet" />
          <DemoStat value={me.missing || 'none'} label={`first number missing, up to ${whole(N)}`} />
        </div>
        <DemoCallout>
          {me.value === 1
            ? `${copies === 1 ? 'This set' : `${copies} copies of ${BASES[base].name}`} already reach every number up to ${whole(N)}.${base === 'squares' ? ' Four squares are enough for every number, as Lagrange proved in 1770.' : base === 'triangles' ? ' Three are enough for every number, as Gauss proved in 1796.' : ''}`
            : base === 'primes' && copies === 1
              ? `The density of the primes looks like ${me.value.toFixed(3)} here, but it sinks to 0 as you look further, so the promise starts from nothing. Schnirelmann’s trick was to begin with sums of two primes, and prove that their density is above 0.`
              : (base === 'squares' && copies <= 2) || (base === 'triangles' && copies <= 2)
                ? `The lowest share is ${me.value.toFixed(3)} up to ${whole(N)}, and it sinks to 0 as you look further. ${copies === 1 ? 'One copy' : 'Even two copies'} of ${BASES[base].name} have density 0. Sums of three have positive density, and the argument could start there.`
                : `Density ${me.value.toFixed(3)} means that from 1 up to any n in this range, at least ${(100 * me.value).toFixed(1)}% of the numbers are reached. Add another copy: the density can only grow, and once it passes one half, one more doubling reaches everything.`}
        </DemoCallout>
        <DemoNote>0 belongs to every set here, so adding several copies includes sums of fewer. Densities are the lowest share seen up to {whole(N)}. The true value looks at all numbers and may be smaller.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
