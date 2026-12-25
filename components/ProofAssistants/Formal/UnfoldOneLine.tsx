'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { print } from '@/lib/proof-assistants/print';
import { writeTerm } from '@/lib/proof-assistants/raw';
import { arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';
import { Board, Box, Code, Stat, Stats } from '../shared/Kit';
import { INK } from '../shared/palette';

const PROOFS = [
  { id: 'and', label: 'And, swapped', source: 'theorem swap (p q : Prop) (h : p ∧ q) : q ∧ p :=\n  And.intro (And.right h) (And.left h)' },
  { id: 'comm', label: 'm + n = n + m', source: 'theorem comm (m n : Nat) : m + n = n + m := by\n  induction n\n  rw [zero_add]\n  rfl\n  compute\n  rw [ih]\n  rw [succ_add]' },
  { id: 'use', label: 'Use a known fact', source: 'theorem ex (a b c : Nat) : a + b + c = c + (a + b) := add_comm (a + b) c' },
] as const;
const LEVELS = [
  { title: 'What a person writes', text: 'Whatever can be guessed is left out.' },
  { title: 'The gaps filled in', text: 'The elaborator has worked out every type and turned each move into a piece of proof. It may guess. Nothing depends on its being right.' },
  { title: 'Nothing left unsaid', text: 'Now every argument is written, and every sign is a plain name. This is the text the kernel judges.' },
  { title: 'As another program reads it', text: 'One symbol after another, with numbers for variables. Numbers count binders outwards, so no name can be confused with another. A second checker can start from here.' },
] as const;

export function UnfoldOneLine() {
  const [id, setId] = useState<string>('and');
  const [level, setLevel] = useState(0);
  const proof = PROOFS.find((p) => p.id === id)!;
  const forms = useMemo(() => {
    const d = checkFile(proof.source, arithmeticKernel()).lines[0].decl!;
    if (d.k !== 'def') throw new Error('a theorem is expected');
    return [proof.source, `${print(d.value)}\n  : ${print(d.type)}`, `${print(d.value, { full: true })}\n  : ${print(d.type, { full: true })}`, `${writeTerm(d.value).join(' ')} : ${writeTerm(d.type).join(' ')}`];
  }, [proof]);
  const text = forms[level];
  const shown = text.length > 1500 ? `${text.slice(0, 1500)} …` : text;
  const most = Math.max(...forms.map((f) => f.length));
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.type} title={LEVELS[level].title}>
          <div className="max-h-72 overflow-y-auto" tabIndex={0} role="region" aria-label={LEVELS[level].title}><Code text={shown} plain={level === 3} /></div>
        </Box>
        <div className="space-y-1.5" role="img" aria-label={`Length in characters: ${forms.map((f) => f.length).join(', ')}`}>
          {forms.map((f, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              <span className="w-36 shrink-0" style={{ color: i === level ? INK.text : INK.dim }}>{LEVELS[i].title}</span>
              <span className="h-3 rounded-sm" style={{ width: `${Math.max(1, (f.length / most) * 45)}%`, background: i === level ? INK.type : INK.faint }} />
              <span className="font-mono" style={{ color: INK.dim }}>{f.length.toLocaleString('en-US')}</span>
            </div>
          ))}
        </div>
        <Stats>
          <Stat value={proof.source.length} label="characters written" />
          <Stat value={text.length.toLocaleString('en-US')} label="characters at this level" tone={INK.type} />
          <Stat value={`${(text.length / proof.source.length).toFixed(1)}×`} label="as long as the original" />
        </Stats>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Proof" options={PROOFS.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={setId} />
        <LabeledSlider label="How much is spelled out" value={level} min={0} max={3} displayValue={LEVELS[level].title} onValueChange={setLevel} />
        <DemoCallout>{LEVELS[level].text}</DemoCallout>
        {text.length > 1500 && <DemoNote>Only the first 1,500 characters are shown.</DemoNote>}
      </DemoControls>
    </DemoFrame>
  );
}
