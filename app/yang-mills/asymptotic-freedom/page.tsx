import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ContinuumLimit } from '@/components/YangMills/Freedom/ContinuumLimit';
import { ScreenOrNot } from '@/components/YangMills/Freedom/ScreenOrNot';
import { SpinCousin } from '@/components/YangMills/Freedom/SpinCousin';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Asymptotic Freedom | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'Why the force weakens at short distances and where a mass can come from. Choose the particles, extrapolate published lattice data to zero spacing, and simulate a two-dimensional cousin with a gap.',
};

export default function FreedomPage() {
  return (
    <YangMillsPageLayout slug="asymptotic-freedom">
      <PageHeader title="Asymptotic Freedom" theme="orange">
        <p>
          The classical Yang–Mills equations in four dimensions contain no length and no mass. The quantum theory has a coupling that depends on the distance at which it is measured, weak at short distances and strong at long ones. The distance where it
          becomes strong is a length that the equations did not contain. The size of the mass gap should be set by it.
        </p>
      </PageHeader>

      <Section
        title="Who Screens?"
        intro="Choose a group and its particles. Each kind pushes the coupling one way by its charge and the other way by its spin."
        demo={<ScreenOrNot />}
        minHeight={860}
      >
        <Formula>
          μ dg/dμ = −b<sub>0</sub> g³/16π² − …, b<sub>0</sub> = 11N/3 − 2n<sub>f</sub>/3
        </Formula>
        <Prose>
          David Gross and Frank Wilczek, and independently David Politzer, published the sign in the same issue of <em>Physical Review Letters</em> in 1973, and shared the Nobel Prize in 2004. Iosif Khriplovich had found the coefficient for SU(2) in 1969. The split between
          charge and spin used in the demo is the account given by Niels Kjær Nielsen in 1981: a particle of helicity ±s in a representation of index T adds (−1)<sup>2s</sup>(4s² − ⅓)T.
        </Prose>
        <TheoremProof
          accent="orange"
          name="The gap is invisible in perturbation theory"
          kind="Proposition"
          statement={
            <>
              Suppose a mass m in pure Yang–Mills theory does not depend on the scale μ at which the coupling g is defined. Then, with the beta function at one loop, m = cμ exp(−8π²/(b<sub>0</sub>g²)) for a number c, and every coefficient of its Taylor series in g at g = 0 is zero.
            </>
          }
        >
          <p>
            By dimensions m = μf(g). Independence of μ gives 0 = f + f′·μ dg/dμ = f − f′b<sub>0</sub>g³/16π², so f′/f = 16π²/(b<sub>0</sub>g³) and ln f = −8π²/(b<sub>0</sub>g²) + constant. As g → 0 this function and all its derivatives tend to zero faster than any power
            of g.
          </p>
        </TheoremProof>
        <Prose>
          So no calculation that expands in powers of g can find the gap, however many terms it keeps. It also explains the shape of the Millennium problem: what is needed is control of the theory where g is not small.
        </Prose>
      </Section>

      <Section
        title="Taking the Continuum Limit"
        intro="Published masses from six lattices for each group. On the left they all shrink as β grows. On the right, see what their ratio does."
        demo={<ContinuumLimit />}
        minHeight={820}
      >
        <Prose>
          Because g gets weaker at short distances, making the lattice finer means sending β = 2N/g² to infinity. The spacing shrinks exponentially in β, and a physical mass becomes a smaller and smaller number in lattice units. The continuum
          theory lives in the ratios that remain. If am reached zero at some finite β, the gap would close and the picture would be wrong. Nothing of the kind has been seen.
        </Prose>
      </Section>

      <Section
        title="A Cousin You Can Simulate"
        intro="Arrows in three dimensions, placed on a flat sheet, with neighbours preferring to agree. This model is also asymptotically free, and its correlation length can be measured live."
        demo={<SpinCousin />}
        minHeight={860}
      >
        <DeepDive title="What is known about the cousin" accentColor="orange">
          <p>
            The O(3) model has no gauge symmetry, but shares the features that make Yang–Mills hard: classically it has no scale, its coupling weakens at short distances, and it has instantons. Alexander Polyakov pointed out the parallel in 1975. Peter Hasenfratz, Michele Maggiore and Ferenc Niedermayer
            found its mass exactly in 1990, m = (8/e)Λ in a standard scheme, by assuming that the model is integrable. That argument is convincing and is not a proof.
          </p>
          <p>
            Whether correlations decay exponentially at every coupling was itself a well-known open problem. In October 2026 OpenAI released a preprint claiming a proof for all O(n) models in two dimensions with n ≥ 3, with part of the argument checked in Lean, and an independent
            preprint by other authors followed in November (arXiv:2611.04908). As of 18 December 2026 neither had been published in a journal.
          </p>
        </DeepDive>
        <Prose>
          For the idea of a coupling that depends on scale, see <ModuleLink href="/quantum-field-theory/the-renormalisation-group">Quantum Field Theory: The Renormalisation Group</ModuleLink>. The masses in the second demo are explained in{' '}
          <Lesson slug="glueballs" />.
        </Prose>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Charge screens and spin does the reverse. For gluons spin wins, and the coupling of SU(N) falls at short distances.</li>
          <li>SU(3) keeps this property with up to sixteen kinds of quark.</li>
          <li>A mass in pure Yang–Mills theory depends on the coupling through exp(−8π²/(b<sub>0</sub>g²)), which perturbation theory cannot see.</li>
          <li>In the continuum limit masses in lattice units go to zero and their ratios tend to constants.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
