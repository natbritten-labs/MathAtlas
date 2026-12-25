'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { letters, programs, simple } from '@/lib/proof-assistants/inhabit';
import { parseExpr } from '@/lib/proof-assistants/parser';
import { arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';
import { Board, Box, Caption, Stat, Stats, TextField, plural } from '../shared/Kit';
import { INK } from '../shared/palette';
import { ProgramTree } from '../shared/ProgramTree';

const PRESETS: readonly { text: string; note: string }[] = [
  { text: 'A → A', note: 'Knowing nothing about A, a program can only give back what it got.' },
  { text: 'A → A → A', note: 'Two proofs of one statement, and they are different programs. One keeps the first input and one keeps the second.' },
  { text: '(A → A) → A → A', note: 'Do it no times, once, twice, three times. These programs are the numbers 0, 1, 2, 3 and so on, as Alonzo Church wrote them in the 1930s.' },
  { text: '(A → B) → (B → C) → A → C', note: 'There is exactly one way to do it. The type says so much that it writes the program.' },
  { text: '(A → B → C) → (A → B) → A → C', note: 'There is one program again. Both functions need the A, so it is used twice.' },
  { text: 'A → B', note: 'Nothing. A program cannot make a B out of nowhere, so this is not a theorem.' },
  { text: '((A → B) → A) → A', note: 'No program at any length. This is Peirce’s law. It is true in ordinary logic, and its proof needs excluded middle or something as strong.' },
];
const CAP = 200;

export function ListThePrograms() {
  const [text, setText] = useState('(A → A) → A → A');
  const [uses, setUses] = useState(4);
  const found = useMemo((): { list: string[]; bad: number; error?: string } => {
    try {
      const t = simple(parseExpr(text));
      const list = programs(t, uses, CAP);
      const names = letters(t).join(' ');
      const report = checkFile(list.slice(0, 40).map((p, i) => `def f${i} (${names} : Type) : ${text} := ${p}`).join('\n'), arithmeticKernel());
      return { list, bad: report.syntax ? 1 : report.lines.filter((l) => !l.ok).length };
    } catch (e) {
      return { list: [], bad: 0, error: (e as Error).message };
    }
  }, [text, uses]);
  const preset = PRESETS.find((p) => p.text === text);
  const { list, error, bad } = found;
  return (
    <DemoFrame>
      <Board>
        <Stats>
          <Stat value={error ? '?' : list.length >= CAP ? `${CAP} or more` : list.length} label={`programs that use their inputs up to ${plural(uses, 'time')}`} tone={list.length ? INK.good : INK.bad} />
          <Stat value={error ? '?' : bad ? `${bad} refused` : list.length ? '✓' : '–'} label={`checked by the kernel${list.length > 40 ? ' (the first 40)' : ''}`} tone={bad ? INK.bad : INK.good} />
        </Stats>
        <Box tone={INK.known} title={text || 'No type yet'}>
          {list.length ? (
            <ol className="flex max-h-96 flex-wrap items-start gap-2 overflow-y-auto" tabIndex={0} aria-label="Programs">
              {list.slice(0, 40).map((p) => <li key={p} className="min-w-28 max-w-full flex-1 rounded-md p-2 text-center font-mono text-xs" style={{ border: `1px solid ${INK.faint}`, overflowWrap: 'anywhere' }}><ProgramTree text={p} />{p}</li>)}
            </ol>
          ) : <Caption>{error ? 'This is not a type that can be searched.' : 'No program of this length.'}</Caption>}
          {list.length > 40 && <Caption>Only the first 40 are shown.</Caption>}
        </Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Type" options={PRESETS.map((p) => ({ value: p.text, label: p.text }))} value={text} onValueChange={setText} />
        <TextField label="Or write a type with the letters A to D and arrows" value={text} onChange={setText} maxLength={60} error={error} />
        <LabeledSlider label="Longest program: uses of an input" value={uses} min={1} max={7} onValueChange={setUses} />
        <DemoCallout tone={error ? 'rose' : undefined}>
          {error ? 'Use the letters A, B, C and D, arrows and brackets.' : preset?.note ?? (list.length ? `The page has found ${list.length >= CAP ? 'more than it will list' : plural(list.length, 'program')}. Each one is a proof of the statement.` : 'No program was found up to this length. A longer one may exist.')}
        </DemoCallout>
        <DemoNote>In the drawings, each circle is an input being used, and whatever hangs below it is what it is given. Programs are listed in a fully worked-out form, so no two in the list do the same thing. In Lean’s universe of statements, two proofs of the same statement count as equal. Here the letters are types of data, where the difference matters.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
