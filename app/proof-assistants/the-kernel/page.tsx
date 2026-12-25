import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DamageAProof } from '@/components/ProofAssistants/Kernel/DamageAProof';
import { MilnersDoor } from '@/components/ProofAssistants/Kernel/MilnersDoor';
import { RulesLightUp } from '@/components/ProofAssistants/Kernel/RulesLightUp';
import { LACKS } from '@/lib/proof-assistants/facts';

export const metadata: Metadata = {
  title: 'The Kernel: The Small Part You Have to Trust | Proof Assistants | MathAtlas',
  description: 'Watch the eleven rules of a working proof checker light up beside their code, damage hundreds of proofs at random, and build theorems that cannot be forged.',
};

export default function KernelPage() {
  return (
    <ProofAssistantsPageLayout slug="the-kernel">
      <Opening title="The Kernel">
        A proof assistant is a large program, and large programs have mistakes in them. The way out is to let most of it be wrong. One small part, the kernel, decides what counts as a proof, and nothing else can overrule it.
      </Opening>

      <Part
        title="Eleven Rules"
        intro={<>Step through a proof the way the kernel does. The rule in use lights up, with the line of code that carries it out.</>}
        demo={<RulesLightUp />}
        minHeight={940}
      >
        <Fact kind="Principle" name="The de Bruijn criterion">
          A proof assistant should produce proofs that can be checked by a <strong>small, separate program</strong>, one that a doubtful reader could write for themselves. Trust in the assistant is then trust in that program.
        </Fact>
        <Drawer title="What our kernel does not have">
          <p>The kernel on this page is real, in that it checks everything in this module. It is also a toy. Compared with Lean’s it lacks:</p>
          <ul className="list-disc space-y-1 pl-5">
            {LACKS.map((x) => <li key={x.what}><strong>{x.what}</strong>. {x.why}</li>)}
          </ul>
        </Drawer>
      </Part>

      <Part
        title="Everything Else May Be Wrong"
        intro={<>The part struck out was replaced by the part in yellow. Damage a proof as often as you like, or six hundred at once.</>}
        demo={<DamageAProof />}
        minHeight={760}
      >
        <Prose>This is why clever tactics and language models are safe to use for finding proofs. They are in the position of the random damage: they may hand over anything. As long as the kernel itself is right, the worst they can do is waste your time.</Prose>
      </Part>

      <Part
        title="A Door That Only Theorems Pass"
        intro={<>There is a second way to protect a small core. Here a theorem is a kind of object, and three functions are the only way to make one.</>}
        demo={<MilnersDoor />}
        minHeight={860}
      >
        <Fact kind="Principle" name="The LCF approach (Robin Milner, 1972)">
          Make “theorem” a <strong>protected data type</strong>. The rules of logic are the only functions that return one. Any program may combine theorems, and whatever it does, each theorem it holds was made by the rules.
        </Fact>
        <Prose>Isabelle and the HOL family work like this. No proof has to be stored, because it was checked while it was being made. Lean and Rocq keep the finished proof, so another program can check it again on another day.</Prose>
      </Part>

      <Closing
        points={[
          <>The kernel is the only part that decides, and it knows a small number of rules.</>,
          <>A mistake anywhere else can lose a proof. It cannot make a sound kernel accept a false one.</>,
          <>“Checked in Lean” means that a kernel accepted a proof of the exact statement in the file, using the axioms listed.</>,
        ]}
      >
        <ModuleLink href="/logic/soundness-completeness">True and Provable</ModuleLink>, <ModuleLink href="/logic/machines-that-prove">Machines That Prove</ModuleLink> for programs that decide logic by themselves, and <ModuleLink href="/proof-assistants/trying-to-cheat">Trying to Cheat</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
