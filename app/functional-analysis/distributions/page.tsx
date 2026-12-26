import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { NeedleDemo } from '@/components/FunctionalAnalysis/Distributions/NeedleDemo';
import { AnySlopeDemo } from '@/components/FunctionalAnalysis/Distributions/AnySlopeDemo';
import { TentPoleDemo } from '@/components/FunctionalAnalysis/Distributions/TentPoleDemo';

export const metadata: Metadata = {
  title: 'Slopes for Everything | Functional Analysis | MathAtlas',
  description:
    'Dirac’s delta made honest. Differentiate functions with jumps, and see when a function of finite energy has a value at a point.',
};

export default function DistributionsPage() {
  return (
    <FunctionalAnalysisPageLayout slug="distributions">
      <PageHeader title="Slopes for Everything" theme="fuchsia">
        <p>Paul Dirac used a function that is 0 everywhere except at one point, and so tall there that its area is 1. There is no such function. Everything he did with it was right all the same. How can that be?</p>
      </PageHeader>

      <DemoSection title="What a Needle Reports" try="Make the needle thinner and watch the number it reports. Then try the pair, one spike up and one down." demo={<NeedleDemo />} minHeight={1150}>
        <Prose>Don’t ask what a needle is. Ask what it does to a smooth function φ under the integral. The needles themselves have no limit, but their reports have. So define the limit by its report: δ is the rule φ ↦ φ(0). It is a functional on a space of very smooth functions, the test functions, that vanish outside some interval.</Prose>
        <Prose>A distribution is any such rule that is linear and suitably continuous. Every ordinary function <em>f</em> gives one, φ ↦ ∫ <em>f</em>φ, so nothing old is lost. Sergei Sobolev worked with such functionals from 1935 or so, and Laurent Schwartz built the full theory after the war. It was the work for which Schwartz received the Fields Medal in 1950.</Prose>
      </DemoSection>

      <DemoSection title="The Slope of a Jump" try="Draw a function with breaks. Slide the bump across a break and compare the numbers." demo={<AnySlopeDemo />} minHeight={1300}>
        <Prose>For smooth functions, integrating by parts moves the derivative from one factor to the other and changes the sign. The bump is 0 at the ends, so nothing else is left. Turn that rule into a definition:</Prose>
        <Formula><em>T</em>′(φ) = −<em>T</em>(φ′)</Formula>
        <TheoremProof name="everything has a slope" accent="fuchsia" statement={<>Every distribution has derivatives of all orders, and they respect limits: if <em>T</em><sub><em>n</em></sub>(φ) → <em>T</em>(φ) for every test function φ, then <em>T</em><sub><em>n</em></sub>′(φ) → <em>T</em>′(φ) for every φ.</>}>
          <p>If φ is a test function then so is φ′, so −<em>T</em>(φ′) makes sense. It is linear in φ, and continuous because taking the slope is continuous on the space of test functions. So <em>T</em>′ is a distribution, and it can be differentiated in turn.</p>
          <p>For the limits: φ′ is again a test function, so <em>T</em><sub><em>n</em></sub>′(φ) = −<em>T</em><sub><em>n</em></sub>(φ′) → −<em>T</em>(φ′) = <em>T</em>′(φ).</p>
        </TheoremProof>
        <Prose>Compare that with ordinary calculus, where a limit of smooth functions may have no slope anywhere. The price is that distributions can’t in general be multiplied by one another. There is no sensible δ times δ. In quantum field theory, where such products are wanted, that is a source of real difficulty.</Prose>
      </DemoSection>

      <DemoSection title="Can a Needle Hold Up a Tent?" try="Thin the pole in one, two and three dimensions, and watch the energy." demo={<TentPoleDemo />} minHeight={1150}>
        <Prose>Take all functions whose slopes, in this new sense, have a finite integral of the square. This is a Sobolev space, and it is where most equations of physics and engineering are solved today. Its members needn’t have slopes at every point. Do they even have values at every point? That depends on the dimension.</Prose>
        <TheoremProof kind="Proposition" name="on a line, energy controls values" accent="fuchsia" statement={<>If <em>u</em> on an interval has a finite energy <em>E</em> = ∫ <em>u</em>′(<em>x</em>)<sup>2</sup> d<em>x</em>, then |<em>u</em>(<em>b</em>) − <em>u</em>(<em>a</em>)| ≤ √<em>E</em> · √|<em>b</em> − <em>a</em>| for all <em>a</em> and <em>b</em> in it.</>}>
          <p>The difference <em>u</em>(<em>b</em>) − <em>u</em>(<em>a</em>) is the integral of <em>u</em>′ · 1 from <em>a</em> to <em>b</em>. By Cauchy–Schwarz it is at most the root of ∫ <em>u</em>′<sup>2</sup> times the root of ∫ 1, and the second integral is |<em>b</em> − <em>a</em>|.</p>
        </TheoremProof>
        <Prose>So a bounded energy gives a common limit on wiggling, and the value at a point is a fair question. In the plane it fails, though only just: the least energy ∫ |∇<em>u</em>|<sup>2</sup> of a tent of height 1 over a disc of radius 1, held up by a pole of radius <em>r</em>, is 2π ⁄ log(1 ⁄ <em>r</em>) (the demo counts half of that integral), which goes to 0, but very slowly. This is why pinning a sheet of rubber at a single point is no use in theory, and why a computer that does it gets an answer which creeps as the grid gets finer.</Prose>
        <DeepDive title="How to solve an equation with this" accentColor="fuchsia">
          <p>To solve −<em>u</em>″ = <em>f</em> with the ends held at 0, multiply by a test function φ and integrate by parts: ∫ <em>u</em>′φ′ = ∫ <em>f</em>φ. The left-hand side is an inner product, the one in which length is the root of the energy. The right-hand side is a bounded functional of φ. So the theorem of Riesz and Fréchet says that there is exactly one <em>u</em>, and <em>f</em> needn’t even be continuous. The same argument works in any number of dimensions. The finite element method then replaces <em>u</em> by its shadow on a space of simple functions over a mesh.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A distribution is known by what it does to test functions. Dirac’s delta is the rule that reads off a value.</li>
          <li>Every distribution has a slope, defined by moving the derivative onto the test function. A jump turns into a delta of the same size.</li>
          <li>On a line a finite energy makes values at points meaningful. In the plane and beyond it doesn’t.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/fourier/fourier-transform">The Fourier Transform</ModuleLink> for the spectrum of a needle, <ModuleLink href="/measure-theory/densities-and-radon-nikodym">Densities and Radon–Nikodym</ModuleLink> for point masses as measures, and <ModuleLink href="/quantum-mechanics/position-and-momentum">Position and Momentum</ModuleLink> for Dirac’s use of the delta.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
