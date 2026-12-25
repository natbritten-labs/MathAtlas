import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { LebesgueVsRiemannDemo } from '@/components/MeasureTheory/Integral/LebesgueVsRiemannDemo';
import { GapRace } from '@/components/MeasureTheory/Integral/GapRace';
import { PourIntoOrder } from '@/components/MeasureTheory/Integral/PourIntoOrder';

export default function LebesgueIntegrationPage() {
  return (
    <MeasureTheoryPageLayout slug="lebesgue-integration">
      <PageHeader title="The Lebesgue Integral" theme="rose">
        <p>
          You have a pocketful of coins and notes and want to know what they come to. You could add them in the order in which they leave your pocket. Or you could sort them first, count each kind, and multiply. Henri Lebesgue used this picture in a letter to Paul Montel to explain his integral. Riemann adds in order. Lebesgue sorts.
        </p>
      </PageHeader>

      <DemoSection title="Strips or Layers" try="Compare the two pictures for each function, and add more strips where they do not help." demo={<LebesgueVsRiemannDemo />} minHeight={860}>
        <Prose>
          The first picture cuts the axis into strips and traps the area between the least and the greatest value on each. The second cuts the <em>height</em> into layers and asks how long the set is on which the function rises above each one. The answer is drawn as a bar pushed to one side.
        </Prose>
        <Theorem kind="Definition" accent="rose">
          For a measurable function f that is never negative, ∫ f is the least upper bound of the integrals of simple functions below f. A simple function with the heights c<sub>1</sub>, …, c<sub>k</sub> on the sets E<sub>1</sub>, …, E<sub>k</sub> has the integral c<sub>1</sub> μ(E<sub>1</sub>) + … + c<sub>k</sub> μ(E<sub>k</sub>).
        </Theorem>
        <Prose>
          A function that takes both signs is split into the part above 0 and the part below, and the two integrals are subtracted. At least one of them has to be finite. If both are, the function is called <strong>integrable</strong>.
        </Prose>
      </DemoSection>

      <DemoSection title="A Race Between Two Gaps" try="Change the function and see which line stops going down." demo={<GapRace />} minHeight={840}>
        <Prose>
          Each method has a lower and an upper sum, and the integral is known when the gap between them closes. By layers the gap is at most the height of the picture times the length of the axis, divided by the number of layers, for every bounded measurable function there is. By strips it depends on how the function behaves.
        </Prose>
        <Theorem name="Lebesgue, 1902" accent="rose">
          A bounded function on an interval has a Riemann integral exactly when the points at which it is discontinuous form a set of length 0. Then the two integrals agree.
        </Theorem>
        <Prose>
          The function that is 1/q at p/q is discontinuous only at the fractions, which have length 0, so Riemann’s method works. The function that is 1 at the fractions is discontinuous everywhere. The one that lives on a fat Cantor set is discontinuous on the whole of that set, which has positive length.
        </Prose>
        <DeepDive title="What Riemann can do and Lebesgue cannot" accentColor="rose">
          <p>
            Lebesgue’s integral asks for |f| to have a finite integral, so it leaves no room for cancelling at infinity. The function sin(x)/x on the half-line swings above and below the axis. Integrated up to N and with N going to infinity, it gives π/2. But the areas above and below are each infinite, and it is not integrable in Lebesgue’s sense. Such limits are taken one by one, as <strong>improper integrals</strong>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Pour It into Order" try="Draw a function with your finger or the mouse, then pour the columns into order of height." demo={<PourIntoOrder />} minHeight={800}>
        <TheoremProof kind="Theorem" name="the layer cake" accent="rose" statement={<>If f is never negative, its integral is the integral, over all heights t &gt; 0, of the measure of the set where f is above t.</>}>
          <p>For a function with one step, of height c on a set E, the measure is μ(E) for t below c, and 0 from c on. So the integral over t is c μ(E), as it should be. Both sides add up when steps are stacked with each new set inside the last, and every simple function is such a stack. Both sides also pass to rising limits, by the <LessonLink slug="convergence-theorems">monotone convergence theorem</LessonLink>, so</p>
          <Formula>
            ∫ f dμ = ∫<sub>0</sub><sup>∞</sup> μ(f &gt; t) dt.
          </Formula>
        </TheoremProof>
        <Prose>
          So the integral depends only on how much of the axis lies above each height. Two functions with the same answer at every height have the same integral, and so do their squares and any other power.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Riemann cuts the axis, and Lebesgue cuts the height.</li>
          <li>Layers settle the integral of every bounded measurable function on an interval.</li>
          <li>Strips work exactly when the breaks of the function have total length 0, and then both answers agree.</li>
          <li>The integral sees how much of the line lies above each height, and not where it lies.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="measurable-functions">Measurable Functions</LessonLink> for the functions that can be integrated, <LessonLink slug="cantor-set">The Cantor Set</LessonLink> for the fat dust, and <ModuleLink href="/integral-calculus">Integral Calculus</ModuleLink> for working integrals out.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
