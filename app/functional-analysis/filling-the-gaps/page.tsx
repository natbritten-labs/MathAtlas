import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { CauchyDemo } from '@/components/FunctionalAnalysis/Gaps/CauchyDemo';
import { WalkDemo } from '@/components/FunctionalAnalysis/Gaps/WalkDemo';
import { MissingMinimumDemo } from '@/components/FunctionalAnalysis/Gaps/MissingMinimumDemo';

export const metadata: Metadata = {
  title: 'Filling the Gaps | Functional Analysis | MathAtlas',
  description:
    'Find the holes in spaces of functions, fill them, and see why completeness decides whether a best solution exists at all.',
};

export default function FillingTheGapsPage() {
  return (
    <FunctionalAnalysisPageLayout slug="filling-the-gaps">
      <PageHeader title="Filling the Gaps" theme="fuchsia">
        <p>Fractions can close in on √2 without ever reaching a fraction. Functions can do the same: smooth curves that crowd together more and more, around something that is no longer a curve of their kind. Is there always something there to arrive at?</p>
      </PageHeader>

      <DemoSection title="Closing In on Nothing" try="Pick a sequence, then change the way of measuring, and see whether its members still crowd together." demo={<CauchyDemo />} minHeight={950}>
        <Prose>A sequence whose members get and stay as near to one another as you like ought to have a limit. If it always does, the space is called complete. Continuous functions, measured by their greatest height, form a complete space. Measured by average square they don’t: ramps can get steeper and steeper and close in on a jump, and a jump isn’t continuous.</Prose>
        <Prose>There are two ways out. Measure more strictly, or let more functions in. For the average square, letting in everything that sequences close in on gives the space called L<sup>2</sup>. That these are exactly the functions with a finite integral of the square, in Lebesgue’s sense, was found in 1907 by Frigyes Riesz and Ernst Fischer.</Prose>
        <Prose>A complete space with a norm is a Banach space, after Stefan Banach, whose thesis of 1920, printed in 1922, set down the rules. If the norm comes from an inner product as well, it is a Hilbert space.</Prose>
      </DemoSection>

      <DemoSection title="A Walk of Finite Length" try="Choose how fast the steps shrink, then flip some of them. Does the walk always stay in the tube?" demo={<WalkDemo />} minHeight={950}>
        <TheoremProof name="a test for completeness" accent="fuchsia" statement={<>A normed space is complete exactly when every walk of finite total length arrives: whenever ‖<em>x</em><sub>1</sub>‖ + ‖<em>x</em><sub>2</sub>‖ + … is finite, the sum <em>x</em><sub>1</sub> + <em>x</em><sub>2</sub> + … has a limit in the space.</>}>
          <p>Suppose the space is complete and the lengths have a finite sum. From step <em>m</em> to step <em>n</em> the walk moves by at most ‖<em>x</em><sub><em>m</em>+1</sub>‖ + … + ‖<em>x</em><sub><em>n</em></sub>‖, which is as small as we like for <em>m</em> large. So the walk is a Cauchy sequence and has a limit.</p>
          <p>Suppose every such walk arrives, and take any Cauchy sequence. Pick members <em>y</em><sub>1</sub>, <em>y</em><sub>2</sub>, … from it, each so late that all the later members are within 2<sup>−<em>k</em></sup> of <em>y</em><sub><em>k</em></sub>. The steps from one pick to the next have a total length of at most 1, so the picks converge. A Cauchy sequence with a convergent subsequence converges to the same limit.</p>
        </TheoremProof>
        <Prose>The theorem is a machine for making things. Want a continuous function with no slope anywhere? Add up smaller and smaller zigzags. Each step is harmless, the total length is finite, and completeness hands you the limit.</Prose>
      </DemoSection>

      <DemoSection title="The Lowest Price Nobody Pays" try="Draw a curve from −1 up to 1 and try to make it cheap. Then let it slide downhill." demo={<MissingMinimumDemo />} minHeight={950}>
        <Prose>In the nineteenth century many proofs began like this: among all curves that do the job, take the one with the least energy. Bernhard Riemann built a whole theory on such a step, and named the principle after Dirichlet. In 1870 Karl Weierstrass pointed out that there may be no such curve. This is Weierstrass’s example. The costs come as near to 0 as you like, and none of them is 0.</Prose>
        <TheoremProof kind="Proposition" name="Weierstrass’s example" accent="fuchsia" statement={<>Among curves <em>u</em> on [−1, 1] with a continuous slope, <em>u</em>(−1) = −1 and <em>u</em>(1) = 1, the cost ∫ <em>x</em><sup>2</sup><em>u</em>′(<em>x</em>)<sup>2</sup> d<em>x</em> has greatest lower bound 0, and no curve reaches it.</>}>
          <p>For a small ε take <em>u</em>(<em>x</em>) = arctan(<em>x</em> ⁄ ε) ⁄ arctan(1 ⁄ ε). Then <em>x</em><sup>2</sup><em>u</em>′(<em>x</em>)<sup>2</sup> is at most ε<sup>2</sup> ⁄ (<em>x</em><sup>2</sup> + ε<sup>2</sup>) divided by arctan(1 ⁄ ε)<sup>2</sup>, and its integral is at most πε ⁄ arctan(1 ⁄ ε)<sup>2</sup>, which goes to 0 with ε.</p>
          <p>If some curve had cost 0, then <em>xu</em>′(<em>x</em>) = 0 everywhere, so <em>u</em>′ = 0 except perhaps at 0, and by continuity there too. A curve without slope is level and can’t climb from −1 to 1.</p>
        </TheoremProof>
        <Prose>Dirichlet’s principle itself was sound, but a proof had to wait for David Hilbert, around 1900. The lesson stuck: before you compute the best solution, show that there is one. That usually takes a complete space, and an energy that suits it.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A space is complete if every sequence that crowds together has a limit in it. Whether it does depends on the way of measuring.</li>
          <li>Complete means that every walk of finite total length arrives somewhere. This is how functions too strange to write down get made.</li>
          <li>A best function need not exist. Without completeness, or with the wrong energy, the lowest price may never be paid.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/real-analysis/what-is-a-real-number">What Is a Real Number?</ModuleLink> for the holes between fractions, <ModuleLink href="/real-analysis/contractions-and-fixed-points">Contractions and Fixed Points</ModuleLink> for solving equations by walking, and <ModuleLink href="/real-analysis/monsters">Monsters</ModuleLink> for curves without slopes.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
