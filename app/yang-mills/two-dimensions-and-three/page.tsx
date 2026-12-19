import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ExactLoops } from '@/components/YangMills/LowDimensions/ExactLoops';
import { SameLimit } from '@/components/YangMills/LowDimensions/SameLimit';
import { ThreeDimensions } from '@/components/YangMills/LowDimensions/ThreeDimensions';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Two Dimensions and Three | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'Where Yang–Mills theory has been constructed. Check an exact solution in two dimensions against a live simulation, take the continuum limit three ways, and extrapolate published masses in three dimensions.',
};

export default function LowDimensionsPage() {
  return (
    <YangMillsPageLayout slug="two-dimensions-and-three">
      <PageHeader title="Two Dimensions and Three" theme="orange">
        <p>
          In two dimensions Yang–Mills theory can be solved exactly, with short formulas for every loop, and the continuum limit is a theorem. In three dimensions the lattice gives a mass gap to three digits, and parts of the theory have been constructed. Each step up in
          dimension removes a reason why the previous argument worked.
        </p>
      </PageHeader>

      <Section
        title="An Exact Solution"
        intro="SU(2) on a small torus, running live. The curves are formulas. Change the coupling and the size and see whether the points stay on them."
        demo={<ExactLoops />}
        minHeight={760}
      >
        <TheoremProof
          accent="orange"
          name="Loops in the plane"
          statement={
            <>
              On the infinite two-dimensional lattice with Wilson’s action, a loop that encloses A plaquettes without crossing itself has average ⟨½ Tr W⟩ = u<sup>A</sup>, where u = I<sub>2</sub>(β)/I<sub>1</sub>(β). If the spacing a → 0 with β = 4/(g²a²) and the physical area 𝒜 = Aa² fixed, the average tends to
              exp(−3g²𝒜/8).
            </>
          }
        >
          <p>
            Choose the gauge in which the links along one direction are the identity. Then each of the other links is the product of the plaquettes to its left, and changing variables from links to plaquettes turns the probability into a product: the plaquettes are independent random elements of
            SU(2), each with density proportional to exp(β · ½ Tr U).
          </p>
          <p>
            The loop W is a product of the A plaquettes inside it, each conjugated by some path. The density of each is unchanged by conjugation, so averaging over it replaces U by a multiple of the identity, and the multiple is ⟨½ Tr U⟩ = u. This leaves u<sup>A</sup>.
          </p>
          <p>
            For large β, u = 1 − 3/(2β) + O(1/β²). With β = 4/(g²a²) and A = 𝒜/a², u<sup>A</sup> = (1 − 3g²a²/8 + O(a⁴))<sup>𝒜/a²</sup> → exp(−3g²𝒜/8).
          </p>
        </TheoremProof>
        <Prose>
          Alexander Migdal found the solution in 1975. Bruce Driver, and Leonard Gross, Christopher King and Ambar Sengupta, constructed the continuum theory on the plane in 1989. Edward Witten computed its partition functions on surfaces in 1991, and Thierry Lévy built it on every compact surface.
        </Prose>
      </Section>

      <Section
        title="One Limit from Three Lattices"
        intro="There are many ways to put the theory on a lattice. Refine three of them at a fixed area, and watch where they go."
        demo={<SameLimit />}
        minHeight={800}
      >
        <Prose>
          This independence is called universality. In two dimensions you can check it with a formula. In four dimensions it is expected on the same grounds and has not been proved: the construction assessed in November 2026 takes limits along
          a subsequence, and whether every subsequence gives the same theory is an open question. <Lesson slug="the-state-of-the-problem" /> has the details.
        </Prose>
      </Section>

      <Section
        title="Three Dimensions, Measured"
        intro="Real results from eleven lattices. Choose how many of the finest to trust and extrapolate to zero spacing."
        demo={<ThreeDimensions />}
        minHeight={760}
      >
        <DeepDive title="What has been proved in three dimensions" accentColor="orange">
          <p>
            For the abelian group U(1) on a three-dimensional lattice, Markus Göpfert and Gerhard Mack proved in 1982 that static charges are confined at every coupling. Polyakov had explained why in 1977: magnetic monopoles, which are instantons in three dimensions, form a gas that gives the photon a mass.
          </p>
          <p>
            For non-abelian groups, Tadeusz Bałaban proved bounds in the 1980s that control the lattice theory uniformly as the spacing shrinks in a fixed box. A newer approach evolves a random field by the Yang–Mills flow with noise added. Ajay Chandra, Ilya Chevyrev, Martin Hairer and Hao Shen made
            sense of that equation in two dimensions (2022) and, for short times and with a Higgs field, in three (2024).
          </p>
          <p>
            In the autumn of 2026 Levent Alpöge and Ethan Sussman posted a manuscript, written largely by AI systems, that claims a construction of the continuum theory in three dimensions. They ask readers to treat it as tentative until it has been verified. It does not claim a mass gap.
          </p>
        </DeepDive>
        <Prose>
          In three dimensions the interaction dies away as a power of the distance when you look closer, so the short-distance behaviour is much easier to control than in four. At long distances the difficulty is the same: the gap is a statement about strong
          coupling. For flows of connections and metrics, see <ModuleLink href="/geometric-flows">Geometric Flows</ModuleLink>.
        </Prose>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>In two dimensions plaquettes are independent, and a simple loop of area 𝒜 has average exp(−3g²𝒜/8) for SU(2).</li>
          <li>Different lattice actions have the same continuum limit there.</li>
          <li>In three dimensions the lattice gives √σ ≈ 0.335 g² and a gap of about 1.59 g² for SU(2).</li>
          <li>A proof of the mass gap in the continuum is missing in three dimensions as well as in four.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
