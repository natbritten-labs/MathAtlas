'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { Board, Box, Caption, Code, Verdicts } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useCheck } from '../shared/useCheck';

const LAST = 5;
/** A property of numbers as a definition by cases. Beyond the last number it is false. */
function definition(holds: readonly boolean[]): string {
  const word = (b: boolean) => (b ? 'True' : 'False');
  const names = 'abcdefg';
  const at = (i: number, on: string, indent: string): string => (i > LAST ? 'False' : `match ${on} with\n${indent}| zero => ${word(holds[i])}\n${indent}| succ ${names[i]} ${names[i]}_ih => ${at(i + 1, names[i], `${indent}  `)}`);
  return `def P (n : Nat) : Prop := ${at(0, 'n', '  ')}`;
}

export function TellThemApart() {
  const [holds, setHolds] = useState([true, false, true, false, true, false]);
  const [m, setM] = useState(0);
  const [n, setN] = useState(1);
  const forward = holds[m] && !holds[n];
  const theorem = `theorem apart : ${m} ≠ ${n} :=\n  fun h => ${forward || !holds[n] ? 'rewrite_back' : 'rewrite'} P h True.intro`;
  const report = useCheck(`${definition(holds)}\n${theorem}`);
  const ok = report.lines.length === 2 && report.lines.every((l) => l.ok);
  return (
    <DemoFrame>
      <Board>
        <Caption>P is a property that you choose. Press a number to switch it.</Caption>
        <div role="group" aria-label="The property P" className="grid grid-cols-6 gap-2">
          {holds.map((v, i) => (
            <button key={i} type="button" aria-pressed={v} aria-label={`P of ${i} is ${v ? 'true' : 'false'}`} onClick={() => setHolds(holds.map((x, j) => (j === i ? !x : x)))} className="rounded-md py-2 text-center font-mono focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: v ? INK.good : INK.panel, color: v ? INK.background : INK.text, border: `2px solid ${i === m || i === n ? INK.picked : 'transparent'}` }}>
              <span className="block text-lg font-bold">{i}</span>
              <span className="block text-[11px]">{v ? 'true' : 'false'}</span>
            </button>
          ))}
        </div>
        <Box tone={INK.type} title="The proof"><Code text={theorem} /></Box>
        <Verdicts report={report} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="First number" value={m} min={0} max={LAST} onValueChange={setM} />
          <LabeledSlider label="Second number" value={n} min={0} max={LAST} onValueChange={setN} />
        </div>
        <DemoCallout tone={ok ? 'emerald' : m === n ? 'rose' : undefined}>
          {ok ? `P is true of ${holds[m] ? m : n} and false of ${holds[m] ? n : m}. If the two were equal, you could carry the truth of one over to the other and prove False. So they are not equal.`
            : m === n ? `A property says one thing about ${m}. It cannot be true of ${m} and false of ${m}, so no choice of P will prove this. That is as it should be.`
              : `P says the same about ${m} and ${n}, so it cannot tell them apart. Change it at one of them.`}
        </DemoCallout>
        <DemoNote>That 0 is not 1 is a theorem in Lean, too, and it is proved in this way: by a property defined by cases, true at one and false at the other.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
