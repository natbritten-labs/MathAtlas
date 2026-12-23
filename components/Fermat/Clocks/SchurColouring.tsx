'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SCHUR_NUMBERS, monochromeSums, schurColouring } from '@/lib/fermat/congruence';
import { primesUpTo } from '@/lib/langlands/arith';
import { powerName } from '@/lib/fermat/text';
import { Board, Key, superscript } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

const PRIMES = primesUpTo(199).filter((p) => p > 3);
type Mode = 'own' | 'cosets';

/** Colour 1, 2, 3, … yourself and try to avoid a + b = c in one colour; then let the n-th powers do the colouring. */
export function SchurColouring() {
  const [mode, setMode] = useState<Mode>('own');
  const [k, setK] = useState<2 | 3>(2);
  const [own, setOwn] = useState<readonly number[]>(() => Array(14).fill(-1));
  const [n, setN] = useState(3);
  const [i, setI] = useState(PRIMES.indexOf(31));
  const p = PRIMES[i];
  const schur = useMemo(() => schurColouring(n, p), [n, p]);

  const size = SCHUR_NUMBERS[k - 1] + 1;
  const cells = mode === 'own' ? own.slice(0, size) : Array.from(schur.colour.slice(1));
  const sums = mode === 'own' ? monochromeSums(cells) : schur.sum ? [schur.sum] : [];
  const sum = sums[0];
  const hot = new Set(sum ? [sum.a, sum.b, sum.c] : []);
  const painted = own.slice(0, size).filter((c) => c >= 0).length;
  const e = superscript(n);

  let callout: string;
  if (mode === 'own') {
    if (sum) callout = `${sum.a} + ${sum.b} = ${sum.c}, all in one colour. Change one of them.`;
    else if (painted < size)
      callout = `Tap the numbers to colour them. The aim is that no a + b = c has all three in one colour (a and b may be equal). ${painted ? `${painted} of ${size} done.` : `Can you colour 1 to ${size} with ${k} colours?`}`;
    else callout = 'Every number is coloured with no sum inside a colour.';
    if (!sum && painted === size - 1) callout = `You have coloured ${size - 1} numbers without a sum, and that is the most anyone can do. Whatever colour the last one takes, a sum appears.`;
  } else if (schur.sum && schur.solution) {
    const { a, b, c } = schur.sum;
    const s = schur.solution;
    callout = `${a} + ${b} = ${c} in one colour. Numbers of one colour differ by a factor that is a ${powerName(n)}. Divide the sum by ${a} modulo ${p} and all three terms become ${powerName(n)}s: ${s.x}${e} + ${s.y}${e} ≡ ${s.z}${e} (mod ${p}). None of them is 0.`;
  } else
    callout = `With ${schur.colours} colours on ${p - 1} numbers, there is no a + b = c in one colour. ${schur.colours <= 5 ? `That is only possible while p − 1 is at most ${SCHUR_NUMBERS[schur.colours - 1]}, the limit for ${schur.colours} colours.` : ''} Move to a larger prime and a sum has to appear.`;

  const colourOf = (c: number) => (c < 0 ? 'rgba(148,163,184,0.18)' : SERIES[c % SERIES.length]);
  return (
    <DemoFrame>
      <Board>
        <div className="flex flex-wrap gap-1" data-keyboard-scope>
          {cells.map((c, j) => {
            const v = j + 1;
            const style = { background: colourOf(c), color: c < 0 ? INK.text : INK.background, outline: hot.has(v) ? `3px solid ${mode === 'own' ? INK.fails : INK.picked}` : undefined };
            const cls = mode === 'own' ? 'h-11 w-11 rounded-md font-mono text-base font-bold' : 'inline-flex h-6 w-8 items-center justify-center rounded font-mono text-[11px]';
            return mode === 'own' ? (
              <button key={v} type="button" className={cls} style={style} aria-label={`Number ${v}, ${c < 0 ? 'no colour' : `colour ${c + 1}`}`} onClick={() => setOwn((o) => o.map((q, m) => (m === j ? (q + 2) % (k + 1) - 1 : q)))}>
                {v}
              </button>
            ) : (
              <span key={v} className={cls} style={style}>
                {v}
              </span>
            );
          })}
        </div>
        {mode === 'cosets' && <Key items={[[SERIES[0], `the ${n}${n === 3 ? 'rd' : 'th'} powers mod ${p}`], [INK.picked, 'outlined: a sum in one colour'], [SERIES[1], `other colours: the powers times a fixed number`]]} />}
      </Board>
      <DemoControls>
        <OptionGroup
          aria-label="Who colours"
          options={[
            { value: 'own', label: 'You colour' },
            { value: 'cosets', label: 'The powers colour' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'own' ? (
          <div className="flex flex-wrap items-center gap-2">
            <OptionGroup
              aria-label="Number of colours"
              options={[
                { value: 2, label: '2 colours, 1 to 5' },
                { value: 3, label: '3 colours, 1 to 14' },
              ]}
              value={k}
              onValueChange={(v) => {
                setK(v as 2 | 3);
                setOwn(Array(14).fill(-1));
              }}
            />
            <ActionButton onClick={() => setOwn(Array(14).fill(-1))}>Clear</ActionButton>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="Exponent n" value={n} min={3} max={8} onValueChange={setN} />
            <LabeledSlider label="Prime p" value={i} min={0} max={PRIMES.length - 1} displayValue={p} onValueChange={setI} />
          </div>
        )}
        <DemoCallout tone={mode === 'own' ? (sum ? 'rose' : 'emerald') : sum ? 'emerald' : 'amber'}>{callout}</DemoCallout>
        <DemoNote>With 1, 2, 3, 4 and 5 colours the longest possible runs are 1, 4, 13, 44 and 160. The last was found by Marijn Heule in 2017 with a computer proof of about two petabytes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
