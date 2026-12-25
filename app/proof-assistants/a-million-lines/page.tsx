import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { QuestionAndAnswer } from '@/components/ProofAssistants/Million/QuestionAndAnswer';
import { RenameEverything } from '@/components/ProofAssistants/Million/RenameEverything';
import { WhatWasChecked } from '@/components/ProofAssistants/Million/WhatWasChecked';
import { AS_OF } from '@/lib/proof-assistants/facts';

export const metadata: Metadata = {
  title: 'A Million Lines: Checking the Giant Proofs of 2026 | Proof Assistants | MathAtlas',
  description: 'What was checked in four enormous Lean proofs, and what was not. How to judge an answer without reading it, and what is lost when names become codes.',
};

export default function MillionLinesPage() {
  return (
    <ProofAssistantsPageLayout slug="a-million-lines">
      <Opening title="A Million Lines">
        In 2026 AI systems began to publish Lean proofs too long for anybody to read from beginning to end. That changes what checking means. This lesson describes what was checked, as of {AS_OF}, and takes no result for granted.
      </Opening>

      <Part
        title="What Was Checked, and What Was Not"
        intro={<>Four large proofs, and six questions one can ask of each. Press a mark to read what the person who ran the checks reported.</>}
        demo={<WhatWasChecked />}
        minHeight={960}
      >
        <Prose>Fermat’s Last Theorem was proved in 1995, and the Lean proof confirms it. The others are results of 2026, and what this site says about each is on the <ModuleLink href="/great-problems">Great Problems</ModuleLink> page. A row of green marks is strong evidence of one thing: a proof of that exact formal statement exists.</Prose>
      </Part>

      <Part
        title="Judging an Answer Without Reading It"
        intro={<>Write the question in a short file. Then let a program compare it with the answer. Four of these five answers are tricks.</>}
        demo={<QuestionAndAnswer />}
        minHeight={960}
      >
        <Fact kind="Rule" name="What has to be compared">
          An answer settles a question only if (1) a trusted kernel accepts it, (2) the final <strong>statement is identical</strong> to the question’s, (3) every <strong>definition</strong> in that statement is identical too, all the way down, and (4) nothing was assumed beyond the axioms that were agreed on.
        </Fact>
      </Part>

      <Part
        title="What Names Are For"
        intro={<>The same five declarations twice, once with the names a person chose and once with codes. A checker cannot tell the two apart.</>}
        demo={<RenameEverything />}
        minHeight={900}
      >
        <Drawer title="Certificate or explanation?">
          <p>A proof does two jobs. It shows that something is true, and it shows why. For most of history one text did both, because nobody could be convinced without understanding at least some of it. A formal proof of ten million lines can do the first job without the second.</p>
          <p>Mathematicians disagree about how much that matters. Some want to know the answer, and are happy to look for the reasons later. Others say that the reasons were the point. The files are public in every case shown here, so people and programs can go through them for ideas.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>“It compiles” is the weakest of the checks. Ask about axioms, independent kernels and the statement.</>,
          <>A short question, fixed in advance, makes a long answer judgeable.</>,
          <>A checked proof may still explain nothing.</>,
        ]}
      >
        <ModuleLink href="/fermats-last-theorem/checked-by-machine">Checked by Machine</ModuleLink>, <ModuleLink href="/riemann-hypothesis/the-state-of-play">The State of Play</ModuleLink> for the Riemann hypothesis, <ModuleLink href="/four-color-theorem/computer-assisted-proof">Computer-Assisted Proof</ModuleLink>, and <ModuleLink href="/great-problems">Great Problems</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
