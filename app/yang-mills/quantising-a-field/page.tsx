import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AxiomLedger } from '@/components/YangMills/Quantising/AxiomLedger';
import { ReflectionTest } from '@/components/YangMills/Quantising/ReflectionTest';
import { TurnTime } from '@/components/YangMills/Quantising/TurnTime';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Quantising a Field | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'From real to imaginary time, and what the axioms of Wightman and of Osterwalder and Schrader ask. Evolve a wave both ways, test correlation functions for reflection positivity, and compare the known theories.',
};

export default function QuantisingPage() {
  return (
    <YangMillsPageLayout slug="quantising-a-field">
      <PageHeader title="Quantising a Field" theme="orange">
        <p>
          Richard Feynman’s recipe for a quantum theory is to add up all histories, each with weight e<sup>iS/ħ</sup>. For a field, a history is a function on the whole of spacetime, and nobody knows how to make sense of
          that sum directly. Turning time through a right angle in the complex plane changes the weights to e<sup>−S/ħ</sup>, which are positive. The sum becomes a question in probability, and two sets of axioms say when its answers describe
          a quantum theory.
        </p>
      </PageHeader>

      <Section
        title="Two Kinds of Time"
        intro="One particle in a well. Let the same wave run in real time and in imaginary time, and watch its energy."
        demo={<TurnTime />}
        minHeight={820}
      >
        <Formula>
          e<sup>−iHt</sup> with t = −iτ becomes e<sup>−Hτ</sup>
        </Formula>
        <Prose>
          The two evolutions are made from the same operator H, so they carry the same information. Imaginary time is convenient because it filters: whatever you start with, what survives longest
          is the ground state, and the rate at which everything else fades is the gap. For the sum over histories itself, see{' '}
          <ModuleLink href="/quantum-field-theory/the-path-integral">Quantum Field Theory: The Path Integral</ModuleLink>.
        </Prose>
      </Section>

      <Section
        title="Which Correlations Are Quantum?"
        intro="Suppose someone hands you a correlation function in imaginary time. Could it come from a quantum theory? Try the candidates."
        demo={<ReflectionTest />}
        minHeight={760}
      >
        <Theorem accent="orange" name="Osterwalder and Schrader 1973, 1975">
          If Euclidean correlation functions satisfy regularity, Euclidean covariance, reflection positivity, symmetry and clustering, then they continue to real time and define a quantum field theory satisfying Wightman’s axioms:
          a Hilbert space of states, fields that respect relativity and causality, an energy that is never negative, and a unique vacuum.
        </Theorem>
        <Prose>
          The squared length of a state made from fields at times τ<sub>i</sub> is Σ c<sub>i</sub>c<sub>j</sub>G(τ<sub>i</sub> + τ<sub>j</sub>), because reflecting in time turns one copy into its partner. It has to be at least zero for every choice of the numbers c<sub>i</sub>. The
          growth condition in the 1973 paper was too weak for the proof, and the second paper, <em>Communications in Mathematical Physics</em> 42, 281 (1975), repaired it with a stronger one.
        </Prose>
      </Section>

      <Section
        title="A Ledger of Theories"
        intro="Choose a theory and see which requirements it meets. Press a requirement to read what it says."
        demo={<AxiomLedger />}
        minHeight={760}
      >
        <Prose>
          Every requirement on the list is met by some theory, and no theory is known to meet them all. The last theory in the list, a construction from 2026, comes closest. <Lesson slug="the-state-of-the-problem" /> gives the dates, the sources and the
          limits of what was shown.
        </Prose>
        <DeepDive title="Why a continuum limit is hard" accentColor="orange">
          <p>
            A typical configuration of a quantum field is not a smooth function. In four dimensions its values fluctuate without bound at short distances, so even F² at a point has no meaning until something is subtracted. Constructive field theory
            therefore starts from a version with a smallest length, such as a lattice, and removes it at the end while adjusting the coupling. The hard part is to control every scale at once, from the spacing up to the size of the box.
          </p>
          <p>
            James Glimm, Arthur Jaffe and others did this for scalar fields in two and three dimensions from the late 1960s. In those dimensions the interaction weakens quickly at short distances. In four dimensions it changes only logarithmically. For
            φ⁴ it goes the wrong way: Michael Aizenman and Hugo Duminil-Copin proved in 2021 that its continuum limits are free. Yang–Mills theory goes the right way, as{' '}
            <Lesson slug="asymptotic-freedom" /> shows, and that is the reason for believing the limit exists.
          </p>
        </DeepDive>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Quantum theory weights each history by e<sup>iS/ħ</sup>; in imaginary time the weight is the positive number e<sup>−S/ħ</sup>.</li>
          <li>Evolution in imaginary time leaves the ground state, and the rate of approach gives the gap.</li>
          <li>Reflection positivity is the condition that states have squared lengths that are not negative.</li>
          <li>Osterwalder and Schrader’s axioms in imaginary time imply Wightman’s axioms in real time.</li>
          <li>No known theory meets every requirement of the Millennium problem.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
