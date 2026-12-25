'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { CHEATS } from '@/lib/proof-assistants/cheats';
import type { Rules } from '@/lib/proof-assistants/kernel';
import { print } from '@/lib/proof-assistants/print';
import type { Decl } from '@/lib/proof-assistants/term';
import { Board, Box, Caption, Editor, Verdicts, refusal, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useCheck } from '../shared/useCheck';

type Guard = Exclude<keyof Rules, 'arguments'>;
const GUARDS: { id: Guard; on: string }[] = [
  { id: 'order', on: 'No name before its definition' },
  { id: 'positivity', on: 'No type that eats itself' },
  { id: 'universes', on: 'No Type inside Type' },
  { id: 'elimination', on: 'No data out of proofs' },
];
/** Statements that no sound kernel accepts. The lab knows only the plainest ones by sight. */
const FALSE = new Set(['False', '0 = 1', '1 = 0']);
const ALL_ON: Record<Guard, boolean> = { order: true, positivity: true, universes: true, elimination: true };

export function CheatLab() {
  const [id, setId] = useState('eats-itself');
  const cheat = CHEATS.find((c) => c.id === id)!;
  const [text, setText] = useState(cheat.source);
  const [rules, setRules] = useState({ ...ALL_ON, positivity: false });
  const report = useCheck(text, rules);
  const bad = report.lines.find((l) => !l.ok);
  const last = report.lines.at(-1);
  const assumed = last?.ok ? last.assumes : [];
  const own = text === cheat.source;
  const off = GUARDS.filter((g) => !rules[g.id]);
  const through = !report.syntax && !bad && !!last;
  const falsehood = through && last.decl?.k === 'def' && FALSE.has(print(last.decl.type)) && !assumed.length;
  return (
    <DemoFrame>
      <Board>
        <Caption>{cheat.idea}</Caption>
        <Verdicts report={report} />
        <Box tone={falsehood ? INK.bad : assumed.length ? INK.axiom : INK.good} title="The state of mathematics">
          <p className="text-sm font-semibold" style={{ color: falsehood ? INK.bad : assumed.length ? INK.axiom : INK.good }}>
            {falsehood ? `${print((last!.decl as Extract<Decl, { k: 'def' }>).type)} has been proved, with nothing assumed. Every statement now has a proof.`
              : assumed.length ? `“${last!.name}” rests on something assumed: ${assumed.join(', ')}. The kernel says so.`
                : bad || report.syntax ? 'Unharmed.' : off.length ? 'Accepted by a kernel with a safeguard missing.' : 'Accepted, and nothing was assumed.'}
          </p>
        </Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Cheat" options={CHEATS.map((c) => ({ value: c.id, label: c.title }))} value={id} onValueChange={(v) => { setId(v); setText(CHEATS.find((c) => c.id === v)!.source); }} />
        <div role="group" aria-label="Safeguards" className="flex flex-wrap gap-2">
          {GUARDS.map((g) => <ToggleButton key={g.id} pressed={rules[g.id]} onPressedChange={(on) => setRules({ ...rules, [g.id]: on })}>{rules[g.id] ? '✓ on' : '✕ off'}: {g.on}</ToggleButton>)}
        </div>
        <Editor label="The file. Change it, or write a cheat of your own" value={text} onChange={setText} rows={7} error={!!bad || !!report.syntax} />
        <DemoCallout tone={falsehood ? 'rose' : assumed.length ? 'amber' : 'emerald'}>
          {report.syntax ? sentence(report.syntax.message)
            : !own ? (bad ? sentence(refusal(bad)) : through ? (off.length ? 'Your file went through, with a safeguard off. Switch everything on and see whether it still does.' : 'Your file went through with every safeguard on. If the last theorem is false and nothing is assumed, you have found a mistake in our kernel.') : 'Write something for the kernel to judge.')
              : bad ? `Caught. ${cheat.caught}`
                : cheat.guard && rules[cheat.guard as Guard] ? 'It got through, because of another safeguard that is off.'
                  : cheat.through}
        </DemoCallout>
        <DemoNote>The safeguards are switches in our own teaching kernel. Lean and Rocq have each of these rules. Rocq has options that turn some of them off, and it marks whatever was proved that way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
