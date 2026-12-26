import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { ShadowDemo } from '@/components/FunctionalAnalysis/Shadows/ShadowDemo';
import { ConvexSetsDemo } from '@/components/FunctionalAnalysis/Shadows/ConvexSetsDemo';
import { RopeDemo } from '@/components/FunctionalAnalysis/Shadows/RopeDemo';

export const metadata: Metadata = {
  title: 'Casting Shadows | Functional Analysis | MathAtlas',
  description:
    'Best approximation as a right angle. Project a drawn function onto polynomials, waves or your own shapes, and onto any closed convex set.',
};

export default function CastingShadowsPage() {
  return (
    <FunctionalAnalysisPageLayout slug="casting-shadows">
      <PageHeader title="Casting Shadows" theme="fuchsia">
        <p>Stand a stick over the floor and the nearest point of the floor is straight below it, at a right angle. The same is true when the stick is a function and the floor is a space of functions. That one picture runs curve fitting, signal compression and much of statistics.</p>
      </PageHeader>

      <DemoSection title="The Shadow of a Function" try="Draw a function and pick building blocks. Add blocks one by one and watch what is left over." demo={<ShadowDemo />} minHeight={1250}>
        <Prose>Choose some building blocks: powers of <em>x</em>, waves, steps, or shapes you draw. All their mixes form a flat space. Which mix comes nearest to your function? The one whose error is at a right angle to every block. If the error still leaned a little towards one of the blocks, more or less of that block would shorten it.</Prose>
        <Formula>shadow of <em>f</em> = ⟨<em>f</em>, <em>e</em><sub>1</sub>⟩<em>e</em><sub>1</sub> + ⟨<em>f</em>, <em>e</em><sub>2</sub>⟩<em>e</em><sub>2</sub> + … + ⟨<em>f</em>, <em>e</em><sub><em>n</em></sub>⟩<em>e</em><sub><em>n</em></sub></Formula>
        <Prose>The formula needs blocks <em>e</em><sub><em>k</em></sub> of length 1 that stand at right angles to one another. The process of Gram and Schmidt makes them out of any blocks: take away from each new block its shadow on the earlier ones, and scale what is left.</Prose>
      </DemoSection>

      <DemoSection title="The Nearest One That Obeys" try="Draw something wild and choose a rule. Then choose two rules and go back and forth between them." demo={<ConvexSetsDemo />} minHeight={1050}>
        <Prose>The floor needn’t be flat. It is enough that it is closed and convex, which means that with any two members it contains everything on the line between them.</Prose>
        <TheoremProof name="the nearest point" accent="fuchsia" statement={<>Let <em>C</em> be a closed convex set, not empty, in a Hilbert space, and <em>f</em> any point. Then exactly one point of <em>C</em> is nearest to <em>f</em>.</>}>
          <p>Let <em>d</em> be the greatest lower bound of the distances from <em>f</em> to <em>C</em>, and take <em>c</em><sub>1</sub>, <em>c</em><sub>2</sub>, … in <em>C</em> whose distances go down to <em>d</em>. The parallelogram law for <em>f</em> − <em>c</em><sub><em>m</em></sub> and <em>f</em> − <em>c</em><sub><em>n</em></sub> says</p>
          <Formula><span className="font-sans">‖</span><em>c</em><sub><em>m</em></sub> − <em>c</em><sub><em>n</em></sub><span className="font-sans">‖</span><sup>2</sup> = 2<span className="font-sans">‖</span><em>f</em> − <em>c</em><sub><em>m</em></sub><span className="font-sans">‖</span><sup>2</sup> + 2<span className="font-sans">‖</span><em>f</em> − <em>c</em><sub><em>n</em></sub><span className="font-sans">‖</span><sup>2</sup> − 4<span className="font-sans">‖</span><em>f</em> − ½(<em>c</em><sub><em>m</em></sub> + <em>c</em><sub><em>n</em></sub>)<span className="font-sans">‖</span><sup>2</sup>.</Formula>
          <p>The midpoint lies in <em>C</em>, so the last term is at least 4<em>d</em><sup>2</sup>, and the right-hand side shrinks to 2<em>d</em><sup>2</sup> + 2<em>d</em><sup>2</sup> − 4<em>d</em><sup>2</sup> = 0. The points crowd together. The space is complete, so they have a limit; <em>C</em> is closed, so the limit is in <em>C</em>; and its distance is <em>d</em>.</p>
          <p>If two points were both at distance <em>d</em>, the same formula with those two in place of <em>c</em><sub><em>m</em></sub> and <em>c</em><sub><em>n</em></sub> would put them at distance 0 from each other.</p>
        </TheoremProof>
        <Prose>All the ingredients are used: convexity for the midpoint, completeness for the limit, and the parallelogram law, which is where angles come in. In a general Banach space there may be many nearest points, or none.</Prose>
      </DemoSection>

      <DemoSection title="A Rope Over Hills" try="Pull the ends, raise the ground, and give the rope some weight." demo={<RopeDemo />} minHeight={950}>
        <Prose>Among all curves that stay above the ground, a rope takes the one with least energy. Those curves form a closed convex set. Measured by slopes, the rope is the nearest point of that set. So the theorem says at once that a solution exists and that there is only one, before anyone has worked out where the rope touches.</Prose>
        <Prose>Problems of this kind are everywhere: a membrane on an obstacle, water soaking through a dam, the best moment to sell an option. The unknown is not only the curve but also the places where it is held.</Prose>
        <DeepDive title="What nearest means at a right angle" accentColor="fuchsia">
          <p>For a flat space the error stands at a right angle to everything. For a convex set the right rule is a little weaker: <em>p</em> is the nearest point to <em>f</em> exactly when ⟨<em>f</em> − <em>p</em>, <em>c</em> − <em>p</em>⟩ ≤ 0 for every <em>c</em> in the set. If the rule holds, then ‖<em>f</em> − <em>c</em>‖<sup>2</sup> = ‖<em>f</em> − <em>p</em>‖<sup>2</sup> − 2⟨<em>f</em> − <em>p</em>, <em>c</em> − <em>p</em>⟩ + ‖<em>c</em> − <em>p</em>‖<sup>2</sup> is at least ‖<em>f</em> − <em>p</em>‖<sup>2</sup>. If it fails for some <em>c</em>, a small step from <em>p</em> towards that <em>c</em> comes nearer to <em>f</em>. Seen from <em>p</em>, the point <em>f</em> and any member of the set are at least 90° apart.</p>
          <p>Move from <em>p</em> a small way <em>t</em> towards <em>c</em>. The squared distance to <em>f</em> changes by −2<em>t</em>⟨<em>f</em> − <em>p</em>, <em>c</em> − <em>p</em>⟩ + <em>t</em><sup>2</sup>‖<em>c</em> − <em>p</em>‖<sup>2</sup>. If the inner product were positive, a small enough <em>t</em> would bring us nearer.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The best approximation from a space of building blocks is a shadow: the error is at a right angle to every block.</li>
          <li>In a Hilbert space every closed convex set has exactly one nearest point. The proof uses completeness and the parallelogram law.</li>
          <li>Many problems of least energy are nearest-point problems, and so have exactly one solution.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra/least-squares">Least Squares</ModuleLink> for shadows in finite dimensions, <ModuleLink href="/fourier/fourier-series">Fourier Series</ModuleLink> for building with waves, <ModuleLink href="/real-analysis/approximating-functions">Approximating Functions</ModuleLink> for polynomials that come near everywhere, and <ModuleLink href="/statistics/regression">Regression</ModuleLink> for the use of shadows on data.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
