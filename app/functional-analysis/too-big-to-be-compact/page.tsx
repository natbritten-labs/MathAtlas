import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { AlwaysRoomDemo } from '@/components/FunctionalAnalysis/Compact/AlwaysRoomDemo';
import { HighDimensionsDemo } from '@/components/FunctionalAnalysis/Compact/HighDimensionsDemo';
import { CatalogueDemo } from '@/components/FunctionalAnalysis/Compact/CatalogueDemo';

export const metadata: Metadata = {
  title: 'Too Big to Be Compact | Functional Analysis | MathAtlas',
  description:
    'In infinite dimensions a ball always has room for one more point far from all the others. See why, watch volume move to the skin, and tame the space again with Arzelà and Ascoli.',
};

export default function TooBigToBeCompactPage() {
  return (
    <FunctionalAnalysisPageLayout slug="too-big-to-be-compact">
      <PageHeader title="Too Big to Be Compact" theme="fuchsia">
        <p>Put pebbles in a dish so that no two are closer than an inch. Sooner or later the dish is full. Now let the dish be the ball of all functions of length at most 1. It never fills.</p>
      </PageHeader>

      <DemoSection title="Always Room for One More" try="Fill the disc with pebbles until no more will go. Then add functions to the other ball, and try to fill that." demo={<AlwaysRoomDemo />} minHeight={1150}>
        <Prose>A set is compact if every endless sequence in it has a part that closes in on a point of the set. In the plane, closed and bounded is enough for that. Nearly all proofs that something greatest or least exists lean on it. For functions it fails at the first step: axes at right angles are all √2 apart, and there is no end to them.</Prose>
        <TheoremProof name="Frigyes Riesz" accent="fuchsia" statement={<>The closed unit ball of a normed space is compact only if the space has finite dimension.</>}>
          <p>First a lemma. Let <em>M</em> be a closed subspace that isn’t the whole space. Then there is a vector <em>u</em> of length 1 at a distance of at least ½ from all of <em>M</em>. To see it, take <em>x</em> outside <em>M</em>. Its distance <em>d</em> to <em>M</em> is more than 0, because <em>M</em> is closed. Choose <em>m</em> in <em>M</em> with ‖<em>x</em> − <em>m</em>‖ ≤ 2<em>d</em>, and let <em>u</em> = (<em>x</em> − <em>m</em>) ⁄ ‖<em>x</em> − <em>m</em>‖. For any <em>y</em> in <em>M</em>,</p>
          <Formula><span className="font-sans">‖</span><em>u</em> − <em>y</em><span className="font-sans">‖</span> = <span className="font-sans">‖</span><em>x</em> − (<em>m</em> + <span className="font-sans">‖</span><em>x</em> − <em>m</em><span className="font-sans">‖</span><em>y</em>)<span className="font-sans">‖</span> ⁄ <span className="font-sans">‖</span><em>x</em> − <em>m</em><span className="font-sans">‖</span> ≥ <em>d</em> ⁄ 2<em>d</em> = ½,</Formula>
          <p>since the point in brackets belongs to <em>M</em>.</p>
          <p>Now let the dimension be infinite. Choose <em>u</em><sub>1</sub> of length 1. The multiples of <em>u</em><sub>1</sub> form a closed subspace, so there is <em>u</em><sub>2</sub> of length 1 at a distance of at least ½ from all of them. The mixes of <em>u</em><sub>1</sub> and <em>u</em><sub>2</sub> form another, and so on; spaces of finite dimension are always closed. This never stops, and gives endlessly many points of the ball at least ½ apart. No part of that sequence closes in on anything.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="The Middle Disappears" try="Go from 2 dimensions to 1,000 and watch where the points are." demo={<HighDimensionsDemo />} minHeight={950}>
        <Prose>There is no sudden break between finite and infinite. As dimensions are added, a ball loses its middle: almost all of its volume sits just under the skin. Two arrows chosen by chance stand at nearly a right angle. By the time there are thousands of dimensions, as in data about texts or pictures, distances between random points are all about the same.</Prose>
        <DeepDive title="Why there is no volume for functions" accentColor="fuchsia">
          <p>Suppose volume could be measured in an infinite-dimensional Hilbert space, the same wherever a set is moved, and suppose that every ball had a volume above 0. A ball of radius 2 contains endlessly many separate balls of radius ½, one around each axis tip, all of the same volume. So its volume would be infinite, and by scaling so would that of every ball. There is no useful volume that ignores position. Chance in such spaces, as for the paths of a jittering particle, has to be measured by other means.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Finite Catalogue" try="Draw a curve and see which entry it gets. Then ask for finer steps or allow steeper curves, and watch the size of the catalogue." demo={<CatalogueDemo />} minHeight={900}>
        <Prose>Compactness can be won back by asking for more. Take only curves between −1 and 1 whose slope is limited. However finely you want to describe them, a finite list of patterns will do. The theorem of Arzelà and Ascoli says that this is the whole secret: a closed set of continuous functions on an interval is compact exactly when it is bounded and one limit on wiggling serves all of its members.</Prose>
        <Prose>That is why bounds on slopes are so sought after. Show that all candidates for a solution are equally tame, and some sequence of them must close in on something.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>In infinite dimensions the unit ball isn’t compact: there is always a point of length 1 far from all those chosen so far.</li>
          <li>In many dimensions volume moves to the surface, and random directions are nearly at right angles.</li>
          <li>Sets of functions become compact when their wiggling is limited in common. Such bounds are how existence proofs get off the ground.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/real-analysis/compactness-on-the-line">Compactness on the Line</ModuleLink> for closed and bounded sets of numbers, <ModuleLink href="/topology/compactness">Compactness</ModuleLink> for the general idea, and <ModuleLink href="/machine-learning/nearest-neighbours-and-trees">Nearest Neighbours and Trees</ModuleLink> for what high dimensions do to data.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
