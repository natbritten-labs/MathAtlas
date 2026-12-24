'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { shorReading, type Pauli } from '@/lib/codes/qubits';
import { makeRng, sample } from '@/lib/codes/random';
import { Board, Caption, Key, WRAP_STAT, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const NEXT: Record<Pauli, Pauli> = { I: 'X', X: 'Z', Z: 'Y', Y: 'I' };
const WORD: Record<Pauli, string> = { I: 'no error', X: 'bit flip', Z: 'sign flip', Y: 'both flips' };
const TEXT: Record<Pauli, string> = { I: '·', X: 'bit', Z: 'sign', Y: 'both' };
const clean = (): Pauli[] => new Array<Pauli>(9).fill('I');
const start = (): Pauli[] => clean().map((e, i) => (i === 4 ? 'Y' : e));

/** How many of the patterns with one or two damaged qubits the decoder survives. */
const TALLY = (() => {
  const kinds: Pauli[] = ['X', 'Y', 'Z'];
  const one = { good: 0, all: 0 };
  const two = { good: 0, all: 0 };
  for (let a = 0; a < 9; a++) for (const p of kinds) {
    const e = clean();
    e[a] = p;
    one.all++;
    if (shorReading(e).left === 'I') one.good++;
    for (let b = a + 1; b < 9; b++) for (const q of kinds) {
      const f = [...e];
      f[b] = q;
      two.all++;
      if (shorReading(f).left === 'I') two.good++;
    }
  }
  return { one, two };
})();

/** Shor's nine-qubit code, tracked through its error patterns. */
export function NineQubits() {
  const [errors, setErrors] = useState<Pauli[]>(start);
  const [seed, setSeed] = useState(1);
  const reading = useMemo(() => shorReading(errors), [errors]);
  const count = errors.filter((e) => e !== 'I').length;
  const { left, bitChecks, signChecks, bitFix, signFix } = reading;
  const objections = [...bitChecks, ...signChecks].filter(Boolean).length;
  const scatter = () => {
    const rng = makeRng(seed);
    const e = clean();
    for (const i of sample(9, 2, rng)) e[i] = (['X', 'Y', 'Z'] as const)[Math.floor(rng() * 3)];
    setSeed(seed + 1);
    setErrors(e);
  };
  const lamp = (on: number, text: string, key: React.Key) => (
    <span key={key} className="rounded px-2 py-1 text-xs" style={{ background: on ? INK.hit : INK.panel, color: on ? INK.background : INK.dim }}>{text}</span>
  );

  return (
    <DemoFrame>
      <Board>
        <Caption>Nine qubits in three blocks. Press one to change what has happened to it.</Caption>
        <div className="flex flex-wrap items-center gap-2">
          {[0, 1, 2].map((b) => (
            <React.Fragment key={b}>
              <div className="w-full rounded border p-2 sm:w-auto sm:flex-1" style={{ borderColor: signFix === b ? INK.picked : INK.faint }}>
                <div className="grid grid-cols-3 gap-1.5">
                  {[0, 1, 2].map((k) => {
                    const i = 3 * b + k;
                    const e = errors[i];
                    return (
                      <button key={i} type="button" onClick={() => setErrors(errors.map((x, j) => (j === i ? NEXT[x] : x)))} aria-label={`Qubit ${i + 1}: ${WORD[e]}. Press to change.`}
                        className="h-14 rounded font-semibold focus-visible:outline-2 focus-visible:outline-yellow-300"
                        style={{ background: e === 'I' ? INK.panel : INK.hit, color: e === 'I' ? INK.data : INK.background, border: `2px solid ${bitFix[b] === i ? INK.picked : 'transparent'}` }}>
                        {i + 1}
                        <span className="block text-xs">{TEXT[e]}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {lamp(bitChecks[2 * b], `${3 * b + 1} and ${3 * b + 2} ${bitChecks[2 * b] ? 'differ' : 'agree'}`, 'a')}
                  {lamp(bitChecks[2 * b + 1], `${3 * b + 2} and ${3 * b + 3} ${bitChecks[2 * b + 1] ? 'differ' : 'agree'}`, 'b')}
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {lamp(signChecks[0], `signs of blocks 1 and 2 ${signChecks[0] ? 'differ' : 'agree'}`, 's')}
          {lamp(signChecks[1], `signs of blocks 2 and 3 ${signChecks[1] ? 'differ' : 'agree'}`, 't')}
        </div>
        <Key items={[[INK.hit, 'an error, or a check that objects'], [INK.picked, 'outlined: qubit or block the decoder will repair']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={scatter}>Two errors at random</ActionButton>
          <ActionButton onClick={() => setErrors(clean())}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${objections} of 8`} label="checks objecting" tone={objections ? 'rose' : 'emerald'} />
          <DemoStat className={WRAP_STAT} value={`${TALLY.one.good} of ${TALLY.one.all}`} label="single errors repaired" tone="emerald" />
          <DemoStat className={WRAP_STAT} value={`${TALLY.two.good} of ${TALLY.two.all}`} label="double errors repaired" tone="amber" />
        </div>
        <DemoCallout tone={left === 'I' ? (count ? 'emerald' : undefined) : 'rose'}>
          {count === 0
            ? 'All eight checks agree. Damage a qubit: press it again for a sign flip, and again for both.'
            : left !== 'I'
              ? `The decoder made its repairs and every check is now content, but the protected qubit has suffered a ${left === 'Y' ? 'bit flip and a sign flip' : left === 'X' ? 'flip of its bit' : 'flip of its sign'}. ${plural(count, 'error')} here ${count === 1 ? 'was' : 'were'} too many.`
              : objections === 0
                ? 'No check objects, and rightly so. Together these errors have no effect on the state, as with two sign flips in one block. An ordinary code has nothing like it.'
                : count === 1
                  ? `${bitFix.some((v) => v !== null) ? 'The checks inside a block find the flipped bit. ' : ''}${signFix !== null ? `The checks between blocks find the block with the wrong sign. They cannot say which of its three qubits is to blame, and it does not matter: repairing any of them has the same effect.` : ''}`
                  : `${plural(count, 'error')}, and the protected qubit has come through. They fell where separate checks could deal with them.`}
        </DemoCallout>
        <DemoNote>A sign flip turns a|0⟩ + b|1⟩ into a|0⟩ − b|1⟩. It has no counterpart in ordinary bits. Partial errors need no separate treatment, because asking the checks turns them into whole ones.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
