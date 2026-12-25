import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { PriceList } from '@/components/MeasureTheory/Building/PriceList';
import { WeighIntervals } from '@/components/MeasureTheory/Building/WeighIntervals';
import { SplitTheMass } from '@/components/MeasureTheory/Building/SplitTheMass';

export default function BuildingMeasuresPage() {
  return (
    <MeasureTheoryPageLayout slug="building-measures">
      <PageHeader title="Building Measures" theme="rose">
        <p>
          Length, weight, electric charge and probability all add up over separate parts. To set up such a quantity, nobody lists the size of every set there is. You fix the sizes of a few simple sets, and the rest follows. Constantin Carathéodory found the general recipe in 1914.
        </p>
      </PageHeader>

      <DemoSection title="From Prices to a Measure" try="Drag the violet prices, and tap a set to see which other set it cuts badly." demo={<PriceList />} minHeight={860}>
        <Prose>
          The demo has three points and a price for each tile. A set costs as much as its cheapest cover by tiles. This cost, the <strong>outer measure</strong> μ*, is defined for every set, but it need not add up: with a bulk discount, two sets can cost less together than apart.
        </Prose>
        <Theorem kind="Definition" name="Carathéodory, 1914" accent="rose">
          A set E is <strong>measurable</strong> when it cuts every test set T cleanly: μ*(T) = μ*(T ∩ E) + μ*(T ∖ E).
        </Theorem>
        <Prose>
          <strong>Carathéodory’s theorem</strong> says that the measurable sets always form a <LessonLink slug="sigma-algebras">sigma-algebra</LessonLink>, and that on them the cost adds up, even over endless lists. No assumption is made about the prices. If they were badly chosen, few sets pass, and the theorem is true but says little.
        </Prose>
        <DeepDive title="Why the sets that pass form a family" accentColor="rose">
          <p>The test treats E and its complement alike, so complements pass. Suppose E and F both pass. Cut any test set T with E, then cut the part outside E with F:</p>
          <Formula>μ*(T) = μ*(T ∩ E) + μ*(T ∩ F ∖ E) + μ*(T ∖ (E ∪ F)).</Formula>
          <p>
            The first two pieces together cover T ∩ (E ∪ F), so they cost at least as much as it does. Hence μ*(T) is at least μ*(T ∩ (E ∪ F)) + μ*(T ∖ (E ∪ F)). It is never more, because two covers make a cover of the whole. So E ∪ F passes. When E and F have no point in common, testing E ∪ F with E gives μ*(E ∪ F) = μ*(E) + μ*(F). A little more care carries this to endless unions.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Weigh a Line with a Curve" try="Raise and lower the handles, then drag the two teal ones along the sand." demo={<WeighIntervals />} minHeight={960}>
        <Prose>
          Let F(x) be the amount of mass up to and including x. It can only rise, and it may jump. The mass between two points is then the difference of two heights of F.
        </Prose>
        <Theorem accent="rose">
          For every rising function F with F(x) equal to its limit from the right, there is exactly one measure on the line that gives each interval from a to b, without a but with b, the mass F(b) − F(a).
        </Theorem>
        <Prose>
          The tiles are the intervals, their prices are read off the curve, and Carathéodory’s test does the rest. The plain diagonal F(x) = x gives <LessonLink slug="lebesgue-measure">Lebesgue measure</LessonLink>. Thomas Stieltjes used such curves in 1894 to spread mass along a line, before there was a theory of measure to put them in.
        </Prose>
      </DemoSection>

      <DemoSection title="Split a Unit of Mass for Ever" try="Drag a teal handle to change how a piece divides, then change the rule for all the deeper levels." demo={<SplitTheMass />} minHeight={980}>
        <Prose>
          Put one unit of mass on the interval, share it between the two halves, share each half between its quarters, and so on. The shares may be anything, as long as nothing is lost. This always fixes a measure, and a different choice of shares gives a different one.
        </Prose>
        <TheoremProof
          kind="Claim"
          accent="rose"
          statement={<>If the first half gets the share p at every step, with p neither 0, ½ nor 1, then all the mass sits on a set of length 0.</>}
        >
          <p>
            Read a point as its list of halves: first or second at each step. If a point is picked with this mass, each step is an independent toss with chance p of “first”. By the law of large numbers, all but a set of mass 0 have “first” in a proportion p of the steps. If a point is picked by length, the tosses are fair, and all but a set of length 0 have a proportion ½.
          </p>
          <p>No list can have both proportions. So the points with proportion p carry all the mass and have length 0.</p>
        </TheoremProof>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Prices for a few simple sets give a cheapest cost for every set.</li>
          <li>The sets that cut every other set cleanly form a sigma-algebra, and on them the cost is a measure.</li>
          <li>Every rising curve weighs intervals. Its jumps are points with mass of their own.</li>
          <li>Sharing out mass by halves gives measures of all kinds, many of them with no density.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="densities-and-radon-nikodym">Densities</LessonLink> for telling the kinds of mass apart, <LessonLink slug="probability-as-measure">Probability as Measure</LessonLink> for coin tosses as halvings, and <ModuleLink href="/probability">Probability</ModuleLink> for curves F at work.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
