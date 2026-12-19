import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AFirstLook } from '@/components/YangMills/TheProblem/AFirstLook';
import { GrowTheBox } from '@/components/YangMills/TheProblem/GrowTheBox';
import { WhichGroup } from '@/components/YangMills/TheProblem/WhichGroup';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'The Problem | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'What the Clay Mathematics Institute asks for: a quantum Yang–Mills theory on ℝ⁴ for every compact simple gauge group, with a mass gap. Choose a gauge group, grow a box, and run a first lattice simulation.',
};

export default function TheProblemPage() {
  return (
    <YangMillsPageLayout slug="the-problem">
      <PageHeader title="The Problem" theme="orange">
        <p>
          Light is a wave in the electromagnetic field, and a faint enough light has as little energy as you please. The field behind the strong nuclear force is built by the same
          recipe with a bigger group, and it behaves differently. Nobody has ever seen a free wave of it, and in computer simulations its lightest excitation has a definite mass.
          The Clay Mathematics Institute offers a million dollars for a proof that such a quantum field exists as mathematics, and that it has this property.
        </p>
      </PageHeader>

      <Section
        title="For Any Compact Simple Group"
        intro="A Yang–Mills theory starts with a choice of group. Try the families, and look at what the choice decides: how many kinds of gluon there are, and how strongly they interact."
        demo={<WhichGroup />}
        minHeight={680}
      >
        <Theorem accent="orange" kind="The official problem" name="Arthur Jaffe and Edward Witten, for the Clay Mathematics Institute">
          Prove that for any compact simple gauge group G, a non-trivial quantum Yang–Mills theory exists on ℝ⁴ and has a mass gap Δ &gt; 0. Existence includes establishing
          axiomatic properties at least as strong as those cited in [45, 35].
        </Theorem>
        <Prose>
          The two references are to axioms for quantum fields by Streater and Wightman and by Osterwalder and Schrader, which <Lesson slug="quantising-a-field" /> takes apart. “Compact”
          means that the group has finite size, like a circle or a sphere. “Simple” means that it does not split into commuting pieces. The pictures show each group’s roots, the
          charges of its gluons; <ModuleLink href="/lie-groups/root-systems">Lie Groups: Root Systems</ModuleLink> explains how to read them.
        </Prose>
      </Section>

      <Section
        title="A Gap That Survives an Infinite Box"
        intro="Put a particle in a box and its energies form a ladder. Grow the box, with and without a mass, and watch the lowest rung."
        demo={<GrowTheBox />}
      >
        <Formula>
          spectrum of H ⊂ {'{0}'} ∪ [Δ, ∞), with Δ &gt; 0
        </Formula>
        <Prose>
          H is the energy operator and 0 is the energy of the vacuum. A theory has a mass gap when no state at all has energy strictly between 0 and Δ. Physicists write E = mc², so
          the least energy is the mass of the lightest particle. For Yang–Mills theory that particle would be a <Lesson slug="glueballs">glueball</Lesson>, a lump of the field with
          no quarks in it. The word “gap” also has a visible meaning for distances, which <Lesson slug="what-a-mass-gap-is" /> develops.
        </Prose>
        <DeepDive title="Why the statement is two problems in one" accentColor="orange">
          <p>
            Classical Yang–Mills theory is a set of differential equations, and there is no doubt what it says. The quantum theory is defined in physics books by an integral over
            all fields, which has no agreed mathematical meaning in four dimensions. So the first half of the problem is existence: produce an object satisfying a list of axioms
            that any relativistic quantum theory should satisfy, and show that it deserves the name Yang–Mills. The second half is the gap: show that this object has no states
            just above the vacuum.
          </p>
          <p>
            The official description adds that the theory should agree at short distances with the predictions of{' '}
            <Lesson slug="asymptotic-freedom">asymptotic freedom</Lesson>, and that a gap implies that distant parts of space are independent: correlations between local
            observables at separation |x − y| must fall at least as fast as exp(−C|x − y|) for any C below Δ. “Non-trivial” rules out the free theory, whose particles pass
            through each other.
          </p>
          <p>
            On the Clay Institute’s page the problem is still listed as unsolved (checked 18 December 2026). The first half moved a great deal in the autumn of 2026, and{' '}
            <Lesson slug="the-state-of-the-problem" /> sets out what was shown and what was not.
          </p>
        </DeepDive>
      </Section>

      <Section
        title="A First Look at the Field"
        intro="This is the theory on a small lattice, running now. Each square is a loop of four links, coloured by how much it twists. Move β, which sets the strength of the coupling."
        demo={<AFirstLook />}
        minHeight={760}
      >
        <Prose>
          Computers have run this calculation since Michael Creutz’s papers of 1979 and 1980, and the evidence for a mass gap is strong. It is still evidence about finite
          lattices, taken one coupling at a time. A proof has to handle all volumes and arbitrarily fine lattices at once. <Lesson slug="fields-on-a-lattice" /> explains what the
          simulation does, and <ModuleLink href="/quantum-field-theory/confinement">Quantum Field Theory: Confinement</ModuleLink> uses the same engine to measure the force between
          two charges.
        </Prose>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>The problem asks for a quantum Yang–Mills theory on ℝ⁴ for every compact simple group, and for a mass gap Δ &gt; 0.</li>
          <li>A mass gap means that no state has energy strictly between the vacuum and Δ.</li>
          <li>Every finite box has a gap for a trivial reason, so the claim is about infinite space.</li>
          <li>Electromagnetism, with the group U(1), is excluded: free light has no gap.</li>
          <li>Simulations show a gap clearly. They do not prove one.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
