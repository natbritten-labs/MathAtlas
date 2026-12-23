'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { countSolutions, powerTable } from '@/lib/fermat/congruence';
import { primesUpTo } from '@/lib/langlands/arith';
import { num } from '@/lib/fermat/text';
import { CellGrid } from '../shared/CellGrid';
import { Board, Ink, Key, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const PRIMES = primesUpTo(113);

/** Which pairs x, y have xⁿ + yⁿ ≡ zⁿ on a clock with p hours. */
export function CongruenceGrid() {
  const [n, setN] = useState(3);
  const [i, setI] = useState(5);
  const [pick, setPick] = useState({ x: 1, y: 1 });
  const p = PRIMES[i];
  const x = Math.min(pick.x, p - 1);
  const y = Math.min(pick.y, p - 1);
  const table = useMemo(() => powerTable(n, p), [n, p]);
  const count = useMemo(() => countSolutions(n, p), [n, p]);
  const roots = useMemo(() => {
    const r = new Map<number, number>();
    table.forEach((v, z) => {
      if (!r.has(v)) r.set(v, z);
    });
    return r;
  }, [table]);
  const colour = useCallback(
    (a: number, b: number) => {
      const s = (table[a] + table[b]) % p;
      if (!roots.has(s)) return 'rgba(148,163,184,0.10)';
      return a === 0 || b === 0 || s === 0 ? 'rgba(148,163,184,0.38)' : INK.z;
    },
    [table, roots, p],
  );
  const s = (table[x] + table[y]) % p;
  const z = roots.get(s);
  const e = superscript(n);
  const barren = count.nontrivial === 0;
  const set = (nn: number, pp: number) => {
    setN(nn);
    setI(PRIMES.indexOf(pp));
    setPick({ x: 1, y: 1 });
  };

  return (
    <DemoFrame>
      <Board>
        <CellGrid from={0} count={p} colour={colour} picked={{ x, y }} onPick={(a, b) => setPick({ x: a, y: b })} label={`Pairs x, y modulo ${p}; green where x to the ${n} plus y to the ${n} is a non-zero ${n}-th power.`} max={380} />
        <Key items={[[INK.z, 'a real solution: none of x, y, z is 0'], ['rgba(148,163,184,0.5)', 'only with a 0'], ['rgba(148,163,184,0.22)', 'no solution'], [INK.picked, 'your pair']]} />
        <p className="text-center font-serif text-base sm:text-lg">
          <Ink c={INK.x}>{x}{e}</Ink> + <Ink c={INK.y}>{y}{e}</Ink> ≡ {s} {z === undefined ? <Ink c={INK.fails}>not {[8, 11].includes(n) ? 'an' : 'a'} {n}{n === 3 ? 'rd' : n === 2 ? 'nd' : 'th'} power</Ink> : <>≡ <Ink c={INK.z}>{z}{e}</Ink></>} (mod {p})
        </p>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Exponent n" value={n} min={2} max={12} onValueChange={setN} />
          <LabeledSlider label="Hours on the clock, a prime p" value={i} min={0} max={PRIMES.length - 1} displayValue={p} onValueChange={setI} />
          <LabeledSlider label="x" value={x} min={0} max={p - 1} onValueChange={(v) => setPick({ x: v, y })} />
          <LabeledSlider label="y" value={y} min={0} max={p - 1} onValueChange={(v) => setPick({ x, y: v })} />
        </div>
        <div className="flex flex-wrap gap-2">
          {[[3, 7], [3, 19], [5, 11], [5, 31], [6, 61], [7, 71]].map(([a, b]) => (
            <ActionButton key={`${a}-${b}`} onClick={() => set(a, b)}>
              n = {a}, p = {b}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={num(count.nontrivial * (p - 1))} label="solutions x, y, z with no 0 among them" alarming={barren} />
          <DemoStat value={roots.size - 1} label="different non-zero powers" />
        </div>
        <DemoCallout tone={barren ? 'rose' : 'emerald'}>
          {barren
            ? `No green at all. On this clock, xⁿ + yⁿ ≡ zⁿ forces a 0, so ${p} would have to divide one of x, y, z in any true solution. That is a real restriction, and it took one small table. Could enough clocks like this finish the proof? Try larger p.`
            : `There are solutions with no 0 here, so this clock gives no reason why ordinary whole numbers should fail. A true solution would have to pass every clock, and passing this one is easy.`}
        </DemoCallout>
        <DemoNote>x and y run over 0, 1, …, p − 1 and the colour depends only on remainders modulo p. A solution of the congruence is not a solution of Fermat’s equation.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
