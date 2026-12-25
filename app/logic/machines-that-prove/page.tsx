import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ResolutionProver } from '@/components/Logic/Machines/ResolutionProver';
import { EqualityEngine } from '@/components/Logic/Machines/EqualityEngine';
import { MachineProofs } from '@/components/Logic/Machines/MachineProofs';

export const metadata: Metadata = {
  title: 'Machines That Prove: Resolution, SMT and Proof Checkers | Mathematical Logic | MathAtlas',
  description: 'Prove things with a single rule, then let a machine do it. Run an engine for equations, and see which theorems computers have found, calculated or checked.',
};

export default function MachinesThatProvePage() {
  return (
    <LogicPageLayout slug="machines-that-prove">
      <Opening title="Machines That Prove">
        No machine can settle every question. But a machine can hunt for a proof without getting tired, and it can check one without being polite. Both have changed mathematics.
      </Opening>

      <Part
        title="One Rule Is Enough"
        intro={<>Chop everything into clauses and combine them two at a time, until a contradiction drops out. Try it yourself, then hand over to the machine.</>}
        demo={<ResolutionProver />}
        minHeight={1060}
      >
        <Fact name="Robinson, 1965">
          <strong>Resolution.</strong> From “A or C” and “not A or D”, conclude “C or D”. If some clauses cannot all be true, repeated use of this rule, together with merging equal parts, leads to the empty clause.
        </Fact>
        <Prose>J. Alan Robinson designed this rule for machines, not for people. It comes with a way to match two parts: fill in as little as possible to make them equal. If a proof exists, the machine will find it in the end. If none exists, it may never say so.</Prose>
      </Part>

      <Part
        title="Reasoning With Equations"
        intro={<>Apply <em>f</em> three times and you are back at <em>a</em>. Apply it five times and you are back too. Must one time be enough?</>}
        demo={<EqualityEngine />}
        minHeight={1080}
      >
        <Prose>Programs called SMT solvers pair a SAT solver with engines like this one: one for equations, one for sums and inequalities, one for lists in memory. The SAT solver guesses which facts hold. Each engine checks whether its share fits together. If not, it hands back the few facts that clash, and these become a new clause. Such solvers check software and chips every day.</Prose>
      </Part>

      <Part
        title="Seventy Years of Machine Proofs"
        intro={<>Computers have found proofs, calculated cases and checked every line. How much of this may you believe? That depends on whom you trust.</>}
        demo={<MachineProofs />}
        minHeight={1060}
      >
        <Drawer title="What do you still have to trust?">
          <p>A proof checker accepts a proof only if each step is an instance of a rule. The checker is short, and several people can write one independently. A proof may be found by a program that nobody understands. That does not matter, because the checker looks only at the result.</p>
          <p>What remains is the statement. A checker cannot tell whether the formal sentence says what people think it says. A definition with a slip in it may turn a deep theorem into a trivial one. So somebody has to read the statement and its definitions, and compare them with the claim. That is why it matters who has done this, and whether they took part in the work.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Resolution proves theorems with one rule, by looking for a contradiction.</>,
          <>Equations between terms can be settled by a method that always ends.</>,
          <>A machine may find a proof, calculate its cases, or check it. These call for different kinds of trust.</>,
          <>A checked proof is only as good as its statement, and people have to read that.</>,
        ]}
      >
        <ModuleLink href="/logic/sat-solvers">SAT Solvers</ModuleLink>, <ModuleLink href="/logic/natural-deduction">What a Proof Is</ModuleLink>, <ModuleLink href="/proof-assistants/the-kernel">The Kernel</ModuleLink>, <ModuleLink href="/coloring-the-plane/how-a-solver-proves-it">How a Solver Proves It</ModuleLink>, <ModuleLink href="/fermats-last-theorem/checked-by-machine">Checked by Machine</ModuleLink>, and <ModuleLink href="/great-problems">Great Problems</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
