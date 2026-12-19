import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Currencies } from '@/components/YangMills/LocalSymmetry/Currencies';
import { FixTheGauge } from '@/components/YangMills/LocalSymmetry/FixTheGauge';
import { WhatSurvives } from '@/components/YangMills/LocalSymmetry/WhatSurvives';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Symmetry You Can Choose Locally | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'Gauge symmetry from three small examples: exchange rates between countries, a charged field on a ring, and a grid of links where all but the fluxes can be removed.',
};

export default function LocalSymmetryPage() {
  return (
    <YangMillsPageLayout slug="symmetry-you-can-choose-locally">
      <PageHeader title="Symmetry You Can Choose Locally" theme="orange">
        <p>
          Some choices are pure convention: which direction counts as zero degrees, or how much one unit of money is worth. If everyone changes together, nothing happens. If each place
          may change on its own, comparing one place with another needs a rule, and that rule has to change too. The rule is a gauge field. What it does round a closed loop is the part
          that no convention can remove.
        </p>
      </PageHeader>

      <Section
        title="Four Countries and Their Money"
        intro="Each arrow is an exchange rate. Choose a round trip, then let countries issue new money and see what happens to the rates and to the profit."
        demo={<Currencies />}
        minHeight={760}
      >
        <Prose>
          The countries are invented, but the structure is exact. Choosing the money is a gauge transformation, the rates are the gauge field, and the round-trip gain is the field
          strength. Juan Maldacena uses this picture to explain gauge theories in “The symmetry and simplicity of the laws of physics and the Higgs boson” (arXiv:1410.6753, 2014). In
          electromagnetism the conversion factors are phases instead of positive numbers.
        </Prose>
      </Section>

      <Section
        title="A Charge on a Ring"
        intro="Quantum particles carry a phase, drawn as a blue arrow. Turn one arrow, or all of them, and see which of four numbers notices."
        demo={<WhatSurvives />}
        minHeight={860}
      >
        <TheoremProof
          accent="orange"
          kind="Proposition"
          name="gauge invariance"
          statement={
            <>
              Let ψ(x) become e<sup>iα(x)</sup>ψ(x) and U(x) become e<sup>iα(x)</sup>U(x)e<sup>−iα(x+1)</sup> at every site. Then |U(x)ψ(x+1) − ψ(x)| and the product of the links round the
              ring do not change.
            </>
          }
        >
          <p>
            The new value of U(x)ψ(x+1) is e<sup>iα(x)</sup>U(x)e<sup>−iα(x+1)</sup>e<sup>iα(x+1)</sup>ψ(x+1) = e<sup>iα(x)</sup>U(x)ψ(x+1). So the whole difference is multiplied by e
            <sup>iα(x)</sup>, which has size 1. In the product of links, each e<sup>−iα(x+1)</sup> meets the e<sup>iα(x+1)</sup> of the next link and cancels. The last cancels the first
            because the ring closes.
          </p>
        </TheoremProof>
        <Prose>
          The same cancellation works when the phases are matrices that do not commute, as long as each factor stays in its place. That is all the generalisation in{' '}
          <Lesson slug="non-abelian-fields" /> needs, and it is why Wilson could put the theory on a lattice without losing any of the symmetry.
        </Prose>
      </Section>

      <Section
        title="What Is Left After Every Choice"
        intro="Each orange dial is a link. Press a link to turn it to zero by a choice of phases, and keep going until one refuses."
        demo={<FixTheGauge />}
        minHeight={660}
      >
        <Formula>
          links − (sites − 1) = independent loops
        </Formula>
        <Prose>
          The links hold more numbers than there is physics. A gauge transformation at each site removes the surplus, all but one, because turning every site together moves no link.
          What survives is one number for each independent loop. On this grid those are the squares.
        </Prose>
        <DeepDive title="Why physicists accept a description with surplus in it" accentColor="orange">
          <p>
            A theory written only in terms of loops would have no redundancy, and people have tried to use one. The trouble is that loops overlap and satisfy complicated relations with
            each other, while links are independent and local. The redundant description lets neighbouring points interact only with neighbours. In four dimensions a massless particle
            of spin 1 has two polarisations, while a vector field that looks the same to every observer has four components, and gauge symmetry is what reconciles the two counts.
          </p>
          <p>
            The surplus has a price in the quantum theory. An integral over all fields counts each physical field once for every way of describing it, which in the continuum is
            infinitely often. On a lattice with a compact group the count is finite at each site and divides out. That is one reason why{' '}
            <Lesson slug="fields-on-a-lattice">the lattice</Lesson> is the usual starting point for a rigorous construction. For gauge symmetry in quantum electrodynamics, see{' '}
            <ModuleLink href="/quantum-field-theory/gauge-symmetry">Quantum Field Theory: Gauge Symmetry</ModuleLink>.
          </p>
        </DeepDive>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>A gauge symmetry is a convention that may be chosen separately at every point.</li>
          <li>Comparing two points then needs a link, and the link changes along with the convention.</li>
          <li>Differences taken without the links measure the convention. Differences taken with them measure the field.</li>
          <li>The product of links round a closed loop is gauge invariant.</li>
          <li>On a connected graph, every link outside the independent loops can be turned to zero.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
