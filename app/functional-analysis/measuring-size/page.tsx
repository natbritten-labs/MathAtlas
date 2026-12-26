import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { ShapeBallDemo } from '@/components/FunctionalAnalysis/Size/ShapeBallDemo';
import { SolidBallDemo } from '@/components/FunctionalAnalysis/Size/SolidBallDemo';
import { ParallelogramDemo } from '@/components/FunctionalAnalysis/Size/ParallelogramDemo';

export const metadata: Metadata = {
  title: 'Measuring Size | Functional Analysis | MathAtlas',
  description:
    'Change what length means and watch circles, shortest ways and nearest points change with it. Shape your own unit ball in two and three dimensions.',
};

export default function MeasuringSizePage() {
  return (
    <FunctionalAnalysisPageLayout slug="measuring-size">
      <PageHeader title="Measuring Size" theme="fuchsia">
        <p>How long is an arrow that goes three blocks east and four blocks north? Five, for a bird. Seven, for a taxi. Four, for a chess king. All three are honest answers, and each comes from a shape.</p>
      </PageHeader>

      <DemoSection title="The Shape-Shifting Ball" try="Slide p from below 1 to the far end and watch the ball. Then pull its corners into a shape of your own." demo={<ShapeBallDemo />} minHeight={1250}>
        <Prose>A way of measuring length is called a norm. It has to obey three rules: only 0 has length 0; twice the vector has twice the length; and going by way of a third point is never shorter, ‖<em>x</em> + <em>y</em>‖ ≤ ‖<em>x</em>‖ + ‖<em>y</em>‖. All of this can be read off one picture, the set of vectors of length at most 1.</Prose>
        <TheoremProof name="norms are shapes" accent="fuchsia" statement={<>In the plane, or in any space of finite dimension, a set is the unit ball of a norm exactly when it is closed, bounded, convex, the same when turned through 180°, and has 0 in its inside.</>}>
          <p>The unit ball of a norm has these properties. It is convex because a mix <em>tx</em> + (1 − <em>t</em>)<em>y</em> of two vectors of length at most 1 has length at most <em>t</em> + (1 − <em>t</em>) = 1, and the others are as easy.</p>
          <p>Now let <em>B</em> be such a set. Define ‖<em>x</em>‖ as the factor by which <em>B</em> must be blown up until it just reaches <em>x</em>. Room around 0 makes the factor finite, and boundedness makes it more than 0 unless <em>x</em> = 0. Symmetry and scaling give the second rule. For the third, let <em>a</em> = ‖<em>x</em>‖ and <em>b</em> = ‖<em>y</em>‖, both more than 0. Then <em>x</em> ⁄ <em>a</em> and <em>y</em> ⁄ <em>b</em> are in <em>B</em>, and so is the mix</p>
          <Formula>(<em>a</em> ⁄ (<em>a</em> + <em>b</em>)) · <em>x</em> ⁄ <em>a</em> + (<em>b</em> ⁄ (<em>a</em> + <em>b</em>)) · <em>y</em> ⁄ <em>b</em> = (<em>x</em> + <em>y</em>) ⁄ (<em>a</em> + <em>b</em>).</Formula>
          <p>So <em>a</em> + <em>b</em> is enough to reach <em>x</em> + <em>y</em>, which is the triangle inequality.</p>
        </TheoremProof>
        <Prose>So the triangle inequality is convexity, seen from the side. For <em>p</em> below 1 the ball caves in, and the rule fails.</Prose>
      </DemoSection>

      <DemoSection title="A Solid and Its Dual" try="Pick a face of the first solid and look for its partner among the corners of the second. Then stretch the solid." demo={<SolidBallDemo />} minHeight={1050}>
        <Prose>A functional is a linear way of reading one number off a vector. Among all functionals, take those that never read more than 1 anywhere on the ball: they form a ball themselves, in the dual space. Flat faces turn into corners and corners into faces. The cube and the octahedron are such a pair, and so are the solids with twenty and with twelve faces.</Prose>
        <Prose>Take the dual twice and the first ball returns. In infinite dimensions that can fail, and the spaces where it doesn’t are called reflexive.</Prose>
        <DeepDive title="A question about volumes" accentColor="fuchsia">
          <p>Multiply the volume of a ball by the volume of its dual. Stretching leaves the product alone, so it belongs to the shape. Which shape makes it smallest? Kurt Mahler guessed in 1939 that it is the cube, in every dimension. In the plane Mahler proved it. In three dimensions Hiroshi Iriyeh and Masataka Shibata proved it in a paper published in 2020. Those two cases are refereed.</p>
          <p>For every dimension there is a Lean proof, re-checked independently and not yet refereed (status of 26 December 2026). OpenAI released it in October 2026: the product for a symmetric shape in <em>n</em> dimensions is at least 4<sup><em>n</em></sup> ⁄ <em>n</em>!, the value for the cube. The cube isn’t alone in reaching it, since the diamond and other shapes built from the two do so as well. MathVet, an independent reviewer, ran the proof again and compared its formal statement with the claim.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Does This Length Know About Angles?" try="Slide p until the two piles agree for every pair of arrows, however you drag them." demo={<ParallelogramDemo />} minHeight={850}>
        <Prose>Some lengths come from an inner product and bring angles along; most don’t. There is a test that uses lengths alone. In a parallelogram, the squares on the two diagonals add up to the squares on the four sides.</Prose>
        <Formula><span className="font-sans">‖</span><em>x</em> + <em>y</em><span className="font-sans">‖</span><sup>2</sup> + <span className="font-sans">‖</span><em>x</em> − <em>y</em><span className="font-sans">‖</span><sup>2</sup> = 2<span className="font-sans">‖</span><em>x</em><span className="font-sans">‖</span><sup>2</sup> + 2<span className="font-sans">‖</span><em>y</em><span className="font-sans">‖</span><sup>2</sup></Formula>
        <Prose>Multiply out with an inner product and the middle terms cancel, so the law holds wherever there are angles. The other way round is the surprise: a norm that passes for all pairs must come from an inner product.</Prose>
        <DeepDive title="In finite dimensions the choice hardly matters" accentColor="fuchsia">
          <p>Any two norms on a space of finite dimension differ by at most a constant factor. The sphere of the one is closed and bounded, hence compact, so the other norm has a largest and a smallest value on it, and the smallest isn’t 0. A sequence that closes in on a point under one norm does so under all.</p>
          <p>Every step rests on compactness, which is the very thing that infinite dimensions take away. There, norms can disagree about which sequences converge at all.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A norm and its unit ball are the same information. The triangle inequality says that the ball is convex.</li>
          <li>The dual ball holds the functionals that never exceed 1. Faces of one ball are corners of the other.</li>
          <li>Lengths come with angles exactly when the parallelogram law holds. In finite dimensions all norms agree up to a factor; in infinite dimensions they don’t.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/measure-theory/lp-spaces">The L<sup>p</sup> Spaces</ModuleLink> for the same family of norms on functions, <ModuleLink href="/topology/metric-spaces">Metric Spaces</ModuleLink> for distances without vectors, and <ModuleLink href="/linear-algebra/orthogonality">Orthogonality</ModuleLink> for right angles.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
