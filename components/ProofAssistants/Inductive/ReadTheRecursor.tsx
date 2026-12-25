'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import type { Kernel } from '@/lib/proof-assistants/kernel';
import { print } from '@/lib/proof-assistants/print';
import { basicKernel, checkFile } from '@/lib/proof-assistants/session';
import { fresh, open } from '@/lib/proof-assistants/term';
import { Board, Box, Code, Editor, Key, plural, refusal, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';

const TYPES = [
  { id: 'num', label: 'Numbers', source: 'inductive Num : Type\n  | zero : Num\n  | next : Num → Num', note: 'This is ordinary induction: show it for zero, and show that it passes from k to the next number.' },
  { id: 'coin', label: 'Two members', source: 'inductive Coin : Type\n  | heads : Coin\n  | tails : Coin', note: 'Nothing is built from anything smaller, so the rule is a proof by cases: check both.' },
  { id: 'none', label: 'No members', source: 'inductive Nothing : Prop', note: 'There are no cases to check. From a member of this type anything follows, because there is no such member.' },
  { id: 'tree', label: 'Trees', source: 'inductive Tree : Type\n  | leaf : Tree\n  | node : Tree → Tree → Tree', note: 'A node has two smaller trees in it, so you may use the claim for both.' },
  { id: 'list', label: 'Lists', source: 'inductive Row (A : Type) : Type\n  | empty : Row A\n  | add : A → Row A → Row A', note: 'Only the shorter list comes with an assumption. The new entry has the wrong type for that.' },
  { id: 'both', label: 'And', source: 'inductive Both (p q : Prop) : Prop\n  | pair : p → q → Both p q', note: 'The rule for “and”: to use it, show how to use its two halves.' },
  { id: 'bad', label: 'One that is refused', source: 'inductive Bad : Type\n  | make : (Bad → Nat) → Bad', note: '' },
] as const;
interface Rule {
  name: string;
  parts: { name: string; text: string; kind: 'given' | 'claim' | 'case' | 'member' }[];
  result: string;
}
function ruleOf(kernel: Kernel, name: string): Rule {
  const family = kernel.env.get(name)!.family!;
  let t = kernel.recursorType(family, 0);
  const parts: Rule['parts'] = [];
  for (let i = 0; t.k === 'pi'; i++) {
    const kind = i < family.params ? 'given' : i === family.params ? 'claim' : i <= family.params + family.ctors.length ? 'case' : 'member';
    const x = fresh(kind === 'claim' ? 'P' : t.x, t.a);
    parts.push({ name: kind === 'claim' ? 'P' : t.x, text: print(t.a), kind });
    t = open(t.b, x);
  }
  return { name, parts, result: print(t) };
}
const TONE = { given: INK.slate, claim: INK.type, case: INK.goal, member: INK.known };
const WORD = { given: 'Given', claim: 'Any claim about its members', case: 'To show', member: 'Then for any' };

export function ReadTheRecursor() {
  const [id, setId] = useState('num');
  const [text, setText] = useState<string>(TYPES[0].source);
  const report = useMemo(() => checkFile(text, basicKernel()), [text]);
  const last = report.lines.filter((l) => l.ok && l.command.k === 'inductive').at(-1);
  const bad = report.lines.find((l) => !l.ok);
  const rule = useMemo(() => (last ? ruleOf(report.kernel, last.name) : null), [last, report]);
  const preset = TYPES.find((t) => t.source === text);
  const cases = rule?.parts.filter((p) => p.kind === 'case').length ?? 0;
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.type} title="The definition"><Code text={text || ' '} /></Box>
        {bad || report.syntax ? <Box tone={INK.bad} title="✕ No rule"><p className="text-xs">{sentence(report.syntax?.message ?? refusal(bad!))}</p></Box> : rule ? (
          <div className="space-y-1.5">
            <p className="text-xs" style={{ color: INK.dim }}>The induction rule the kernel made from it, {rule.name}.rec:</p>
            {rule.parts.map((p, i) => (
              <Box key={i} tone={TONE[p.kind]} title={p.kind === 'case' ? `${WORD.case}, for ${p.name}` : WORD[p.kind]}><Code text={p.kind === 'case' ? p.text : `${p.name} : ${p.text}`} small plain /></Box>
            ))}
            <Box tone={INK.good} title="It follows that"><Code text={rule.result} small plain /></Box>
          </div>
        ) : <p className="text-xs" style={{ color: INK.dim }}>Define a type to see its rule.</p>}
        <Key items={[[INK.type, 'the claim'], [INK.goal, 'what you have to show'], [INK.good, 'what you get']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Type" options={TYPES.map((t) => ({ value: t.id, label: t.label }))} value={preset?.id ?? id} onValueChange={(v) => { setId(v); setText(TYPES.find((t) => t.id === v)!.source); }} />
        <Editor label="Definition. Change it, or write your own" value={text} onChange={setText} rows={4} error={!!bad || !!report.syntax} />
        <DemoCallout tone={bad || report.syntax ? 'rose' : undefined}>
          {bad || report.syntax ? 'The kernel will not make an induction rule for this. A rule for a badly made type could prove anything.'
            : preset?.note || (rule ? `${plural(cases, 'constructor')}, so ${plural(cases, 'thing')} to show. The rule is worked out from the definition. Nobody has to believe it separately.` : 'Write inductive, a name, a colon and Type. Then one line for each constructor.')}
        </DemoCallout>
        <DemoNote>Where a case says “P x →”, you may assume the claim for the smaller part x. That is the induction hypothesis.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
