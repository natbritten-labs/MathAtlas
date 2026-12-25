import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CheatLab } from '@/components/ProofAssistants/Cheat/CheatLab';
import { NeverEnds } from '@/components/ProofAssistants/Cheat/NeverEnds';
import { WhatItRestsOn } from '@/components/ProofAssistants/Cheat/WhatItRestsOn';
import { LEAN_AXIOMS } from '@/lib/proof-assistants/facts';

export const metadata: Metadata = {
  title: 'Trying to Cheat: How to Prove 0 = 1, and What Stops You | Proof Assistants | MathAtlas',
  description: 'Try circular proofs, a type that eats itself, Girard’s paradox and a hidden sorry on a working kernel, with switches for the rules that stop them.',
};

export default function CheatPage() {
  return (
    <ProofAssistantsPageLayout slug="trying-to-cheat">
      <Opening title="Trying to Cheat">
        Some rules of a kernel look fussy until you see what happens without them. Here you can turn them off, one at a time, and prove that 0 is 1.
      </Opening>

      <Part
        title="The Cheat Lab"
        intro={<>One safeguard is off, and the cheat gets through. Turn it on again. Then try the others.</>}
        demo={<CheatLab />}
        minHeight={960}
      >
        <Fact kind="Principle" name="One false proof is enough">
          From a proof of <strong>False</strong>, every statement follows. So a single hole in the kernel does not spoil a single theorem. It makes “checked” mean nothing at all, until the hole is repaired and everything is checked again.
        </Fact>
      </Part>

      <Part
        title="A Proof That Never Ends"
        intro={<>If Type were a member of itself, you could write a proof of False. Run that proof, and it goes round and round, getting longer.</>}
        demo={<NeverEnds />}
        minHeight={940}
      >
        <Prose>Russell found the same trouble with sets in 1901, and mathematicians have kept things on separate floors since then. In his own first version of type theory, in 1971, Per Martin-Löf let Type be a member of itself. Jean-Yves Girard’s paradox showed that it could not stay that way.</Prose>
      </Part>

      <Part
        title="What a Theorem Rests On"
        intro={<>Some cheats break no rule at all. They assume something and leave you to notice. Follow the dashed line up from the bottom.</>}
        demo={<WhatItRestsOn />}
        minHeight={900}
      >
        <Drawer title="Lean’s three standard axioms">
          <p>Nearly all of Mathlib uses some of these three, and mathematicians accept them. A proof that lists any others needs a reason for each.</p>
          <ul className="list-disc space-y-1 pl-5">
            {LEAN_AXIOMS.map((a) => <li key={a.name}><code>{a.name}</code>: {a.says}</li>)}
          </ul>
          <p>If <code>sorryAx</code> is in the list, a step is missing. With the tactic <code>native_decide</code>, one more axiom is listed. That tactic runs compiled code and believes the answer, so the compiler then has to be trusted together with the kernel.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Each fussy rule closes a real way to prove something false.</>,
          <>A type that contains itself, in any form, lets old paradoxes in again.</>,
          <>An axiom or a sorry is no trick against the kernel. It is reported, and you have to read the report.</>,
        ]}
      >
        <ModuleLink href="/proof-techniques/when-proofs-go-wrong">When Proofs Go Wrong</ModuleLink>, <ModuleLink href="/proof-techniques/diagonal-arguments">Diagonal Arguments</ModuleLink> for where these paradoxes come from, and <ModuleLink href="/theory-of-computation/the-halting-problem">The Halting Problem</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
