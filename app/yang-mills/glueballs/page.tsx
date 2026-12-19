import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { HiddenState } from '@/components/YangMills/Glueballs/HiddenState';
import { ManyColours } from '@/components/YangMills/Glueballs/ManyColours';
import { MeasureTheGap } from '@/components/YangMills/Glueballs/MeasureTheGap';
import { Spectrum } from '@/components/YangMills/Glueballs/Spectrum';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Glueballs | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'Particles made of nothing but the field, and the strongest evidence for a mass gap. Measure a glueball mass live, explore the published spectrum, and see what a simulation could miss.',
};

export default function GlueballsPage() {
  return (
    <YangMillsPageLayout slug="glueballs">
      <PageHeader title="Glueballs" theme="orange">
        <p>
          In pure Yang–Mills theory there are no quarks, so every particle has to be made of the gauge field itself. These particles are called glueballs, and the mass of the lightest one is the mass gap. Lattice calculations have measured it for eight
          of the groups SU(N), to about one per cent.
        </p>
      </PageHeader>

      <Section
        title="Measure a Mass Gap"
        intro="A real measurement, small enough for a browser. It makes a glueball at one time and looks for it at a later one. Give it a minute, then try a worse probe."
        demo={<MeasureTheGap />}
        minHeight={840}
      >
        <Formula>
          C(t) = ⟨O(0) O(t)⟩ − ⟨O⟩² = Σ<sub>n ≥ 1</sub> |⟨n|O|Ω⟩|² e<sup>−E<sub>n</sub>t</sup>
        </Formula>
        <TheoremProof
          accent="orange"
          name="The mass is approached from above"
          kind="Proposition"
          statement={
            <>
              Let m(t) = ln[C(t)/C(t + 1)], with C as above on an infinitely long lattice. Then m(t) never increases with t, and it tends to the lowest energy E among the states that O creates from the vacuum. So m(t) ≥ E for every t.
            </>
          }
        >
          <p>
            Write c<sub>n</sub> = |⟨n|O|Ω⟩|² ≥ 0. By the Cauchy–Schwarz inequality C(t + 1)² = (Σ c<sub>n</sub>e<sup>−E<sub>n</sub>(t + 1)</sup>)² ≤ Σ c<sub>n</sub>e<sup>−E<sub>n</sub>t</sup> · Σ c<sub>n</sub>e<sup>−E<sub>n</sub>(t + 2)</sup> = C(t)C(t + 2). Rearranged, C(t + 1)/C(t + 2) ≤ C(t)/C(t + 1), which says m(t + 1) ≤ m(t).
          </p>
          <p>For large t the term with the smallest energy dominates, and the ratio of neighbouring terms tends to e<sup>E</sup>.</p>
        </TheoremProof>
        <Prose>
          The probe O is the trace of a closed loop, added up over one slice of the lattice so that the glueball is at rest. Any loop will do in principle. A wide loop of smeared links resembles a glueball more closely than a single plaquette, so more of its signal is the lightest state.
        </Prose>
      </Section>

      <Section
        title="The Spectrum of SU(3)"
        intro="Glueball masses for the colour group of the strong force, without quarks, from three calculations across two decades. Press a state, or pick it from the list."
        demo={<Spectrum />}
        minHeight={860}
      >
        <DeepDive title="Has anyone seen a glueball?" accentColor="orange">
          <p>
            In the real world there are quarks, so a glueball can mix with ordinary mesons that have the same quantum numbers, and it decays quickly. For the scalar, the mesons f<sub>0</sub>(1500) and f<sub>0</sub>(1710) have long been discussed as candidates, and no assignment is agreed.
          </p>
          <p>
            In 2024 the BESIII collaboration found that a state called X(2370), with a mass of 2395 MeV with errors of +28 and −95, has the quantum numbers 0⁻⁺ (arXiv:2312.05324). The lattice value for the lightest 0⁻⁺ glueball is about 2560 MeV. A preprint by the same collaboration in July 2026 (arXiv:2607.20366) argues that a glueball is its main component. This is debated as of December 2026.
          </p>
          <p>None of this bears directly on the Millennium problem, which is about the theory without quarks.</p>
        </DeepDive>
      </Section>

      <Section
        title="Other Groups"
        intro="The problem asks for a gap for every compact simple group. Here are eight of them, plotted against 1/N²."
        demo={<ManyColours />}
        minHeight={780}
      />

      <Section
        title="What the Data Cannot Say"
        intro="Suppose the spectrum had a light state that every probe nearly misses. Hide one, and see whether the measurement finds it."
        demo={<HiddenState />}
        minHeight={840}
      >
        <Prose>
          A simulation has finitely many sites, a finite number of fields and a chosen set of probes. It gives an upper bound on the gap with good statistics, and a lower bound only on the assumption that nothing light has been missed. The evidence is strong
          because many independent calculations agree, and because <Lesson slug="asymptotic-freedom">asymptotic freedom</Lesson> explains how to reach the continuum. The quark version of these calculations reproduces the proton’s mass; see{' '}
          <ModuleLink href="/particle-physics">Particle Physics</ModuleLink>.
        </Prose>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>The mass gap of pure Yang–Mills theory is the mass of its lightest glueball.</li>
          <li>It is read from the decay of correlations, and the reading approaches the true value from above.</li>
          <li>For SU(3) the lightest glueball is a scalar with m ≈ 3.4√σ, about 1.7 GeV.</li>
          <li>All SU(N) from two to twelve colours show a gap, with masses that change smoothly in 1/N².</li>
          <li>A simulation cannot exclude a light state that its probes hardly create, so numerical evidence is not a proof.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
