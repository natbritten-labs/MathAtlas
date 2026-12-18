import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { ParabolicBoxes } from '@/components/NavierStokes/PartialRegularity/ParabolicBoxes';
import { BkmTest } from '@/components/NavierStokes/PartialRegularity/BkmTest';
import { LocalTest } from '@/components/NavierStokes/PartialRegularity/LocalTest';

export const metadata: Metadata = {
  title: 'Partial Regularity | The Navier–Stokes Problem | MathAtlas',
  description:
    'If singularities exist, how many can there be? Measure candidate sets with parabolic boxes, run the Beale–Kato–Majda criterion on real histories of vorticity, and zoom in with the Caffarelli–Kohn–Nirenberg test.',
};

export default function PartialRegularityPage() {
  return (
    <NavierStokesPageLayout slug="partial-regularity">
      <PageHeader title="Partial Regularity" theme="violet">
        <p>
          Nobody has proved that singularities never happen, but it is possible to prove that they are rare. Vladimir Scheffer began this programme in the 1970s, and in
          1982 Luis Caffarelli, Robert Kohn and Louis Nirenberg proved the strongest result of its kind: the singular points in space and time could not fill even a short
          curve. Together with a criterion for when breakdown can happen at all, this says a good deal about what a singularity would have to look like.
        </p>
      </PageHeader>

      <DemoSection
        title="How Big Could the Singular Set Be?"
        intro="Space and time do not scale alike: shrink lengths by two and durations shrink by four. So measure with boxes r wide and r² long. Try some shapes a singular set might have."
        demo={<ParabolicBoxes />}
        minHeight={820}
      >
        <Theorem name="Caffarelli, Kohn and Nirenberg, 1982" accent="violet">
          For a suitable weak solution of the Navier–Stokes equations in three dimensions, the set of singular points in space-time has one-dimensional parabolic Hausdorff
          measure zero.
        </Theorem>
        <Prose>
          “Suitable” means that the energy inequality holds locally as well as overall, and such solutions always exist. Fanghua Lin gave a shorter proof in 1998. Nobody has
          improved the dimension 1 in this generality. For dimension and measure themselves, see <ModuleLink href="/measure-theory">Measure Theory</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection
        title="A Warning Light for Breakdown"
        intro="Keep a running total of the largest vorticity. If a smooth flow is to break down at time T, that total must become infinite by T. Test some growth rates, a real flow, and a model that does break."
        demo={<BkmTest />}
        minHeight={760}
      >
        <Formula>
          breakdown at T &nbsp; ⟹ &nbsp; ∫<sub>0</sub>
          <sup>T</sup> max|ω(·, t)| dt = ∞
        </Formula>
        <Prose>
          J. Thomas Beale, Tosio Kato and Andrew Majda proved this for the Euler equations in 1984, and it holds for Navier–Stokes too. It is the standard check on any
          computer experiment that claims to see a singularity: vorticity growth slower than 1/(T − t) cannot be one.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Zooming In on One Point"
        intro="Partial regularity rests on a local test. Take a small cylinder of space and time ending at the point, add up the dissipation inside, and divide by the radius."
        demo={<LocalTest />}
        minHeight={640}
      >
        <Theorem name="Local regularity criterion" accent="violet">
          There is an ε &gt; 0 such that if limsup<sub>r→0</sub> r<sup>−1</sup>∬<sub>Q<sub>r</sub></sub>|∇u|² dx dt ≤ ε, where Q<sub>r</sub> is the cylinder of radius r and
          duration r² ending at a point, then the solution is smooth near that point.
        </Theorem>
        <DeepDive title="From a local test to a count of singular points" accentColor="violet">
          <p>
            Dissipation divided by radius is the combination that the scaling of <LessonLink slug="scaling-and-criticality" /> leaves unchanged. So the test is fair: it
            asks the same thing at every size.
          </p>
          <p>
            At a singular point the test must fail at arbitrarily small radii, so there are small cylinders around it with ∬|∇u|² &gt; εr. Cover the singular set with such
            cylinders, choose a disjoint family by Vitali’s covering lemma, and add: the sum of the radii is at most a constant times ε⁻¹ times the dissipation in a tiny
            neighbourhood of the set. The total dissipation is finite, by the energy inequality, so as the cylinders shrink that bound goes to zero. The sum of the radii is
            exactly what one-dimensional parabolic measure counts.
          </p>
        </DeepDive>
      </DemoSection>

      <Takeaways
        points={[
          'Parabolic boxes, r wide and r² long, are the fair way to measure sets in space-time for these equations.',
          'The singular set of a suitable weak solution has zero one-dimensional parabolic measure. No singularity can persist in time.',
          'A smooth flow can break down at T only if the integral of max|ω| from 0 to T is infinite.',
          'A point is smooth if the dissipation nearby, divided by the radius, is small at small scales.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="vorticity" /> for what drives vorticity growth, <LessonLink slug="euler-singularities" /> for the model in the second demo, and{' '}
            <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for convergence of integrals.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
