import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, LINK, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { SamplesDemo } from '@/components/FunctionalAnalysis/Points/SamplesDemo';
import { ArrowsDemo } from '@/components/FunctionalAnalysis/Points/ArrowsDemo';
import { NearAndFarDemo } from '@/components/FunctionalAnalysis/Points/NearAndFarDemo';

export const metadata: Metadata = {
  title: 'When a Point Is a Function | Functional Analysis | MathAtlas',
  description:
    'Treat a whole function as one point. Sample it into two numbers, then three, then 128, add functions like arrows, and measure the distance between them in four ways.',
};

export default function WhenAPointIsAFunctionPage() {
  return (
    <FunctionalAnalysisPageLayout slug="when-a-point-is-a-function">
      <PageHeader title="When a Point Is a Function" theme="fuchsia">
        <p>A point on a map is two numbers. A point in a room is three. What if a point needed infinitely many, one for every place along a curve? Then a whole function would be a single point, and we could ask how long it is, how far it is from another, and at what angle they meet.</p>
      </PageHeader>

      <DemoSection title="Two Numbers, Three Numbers, a Curve" try="Start with two bars and drag the point. Then ask for more bars." demo={<SamplesDemo />} minHeight={900}>
        <Prose>A list of two numbers can be drawn as a point or as a row of two bars. Nothing is gained or lost either way. With more bars the point moves into a space we can’t draw, but the arithmetic goes on unchanged: Pythagoras still gives the length, as the root of a sum of squares.</Prose>
        <Prose>Let the bars become so many and so thin that they fill in a curve. The sum of squares turns into an integral, and the geometry survives.</Prose>
        <Formula><span className="font-sans">‖</span><em>f</em><span className="font-sans">‖</span> = √ ∫<sub>0</sub><sup>1</sup> <em>f</em>(<em>x</em>)<sup>2</sup> d<em>x</em></Formula>
        <Prose>This is the step that founded the field. Maurice Fréchet’s thesis of 1906 spoke of distances between things of any kind at all, functions among them. In 1908 Erhard Schmidt gave the endless lists of numbers with a finite sum of squares a geometry, with lengths and right angles.</Prose>
      </DemoSection>

      <DemoSection title="Functions as Arrows" try="Draw two functions and see them as two arrows. Can you draw a pair at a right angle?" demo={<ArrowsDemo />} minHeight={1050}>
        <Prose>Two functions, like two arrows, always lie in one plane, so an honest picture of the pair is possible: their true lengths and the true angle between them. The angle comes from the inner product, which multiplies the functions height by height and takes the average.</Prose>
        <TheoremProof name="the Cauchy–Schwarz inequality" accent="fuchsia" statement={<>For any two functions with finite length, |⟨<em>f</em>, <em>g</em>⟩| ≤ ‖<em>f</em>‖ ‖<em>g</em>‖. So ⟨<em>f</em>, <em>g</em>⟩ ⁄ (‖<em>f</em>‖ ‖<em>g</em>‖) is always between −1 and 1, and is the cosine of an angle.</>}>
          <p>If <em>g</em> = 0 both sides are 0. Otherwise take <em>f</em> and subtract its part along <em>g</em>: put <em>h</em> = <em>f</em> − <em>cg</em> with <em>c</em> = ⟨<em>f</em>, <em>g</em>⟩ ⁄ ‖<em>g</em>‖<sup>2</sup>. A squared length is never negative, so</p>
          <Formula>0 ≤ <span className="font-sans">‖</span><em>f</em> − <em>cg</em><span className="font-sans">‖</span><sup>2</sup> = <span className="font-sans">‖</span><em>f</em><span className="font-sans">‖</span><sup>2</sup> − 2<em>c</em>⟨<em>f</em>, <em>g</em>⟩ + <em>c</em><sup>2</sup><span className="font-sans">‖</span><em>g</em><span className="font-sans">‖</span><sup>2</sup> = <span className="font-sans">‖</span><em>f</em><span className="font-sans">‖</span><sup>2</sup> − ⟨<em>f</em>, <em>g</em>⟩<sup>2</sup> ⁄ <span className="font-sans">‖</span><em>g</em><span className="font-sans">‖</span><sup>2</sup>.</Formula>
          <p>Multiply by ‖<em>g</em>‖<sup>2</sup> and take roots.</p>
        </TheoremProof>
        <Prose>Nothing in the proof mentions an integral. It uses only that the inner product is linear in each place, symmetric, and never negative when a function meets itself. Whatever has those properties has angles.</Prose>
      </DemoSection>

      <DemoSection title="Near and Far" try="Take on the first task: make two functions that are close by one measure and far apart by another." demo={<NearAndFarDemo />} minHeight={1150}>
        <Prose>For arrows in the plane, two sensible ways of measuring distance never disagree by more than a fixed factor. For functions they can disagree completely. A tall thin spike is far from 0 if you look at its height and close to 0 if you look at its area. A tiny fast ripple is close to 0 in height and in area, and far away if you compare slopes.</Prose>
        <Prose>So a space of functions always comes with its way of measuring. Choosing the right one for a problem is half of the work, and much of functional analysis is about what each choice makes true.</Prose>
        <DeepDive title="Is a function in L² really a function?" accentColor="fuchsia">
          <p>Two functions that differ only on a set of length 0 have distance 0 by the root of the average square. To make “distance 0” mean “the same”, they are counted as one point. So a point of this space is really a whole class of functions, and its value at one single place has no meaning. That sounds like a quibble, and it comes back with force: in some spaces “what is <em>f</em>(½)?” is a proper question and in others it isn’t. <Link href="/functional-analysis/distributions" className={LINK}>Slopes for Everything</Link> shows where the line runs.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A function can be treated as one point of a space with infinitely many dimensions, with length, distance and angle given by integrals.</li>
          <li>Cauchy–Schwarz is what makes angles possible, and it holds wherever there is an inner product.</li>
          <li>Different ways of measuring disagree about what is near, without any bound on the disagreement. In infinite dimensions the choice matters.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra/beyond-arrows">Beyond Arrows</ModuleLink> for vector spaces of all kinds, <ModuleLink href="/topology/metric-spaces">Metric Spaces</ModuleLink> for distance on its own, and <ModuleLink href="/real-analysis/function-sequences">Sequences of Functions</ModuleLink> for what it means for functions to close in on one another.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
