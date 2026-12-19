import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CorrelationDecay } from '@/components/YangMills/MassGap/CorrelationDecay';
import { DriveTheChain } from '@/components/YangMills/MassGap/DriveTheChain';
import { QuantumChain } from '@/components/YangMills/MassGap/QuantumChain';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'What a Mass Gap Is | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'A mass gap seen three ways: the spectrum of a quantum spin chain solved exactly, the exponential decay of correlations, and a row of pendulums that will not carry slow waves.',
};

export default function MassGapPage() {
  return (
    <YangMillsPageLayout slug="what-a-mass-gap-is">
      <PageHeader title="What a Mass Gap Is" theme="orange">
        <p>
          A system has a gap when its first excitation costs a definite amount of energy, however large the system is. The same fact shows up as a length: distant parts forget each other
          exponentially fast. The models here are simple enough to solve exactly, so you can see both sides of the statement and check that they agree. For Yang–Mills theory nobody has an
          exact solution in four dimensions.
        </p>
      </PageHeader>

      <Section
        title="A Ring of Quantum Magnets"
        intro="Each magnet wants to agree with its neighbours and is also shaken by a sideways field h. Change h, then add sites, and see which energies survive."
        demo={<QuantumChain />}
        minHeight={760}
      >
        <Prose>
          The official statement asks for a unique vacuum as well as a gap, and this model shows why both words are needed. For h below 1 there are two ground states, and an “excitation” that costs nothing only exchanges them.
          Away from h = 1 the gap is open. At exactly h = 1 it closes, and the chain has no length scale of its own.
        </Prose>
      </Section>

      <Section
        title="Forgetting at a Distance"
        intro="Here is a chain of forty thousand spins, drawn from the exact probability distribution. How alike are two spins r sites apart? Choose the kind of spin and the coupling."
        demo={<CorrelationDecay />}
        minHeight={780}
      >
        <TheoremProof
          accent="orange"
          name="a gap makes correlations decay"
          statement={
            <>
              Let H have a unique ground state Ω with energy 0 and no other spectrum below Δ. For an observable A with ⟨Ω, AΩ⟩ = 0 put C(t) = ⟨AΩ, e<sup>−tH</sup>AΩ⟩. Then C(t) ≤ e<sup>−Δt</sup>C(0). If conversely C(t) ≤ c<sub>A</sub>e<sup>−Δt</sup> for a dense set of
              vectors AΩ orthogonal to Ω, then H has no spectrum in (0, Δ).
            </>
          }
        >
          <p>
            The vector AΩ is orthogonal to Ω, so it lies where H ≥ Δ, and there e<sup>−tH</sup> ≤ e<sup>−Δt</sup>. That gives the first claim.
          </p>
          <p>
            For the second, suppose H had spectrum in (0, Δ − ε) for some ε &gt; 0. Some AΩ from the dense set has a component of size a &gt; 0 there, so C(t) ≥ a²e<sup>−(Δ − ε)t</sup>. For large t that exceeds c<sub>A</sub>e<sup>−Δt</sup>, a
            contradiction.
          </p>
        </TheoremProof>
        <Prose>
          So a gap can be measured without ever finding an energy: look at how a correlation falls off in time, and read the slope. In a relativistic theory time and space are alike, and the slope is
          the mass of the lightest particle that A can create. <Lesson slug="glueballs" /> does exactly that for the gauge field.
        </Prose>
      </Section>

      <Section
        title="A Row That Refuses Slow Waves"
        intro="A row of pendulums is joined by springs, and the first one is shaken by hand. Compare your frequency with the orange curve of waves that can travel."
        demo={<DriveTheChain />}
        minHeight={860}
      >
        <Prose>
          This is the field with mass m in miniature, with ω² = m² + 4 sin²(k/2), close to ω² = m² + k² for long waves. Multiply by Planck’s constant and it is Einstein’s relation between energy, mass and momentum. Each pendulum’s own weight puts the
          mass in by hand here. In Yang–Mills theory no term of that kind is allowed, because it would break the gauge symmetry, so the gap has to come out of the dynamics.
        </Prose>
        <DeepDive title="Gaps are hard to decide in general" accentColor="orange">
          <p>
            One might hope for a general method that takes a description of a quantum system and reports whether it has a gap. Toby Cubitt, David Perez-Garcia and Michael Wolf proved in 2015 that for two-dimensional quantum spin systems there is none: the question is undecidable, because
            a Turing machine’s halting problem can be encoded in the interactions (<em>Nature</em> 528, 207). Their systems are artificial and say nothing directly about gauge theory, but they rule out a universal recipe.
            For the halting problem itself, see <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink>.
          </p>
          <p>
            Some gaps in natural models also took a long time. Duncan Haldane argued in 1983 that a chain of quantum spins has a gap when the spin is a whole number and none when it is a half-integer. A model in which the whole-number case can be proved came in 1987 from Affleck, Kennedy, Lieb and Tasaki.
            For the ordinary spin-1 Heisenberg chain the gap is measured to many digits by computer, and a proof is still missing.
          </p>
        </DeepDive>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>A gap is a least excitation energy that stays above zero as the system grows without limit.</li>
          <li>It is equivalent to exponential decay of correlations, with length 1/Δ.</li>
          <li>The quantum Ising chain has a gap for every field except h = 1, where it closes.</li>
          <li>Below the gap frequency a system cannot carry waves, only a disturbance that dies away.</li>
          <li>In Yang–Mills theory no mass may be written into the equations, so a gap must come from the interactions.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
