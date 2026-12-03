'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { freshSeed, seededRng, shuffle } from '@/lib/crypto/random';
import { oddPart, oddPartHoles } from '@/lib/set-theory/bijective';
import { INK } from '../shared/canvas';

/**
 * Pick numbers from 1…2n. Each number is 2ⁱ·q with q odd, and goes into the hole labelled q; there
 * are only n odd numbers below 2n, so n + 1 picks put two numbers in one hole, and of two numbers
 * with the same odd part the smaller divides the larger.
 */

const DEFAULT_N = 5;
const DEFAULT_PICKS = [3, 5, 7, 8, 9, 10];

export function DivisorPanel() {
  const [n, setN] = useState(DEFAULT_N);
  const [chosen, setChosen] = useState<number[]>(DEFAULT_PICKS);

  const { holes, pair } = useMemo(() => oddPartHoles(chosen, n), [chosen, n]);
  const numbers = Array.from({ length: 2 * n }, (_, i) => i + 1);

  const toggle = (k: number) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
  const changeN = (v: number) => {
    setN(v);
    setChosen((c) => c.filter((k) => k <= 2 * v));
  };
  const pickRandom = () => {
    const rng = seededRng(freshSeed());
    setChosen(shuffle(rng, numbers).slice(0, n + 1));
  };

  const inPair = (k: number) => !!pair && (pair[0] === k || pair[1] === k);
  const count = chosen.length;

  return (
    <>
      <div className="space-y-4 p-3 md:p-4">
        <div>
          <div className="mb-1.5 text-xs text-muted-foreground">Press numbers to pick them from 1 to {2 * n}</div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(2.6rem,1fr))] gap-1.5" role="group" aria-label={`The numbers 1 to ${2 * n}`}>
            {numbers.map((k) => {
              const on = chosen.includes(k);
              const colour = inPair(k) ? INK.bad : on ? INK.a : INK.universe;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${k}${on ? ', picked' : ''}, odd part ${oddPart(k)}`}
                  onClick={() => toggle(k)}
                  className="h-10 rounded-md border-2 font-mono text-sm font-bold tabular-nums"
                  style={{ borderColor: colour, background: on ? `${colour}33` : 'transparent', color: on ? '#f8fafc' : INK.dim }}
                >
                  {k}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl p-3" style={{ background: INK.background }}>
          <div className="mb-2 text-xs" style={{ color: INK.b }}>
            {n} holes, one for each odd number q below {2 * n}: hole q holds q, 2q, 4q, …
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {holes.map((inHole, h) => {
              const q = 2 * h + 1;
              const family: number[] = [];
              for (let x = q; x <= 2 * n; x *= 2) family.push(x);
              const crowded = inHole.length >= 2;
              const colour = crowded ? INK.bad : INK.b;
              return (
                <div
                  key={q}
                  className="rounded-lg border-2 p-2"
                  style={{ borderColor: colour, background: crowded ? INK.badSoft : INK.bSoft }}
                  aria-label={`Hole ${q}: ${family.join(', ')}. Picked here: ${inHole.length ? inHole.join(', ') : 'none'}.`}
                  role="group"
                >
                  <div className="mb-1 font-mono text-xs" style={{ color: colour }}>
                    odd part {q}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {family.map((x) => {
                      const on = inHole.includes(x);
                      return (
                        <span
                          key={x}
                          className="inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded-full px-1 font-mono text-xs tabular-nums"
                          style={{
                            background: on ? (crowded ? INK.bad : INK.a) : 'transparent',
                            color: on ? INK.background : INK.dim,
                            border: on ? 'none' : `1px dashed ${INK.muted}`,
                            fontWeight: on ? 700 : 400,
                          }}
                        >
                          {x}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count} label="numbers picked" />
          <DemoStat value={n} label="holes (odd parts)" />
          <DemoStat value={pair ? `${pair[0]} | ${pair[1]}` : '—'} label="a pair dividing one another" alarming={!!pair} />
        </div>
        <DemoCallout>
          {pair
            ? `${pair[0]} and ${pair[1]} land in the same hole: both are ${oddPart(pair[0])} times a power of 2, so ${pair[0]} divides ${pair[1]} (${pair[1]} = ${pair[1] / pair[0]} × ${pair[0]}).${count > n ? ` With ${count} picks and only ${n} holes this was bound to happen.` : ''}`
            : count > n
              ? 'Impossible: more picks than holes always gives a pair.'
              : `No two picks share a hole yet. With at most ${n} picks that can last, for example ${n + 1}, …, ${2 * n}; pick one more number and it cannot.`}
        </DemoCallout>
      </div>
      <DemoControls>
        <LabeledSlider label="n (numbers 1 to 2n)" value={n} min={1} max={10} onValueChange={changeN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={pickRandom}>
            Pick n + 1 at random
          </ActionButton>
          <ActionButton onClick={() => setChosen(numbers.filter((k) => k > n))}>Pick the top half (n numbers, no pair)</ActionButton>
          <ActionButton onClick={() => setChosen([])}>Clear</ActionButton>
        </div>
        <DemoNote>
          Picked numbers are sky; each drops into the hole of its odd part (amber). A hole holding two picks turns rose, and its two smallest picks are the dividing
          pair.
        </DemoNote>
      </DemoControls>
    </>
  );
}
