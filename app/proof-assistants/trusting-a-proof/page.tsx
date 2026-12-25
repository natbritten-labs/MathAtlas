import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LeftToBelieve } from '@/components/ProofAssistants/Trust/LeftToBelieve';
import { WhichLabel } from '@/components/ProofAssistants/Trust/WhichLabel';
import { WhoChecks } from '@/components/ProofAssistants/Trust/WhoChecks';

export const metadata: Metadata = {
  title: 'Trusting a Proof: What Is Left to Believe? | Proof Assistants | MathAtlas',
  description: 'Turn evidence into an honest label, see what you still take on trust after every check, and find out why no system can vouch for itself.',
};

export default function TrustPage() {
  return (
    <ProofAssistantsPageLayout slug="trusting-a-proof">
      <Opening title="Trusting a Proof">
        Somebody says that a famous problem has been solved and that a computer has checked it. How far should you believe them? There is a sensible answer, and it is rarely all or nothing.
      </Opening>

      <Part
        title="From Evidence to a Label"
        intro={<>Say what is known about a proof, and the rule gives it a label. It is the same rule that this site uses for the great problems.</>}
        demo={<WhichLabel />}
        minHeight={920}
      >
        <Prose>The rule does not ask who wrote the proof. A person, a company or a program gets the same questions, and an unknown author can earn any of the labels. What counts is whether somebody outside the work has looked. The <ModuleLink href="/great-problems">Great Problems</ModuleLink> page shows the labels in use, with dates and sources.</Prose>
      </Part>

      <Part
        title="What Is Left to Believe"
        intro={<>Every proof rests on beliefs. Press what you would do about them, and see which ones remain. Compare a proof on paper with one in Lean.</>}
        demo={<LeftToBelieve />}
        minHeight={860}
      />

      <Part
        title="Who Checks the Checker?"
        intro={<>One system can prove that another has no contradictions, if it is stronger. Set the height of each tower. What happens when they are equal?</>}
        demo={<WhoChecks />}
        minHeight={780}
      >
        <Fact kind="Theorem" name="Gödel’s second incompleteness theorem">
          A consistent system with a list of rules that a program can follow, and with enough arithmetic, <strong>cannot prove its own consistency</strong>.
        </Fact>
        <Drawer title="A kernel with a proof">
          <p>In October 2026 Lean began to ship con-leche, a kernel written in Lean with a proof, checked in Lean, that whatever it accepts has a model in set theory. Gödel’s theorem is not in the way, because the proof assumes that the set theory is consistent.</p>
          <p>Does it go in a circle, since Lean’s older kernel checked the proof about the new one? A little. For the whole thing to fail, though, the old kernel would need a mistake that this particular proof happens to use, and nobody would have noticed it. That is far less likely than a slip in the many lines of an ordinary program.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Ask what was checked, by whom, and whether the statement was compared with the claim.</>,
          <>Checking never brings trust down to zero. It makes what you trust small, clear and shared by many.</>,
          <>No consistent system of this kind can prove that it is consistent. The rules have to be understood.</>,
        ]}
      >
        <ModuleLink href="/logic/incompleteness">Gödel’s Incompleteness Theorems</ModuleLink>, <ModuleLink href="/logic/building-godels-sentence">Building Gödel’s Sentence</ModuleLink>, <ModuleLink href="/fermats-last-theorem/checked-by-machine">Checked by Machine</ModuleLink>, and <ModuleLink href="/great-problems">Great Problems</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
