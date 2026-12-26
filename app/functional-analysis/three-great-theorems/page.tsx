import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { DodgeDemo } from '@/components/FunctionalAnalysis/Great/DodgeDemo';
import { OneBoundDemo } from '@/components/FunctionalAnalysis/Great/OneBoundDemo';
import { GlidingHumpDemo } from '@/components/FunctionalAnalysis/Great/GlidingHumpDemo';

export const metadata: Metadata = {
  title: 'Three Great Theorems | Functional Analysis | MathAtlas',
  description:
    'Baire, Banach and Steinhaus at work. Build a continuous function whose Fourier series diverges at a point, and see why no list of functions was needed to know it exists.',
};

export default function ThreeGreatTheoremsPage() {
  return (
    <FunctionalAnalysisPageLayout slug="three-great-theorems">
      <PageHeader title="Three Great Theorems" theme="fuchsia">
        <p>A complete space is roomy. So roomy that you can dodge infinitely many obstacles, one after another, and still have somewhere left to stand. From that single fact come three theorems that hold much of analysis together.</p>
      </PageHeader>

      <DemoSection title="Dodge Every Fraction" try="Slide the white dot and take piece after piece. Each one leaves out the next fraction on the list." demo={<DodgeDemo />} minHeight={850}>
        <Prose>Think of a set as thin if it has no whole ball inside it, not even after its edge has been added. A line in the plane is thin, and so is a single point on a line. René Baire showed in 1899 that thin sets can’t add up to the whole, even if there is an endless list of them.</Prose>
        <TheoremProof name="Baire" accent="fuchsia" statement={<>A complete space with at least one point is never the union of a list <em>A</em><sub>1</sub>, <em>A</em><sub>2</sub>, … of closed sets none of which contains a ball.</>}>
          <p>Start with any ball. Since <em>A</em><sub>1</sub> contains no ball, some point of the open ball is outside <em>A</em><sub>1</sub>; since <em>A</em><sub>1</sub> is closed, a small closed ball <em>B</em><sub>1</sub> around that point avoids it. In the same way find a closed ball <em>B</em><sub>2</sub> inside <em>B</em><sub>1</sub> that avoids <em>A</em><sub>2</sub>, and so on, with radii that go down to 0.</p>
          <p>The centres form a Cauchy sequence, because from number <em>n</em> onwards they all lie in <em>B</em><sub><em>n</em></sub>. The space is complete, so they have a limit. It lies in every <em>B</em><sub><em>n</em></sub>, and hence in none of the sets <em>A</em><sub><em>n</em></sub>.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="One Bound for All" try="Draw a function and watch the answers settle. Then look at the norms of the questions, and at the function each is worst for." demo={<OneBoundDemo />} minHeight={1000}>
        <TheoremProof name="uniform boundedness: Banach and Steinhaus" accent="fuchsia" statement={<>Let <em>T</em><sub>1</sub>, <em>T</em><sub>2</sub>, … be bounded operators on a Banach space. If for each single <em>f</em> the sizes ‖<em>T</em><sub>1</sub><em>f</em>‖, ‖<em>T</em><sub>2</sub><em>f</em>‖, … stay below some bound, which may depend on <em>f</em>, then one bound serves all the norms ‖<em>T</em><sub><em>n</em></sub>‖.</>}>
          <p>Let <em>A</em><sub><em>k</em></sub> be the set of all <em>f</em> with ‖<em>T</em><sub><em>n</em></sub><em>f</em>‖ ≤ <em>k</em> for every <em>n</em>. Each <em>A</em><sub><em>k</em></sub> is closed, and by assumption every <em>f</em> lies in one of them. So by Baire’s theorem some <em>A</em><sub><em>k</em></sub> contains a ball, say with centre <em>a</em> and radius <em>r</em>.</p>
          <p>For ‖<em>h</em>‖ ≤ <em>r</em> both <em>a</em> + <em>h</em> and <em>a</em> are in <em>A</em><sub><em>k</em></sub>, so ‖<em>T</em><sub><em>n</em></sub><em>h</em>‖ ≤ ‖<em>T</em><sub><em>n</em></sub>(<em>a</em> + <em>h</em>)‖ + ‖<em>T</em><sub><em>n</em></sub><em>a</em>‖ ≤ 2<em>k</em>. Scaling gives ‖<em>T</em><sub><em>n</em></sub>‖ ≤ 2<em>k</em> ⁄ <em>r</em> for every <em>n</em>.</p>
        </TheoremProof>
        <Prose>Read it backwards. If the norms have no common bound, then for some single <em>f</em> the answers run away. You needn’t find that <em>f</em>: there must be one. For Fourier sums the norms grow like a logarithm, so there is a continuous function whose Fourier series fails at 0. The theorem of 1927 has a proof by Baire’s theorem, which Stanisław Saks suggested; the first proofs, by Hahn and by Banach in 1922, went by gliding humps.</Prose>
      </DemoSection>

      <DemoSection title="The Hump That Breaks Everything" try="Place humps one after another. The function stays calm; watch its Fourier sum at 0." demo={<GlidingHumpDemo />} minHeight={1050}>
        <Prose>Here is that function, built by hand. Each hump is harmless on its own and made small enough that all of them add up to a continuous function. But one particular Fourier sum catches a hump half finished, before its second half has cancelled the first. By then the sum has climbed as high as a logarithm, and each new hump, sent off to frequencies of its own, does it again and higher.</Prose>
        <Prose>Paul du Bois-Reymond found the first such function in the 1870s, to general surprise. How bad can it get? For one point, or for any set of length 0, the series of a continuous function can fail. But Lennart Carleson proved in 1966 that at almost every point it converges. The bad points can never fill any length.</Prose>
        <DeepDive title="The other two: open mapping and closed graph" accentColor="fuchsia">
          <p>Both rest on Baire’s theorem as well. The open mapping theorem says that a bounded operator from one Banach space onto all of another sends open sets to open sets. In particular, if it also mixes nothing up, its inverse is bounded: solve the equation for every right-hand side, in exactly one way, and the solution depends continuously on the data without further proof.</p>
          <p>The closed graph theorem says when an operator defined on a whole Banach space is bounded: it is enough that, whenever <em>f</em><sub><em>n</em></sub> → <em>f</em> and <em>Tf</em><sub><em>n</em></sub> → <em>g</em>, we have <em>g</em> = <em>Tf</em>. One is allowed to assume that the outputs converge, which is often most of the work.</p>
          <p>Taking slopes, with height as the measure on both sides, passes this last test and is unbounded. There is no contradiction: it is defined only on the functions with a continuous slope, and measured by height that space isn’t complete.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>In a complete space endlessly many thin sets can’t cover everything. That is Baire’s theorem, and it is a way of proving that things exist.</li>
          <li>If a list of operators is bounded at each function separately, then it is bounded by one number.</li>
          <li>So some continuous function has a Fourier series that diverges at a point. Carleson’s theorem says that such points have total length 0.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/fourier/convergence-and-gibbs">Convergence and Gibbs</ModuleLink> for Fourier sums near a jump, <ModuleLink href="/real-analysis/monsters">Monsters</ModuleLink> for other functions built to break rules, and <ModuleLink href="/set-theory/uncountable-sets">Uncountable Sets</ModuleLink> for another way to dodge a list.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
