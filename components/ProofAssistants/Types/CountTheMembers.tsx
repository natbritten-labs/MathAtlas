'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Position } from '@/lib/proof-assistants/game';
import { members } from '@/lib/proof-assistants/inhabit';
import { type Expr, parseExpr } from '@/lib/proof-assistants/parser';
import { proveAll } from '@/lib/proof-assistants/search';
import { basicKernel } from '@/lib/proof-assistants/session';
import { Board, Box, Caption, Stat, Stats, TextField } from '../shared/Kit';
import { INK } from '../shared/palette';

const PRESETS = ['A → B', 'A ∧ B → B ∧ A', 'A ∨ B → A', 'A → B → A', '(A → B) → ¬B → ¬A', 'A ∨ ¬A', '¬¬A → A', '(A → B) ∨ (B → A)'];
const NAMES = ['A', 'B', 'C'] as const;
const CASES = [0, 1].flatMap((a) => [0, 1].flatMap((b) => [0, 1].map((c) => ({ A: a, B: b, C: c }))));
const usesLetter = (text: string, x: string) => new RegExp(`\\b${x}\\b`).test(text);
const write = (n: number) => (!Number.isFinite(n) ? 'too many to write' : n >= 1e7 ? `about 10^${Math.floor(Math.log10(n))}` : n.toLocaleString('en-US'));

export function CountTheMembers() {
  const [text, setText] = useState('A → B');
  const [sizes, setSizes] = useState({ A: 2, B: 3, C: 1 });
  const read = useMemo((): { e?: Expr; error?: string } => {
    try {
      const e = parseExpr(text);
      members(e, { A: 1, B: 1, C: 1 });
      return { e };
    } catch (x) {
      return { error: (x as Error).message };
    }
  }, [text]);
  const facts = useMemo(() => {
    if (!read.e) return null;
    const rows = CASES.filter((c) => NAMES.every((n) => usesLetter(text, n) || c[n] === 0)).map((c) => ({ c, some: members(read.e!, c) > 0 }));
    const always = rows.every((r) => r.some);
    const search = always ? proveAll(Position.start(`∀ A B C : Prop, ${text}`, basicKernel()), { limit: 500 }) : null;
    return { rows, always, proof: search?.found?.script ?? null };
  }, [read, text]);
  const count = read.e ? members(read.e, sizes) : 0;
  return (
    <DemoFrame>
      <Board>
        {facts ? (
          <>
            <Stats>
              <Stat value={write(count)} label={`members of ${text}`} tone={count ? INK.good : INK.bad} />
              {NAMES.filter((n) => usesLetter(text, n)).map((n) => <Stat key={n} value={sizes[n]} label={`members of ${n}`} tone={INK.type} />)}
            </Stats>
            <Box tone={INK.type} title="Does it have a member, when each letter is empty or not?">
              <div className="flex flex-wrap gap-2" role="img" aria-label={facts.rows.map((r) => `${NAMES.filter((n) => usesLetter(text, n)).map((n) => `${n} ${r.c[n] ? 'has members' : 'empty'}`).join(', ')}: ${r.some ? 'yes' : 'no'}`).join('; ')}>
                {facts.rows.map((r, i) => (
                  <div key={i} className="rounded px-2 py-1 text-center font-mono text-xs" style={{ border: `1px solid ${r.some ? INK.good : INK.bad}` }}>
                    {NAMES.filter((n) => usesLetter(text, n)).map((n) => <div key={n} style={{ color: INK.dim }}>{n} {r.c[n] ? 'full' : 'empty'}</div>)}
                    <div style={{ color: r.some ? INK.good : INK.bad }}>{r.some ? '✓ yes' : '✕ no'}</div>
                  </div>
                ))}
              </div>
            </Box>
            <Box tone={facts.proof ? INK.good : INK.axiom} title={facts.proof ? 'A program that works for all types at once' : 'One program for all types at once'}>
              <Caption>{facts.proof ? `Found, by the moves: ${facts.proof.join('; ')}.` : facts.always ? 'None was found by our small prover, though every single case has a member.' : 'There cannot be one, because some case has no member.'}</Caption>
            </Box>
          </>
        ) : <Caption>Write a type to see its members.</Caption>}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Type" options={PRESETS.map((p) => ({ value: p, label: p }))} value={text} onValueChange={setText} />
        <TextField label="Or write your own, with A, B, C, →, ∧, ∨, ↔, ¬, True and False" value={text} onChange={setText} maxLength={60} error={read.error} />
        <div className="grid gap-3 sm:grid-cols-3">
          {NAMES.filter((n) => usesLetter(text, n)).map((n) => <LabeledSlider key={n} label={`Members of ${n}`} value={sizes[n]} min={0} max={3} onValueChange={(v) => setSizes({ ...sizes, [n]: v })} />)}
        </div>
        <DemoCallout tone={!facts ? 'rose' : facts.proof ? 'emerald' : undefined}>
          {!facts ? 'This cannot be read as a type yet.'
            : facts.proof ? 'It has a member whatever the letters stand for, and one program does the job for all of them. That program is a proof of the statement.'
              : facts.always ? 'This is the interesting case. For any particular types there is a member, yet our prover found no single program for all of them. It may have missed one. But for A ∨ ¬A there is none to find: the program would have to know which types are empty. Ordinary logic accepts such statements by an extra axiom, excluded middle.'
                : count > 0 ? 'There are members for these sizes. For other sizes there are none, so the statement is not true in general.' : 'With these sizes the type is empty, so the statement has no proof.'}
        </DemoCallout>
        <DemoNote>A pair of A and B has one member for each combination, so the numbers multiply. A choice adds them. A function from A to B picks a member of B for each member of A, which gives B to the power A. Zero to the power zero is one: there is exactly one function from an empty type, the one that is never asked.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
