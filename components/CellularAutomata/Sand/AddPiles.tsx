'use client';

import React, { useMemo, useState } from 'react';
import { addPiles, grainsIn, identityPile, isRecurrent, logRecurrent, newPile, samePile, settleFast, type Pile } from '@/lib/cellular-automata/sandpile';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, count } from '../shared/Kit';
import { paintSand } from './colours';

type Id = 'zero' | 'full' | 'twos' | 'used' | 'middle';
const PILES: Record<Id, string> = { zero: 'The pile that changes nothing', full: 'Three everywhere', twos: 'Two everywhere', used: 'A pile after long use', middle: 'One heap in the middle' };
function make(id: Id, n: number, seed: number): Pile {
  if (id === 'zero') return identityPile(n, n);
  const p = newPile(n, n, id === 'full' ? 3 : id === 'twos' ? 2 : 0);
  if (id === 'middle') p.grains[(n * n) >> 1] = Math.floor(n * n * 0.9);
  if (id === 'used') {
    const random = mulberry(seed);
    p.grains.fill(3);
    for (let k = 0; k < n * n; k++) p.grains[Math.floor(random() * n * n)]++;
  }
  settleFast(p);
  return p;
}

export function AddPiles() {
  const [n, setN] = useState(65);
  const [a, setA] = useState<Id>('used');
  const [b, setB] = useState<Id>('zero');
  const [seed, setSeed] = useState(1);
  const [A, B, E] = useMemo(() => [make(a, n, seed), make(b, n, seed + 50), identityPile(n, n)], [a, b, n, seed]);
  const sum = useMemo(() => addPiles(A, B), [A, B]);
  const [kept, both] = [samePile(sum, A), samePile(sum, B)];
  const back = isRecurrent(A);
  const board = (p: Pile, name: string) => <CellBoard width={n} height={n} read={() => p.grains} colours={paintSand} redraw={p} label={name} />;
  const digits = Math.floor(logRecurrent(n, n)) + 1;
  const pick = (value: Id, set: (v: Id) => void, name: string) => (
    <select aria-label={name} value={value} onChange={(e) => set(e.target.value as Id)} className="w-full min-w-0 rounded-md border bg-background px-2 py-1 text-base sm:text-sm">
      {(Object.keys(PILES) as Id[]).map((k) => <option key={k} value={k}>{PILES[k]}</option>)}
    </select>
  );
  return (
    <DemoFrame>
      <div className="mx-auto w-full max-w-[520px]">{board(E, `The pile that changes nothing, on a table ${n} squares wide`)}</div>
      <p className="px-4 pt-2 text-center text-xs text-muted-foreground">The pile that changes nothing, on a table of {n} × {n}</p>
      <DemoControls>
        <LabeledSlider label="Size of the table" min={9} max={129} step={2} value={n} displayValue={`${n} × ${n}`} onValueChange={setN} />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1"><p className="text-xs text-muted-foreground">First pile</p>{pick(a, setA, 'First pile')}{board(A, 'First pile')}</div>
          <div className="space-y-1"><p className="text-xs text-muted-foreground">plus the second pile</p>{pick(b, setB, 'Second pile')}{board(B, 'Second pile')}</div>
          <div className="space-y-1"><p className="text-xs text-muted-foreground">gives, after toppling</p><p className="py-1 text-sm">{kept ? 'the first pile again' : both ? 'the second pile again' : 'a new pile'}</p>{board(sum, 'The sum of the two piles')}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setSeed(seed + 1)}>Other sand</ActionButton>
          <OptionGroup aria-label="Table sizes worth a look" value={n} onValueChange={setN} options={[33, 65, 101, 129].map((v) => ({ value: v, label: `${v}` }))} />
        </div>
        <DemoCallout>
          {b === 'zero'
            ? kept
              ? `${count(grainsIn(B))} grains were added, and after the avalanches the first pile is back, grain for grain. The patterned pile plays the part of zero.`
              : 'The first pile has changed. The patterned pile acts as zero only for piles that turn up again and again when sand keeps falling, and this one is not among them.'
            : both ? 'The sum is the second pile again. So here the first pile acts as zero.' : `Put the piles on top of each other and let them topple. ${back ? 'The first pile is one that turns up again and again when sand keeps falling.' : 'The first pile is one that never comes back once enough sand has fallen.'}`}
        </DemoCallout>
        <DemoNote>On this table the piles that keep coming back form a group, and their number has {count(digits)} digits. The patterned pile is worked out as (6 − (6)°)°, where 6 means six grains on every square and ° means “let it topple”.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
