'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { AS_OF, NAMES_DISPUTE } from '@/lib/proof-assistants/facts';
import { encode } from '@/lib/proof-assistants/rename';
import { arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';
import { Board, Box, Code, Panels, Stat, Stats } from '../shared/Kit';
import { INK } from '../shared/palette';

const SOURCE = `-- a number is even if it is twice something
def Even (n : Nat) : Prop := ∃ half : Nat, n = half + half

theorem even_zero : Even 0 := Exists.intro 0 Eq.refl

-- add one to each half, and two to the whole
theorem even_step (n : Nat) (h : Even n) : Even (n + 2) :=
  match h with
  | intro half split =>
    Exists.intro (half + 1)
      (congr Nat.succ (trans (congr Nat.succ split) (symm (succ_add half half))))

theorem even_double (n : Nat) : Even (n + n) := Exists.intro n Eq.refl

theorem even_four : Even 4 := even_step 2 (even_step 0 even_zero)`;
const work = (text: string) => {
  const r = checkFile(text, arithmeticKernel());
  return { ok: !r.syntax && r.lines.every((l) => l.ok), steps: Object.values(r.steps).reduce((a, b) => a + b, 0), count: r.lines.length };
};

export function RenameEverything() {
  const [view, setView] = useState<'code' | 'dispute'>('code');
  const [seed, setSeed] = useState(1);
  const [at, setAt] = useState(1);
  const [plain, coded] = useMemo(() => {
    const { text, codes } = encode(SOURCE, new Set(arithmeticKernel().env.keys()), seed);
    return [work(SOURCE), { ...work(text), text, renamed: codes.size }];
  }, [seed]);
  const event = NAMES_DISPUTE[at];
  return (
    <DemoFrame>
      <Board>
        {view === 'code' ? (
          <>
            <Panels>
              <Box tone={INK.known} title="As it was written"><Code text={SOURCE} small /></Box>
              <Box tone={INK.type} title="The same, with codes for names"><Code text={coded.text} small /></Box>
            </Panels>
            <Stats>
              <Stat value={plain.ok ? `✓ ${plain.count}` : '✕'} label="accepted in the first" tone={INK.good} />
              <Stat value={coded.ok ? `✓ ${coded.count}` : '✕'} label="accepted in the second" tone={INK.good} />
              <Stat value={`${plain.steps} and ${coded.steps}`} label="kernel steps" />
              <Stat value={coded.renamed} label="names replaced" />
            </Stats>
          </>
        ) : (
          <>
            <ol className="space-y-1">
              {NAMES_DISPUTE.map((e, i) => <li key={e.when}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="min-h-9 w-full rounded px-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: i === at ? INK.panel : undefined, color: i === at ? INK.picked : INK.text }}>{e.when}</button></li>)}
            </ol>
            <Box tone={INK.picked} title={event.when} className="min-h-36"><p className="text-sm">{event.text}</p></Box>
          </>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="View" options={[{ value: 'code', label: 'Names and codes' }, { value: 'dispute', label: 'December 2026' }]} value={view} onValueChange={setView} />
        {view === 'code' && <ActionButton onClick={() => setSeed((s) => s + 1)}>Other codes</ActionButton>}
        <DemoCallout>
          {view === 'code' ? 'The kernel takes the same steps for both and gives the same answer. For it, nothing has been lost. For you, nearly everything has: what the lines are about, which idea is used where, and what could be used again.'
            : 'The dispute was not about whether the proofs are correct. It was about what a published proof owes to its readers. If a proof is only a certificate, codes will do. If it is also an explanation, they will not.'}
        </DemoCallout>
        <DemoNote>
          {view === 'code' ? 'Names of the language itself and of this module’s library were left alone, as were spaces and brackets. Comments are gone, because no checker reads them.'
            : <>Source: <a className="text-module hover:underline" href={event.source.url} target="_blank" rel="noopener noreferrer">{event.source.label}</a>. Read {AS_OF}. People were still talking about it then.</>}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
