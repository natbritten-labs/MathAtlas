import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { VitaliSetDemo } from '@/components/MeasureTheory/NonMeasurable/VitaliSetDemo';
import { SlideOverItself } from '@/components/MeasureTheory/NonMeasurable/SlideOverItself';
import { ParitySwitch } from '@/components/MeasureTheory/NonMeasurable/ParitySwitch';

export default function NonMeasurableSetsPage() {
  return (
    <MeasureTheoryPageLayout slug="non-measurable-sets">
      <PageHeader title="Non-Measurable Sets" theme="rose">
        <p>
          Can every set of points on a line be given a length, if lengths are to add up and stay the same under slides? Giuseppe Vitali showed in 1905 that they cannot. Nobody can draw a set that breaks the rules. Each picture here shows a finite stand-in, and says what happens to it when “finite” is dropped.
        </p>
      </PageHeader>

      <DemoSection title="One from Every Class" try="Tap the strip to change which point stands for its class, then lay down all the copies." demo={<VitaliSetDemo />} minHeight={920}>
        <TheoremProof kind="Theorem" name="Vitali, 1905" accent="rose" statement={<>Some set of points of the circle has no length that is compatible with turning the circle and with adding up lists.</>}>
          <p>
            Call two points of a circle friends if one becomes the other by a turn through a fraction p/q of the full circle. Every point belongs to exactly one class of friends. Let V contain one point from each class. Turn V by every fraction in [0, 1). The copies are separate, since two friends are never both in V, and they cover the circle, since every point has a friend in V. There are as many copies as fractions, so they can be listed, and all must have the same length v. Then
          </p>
          <Formula>1 = v + v + v + …,</Formula>
          <p>an endless sum that is 0 if v = 0 and infinite if v &gt; 0. No v will do.</p>
        </TheoremProof>
        <Prose>
          The demo keeps to multiples of 1/N, so its chosen set has the honest length 1/N. As N grows, the set is scattered ever more finely and its length sinks, but only the endless version has no length at all.
        </Prose>
        <DeepDive title="Who does the choosing?" accentColor="rose">
          <p>
            The proof takes one point from each of endlessly many classes and gives no rule for doing so. That step is the <ModuleLink href="/set-theory/axiom-of-choice">axiom of choice</ModuleLink>. Robert Solovay showed in 1970 that it cannot be avoided. If the usual axioms together with one very large kind of infinite number, called inaccessible, are free of contradiction, then so is a theory in which every
            set of real numbers has a Lebesgue measure and choices are allowed only one after another in a list. Saharon Shelah proved in 1984 that the large number is really needed there.
          </p>
          <p>So if that theory is free of contradiction, nobody can describe a set of numbers and then prove from the usual axioms that it has no measure. A non-measurable set is something the axioms promise and nobody can point to.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Anything with Length Meets Itself" try="Slide the violet copy, change the set, and look at the graph near 0." demo={<SlideOverItself />} minHeight={920}>
        <TheoremProof kind="Theorem" name="Steinhaus, 1920" accent="rose" statement={<>If a set on the line has positive length, then for every small enough distance t it contains two points exactly t apart.</>}>
          <p>
            Somewhere the set fills more than 9/10 of a short interval of length d, by the density theorem of <LessonLink slug="lebesgue-measure">Lebesgue Measure</LessonLink>. Slide it by t, with t less than d/10. The part in the interval and its copy both lie in a stretch of length less than 11d/10, and their lengths add up to more than 18d/10. So they overlap, and a point of the overlap is a point of the set whose
            neighbour at distance t is in the set too.
          </p>
        </TheoremProof>
        <Prose>
          This gives a second view of Vitali’s set. No two of its points are a fraction of a turn apart, and there are fractions as small as you like. So no part of it can have positive length. It cannot have length 0 either, because its copies cover the circle.
        </Prose>
      </DemoSection>

      <DemoSection title="A Switch on Every Digit" try="Flip digits and watch the amber point jump in and out, then halve the window." demo={<ParitySwitch />} minHeight={860}>
        <Prose>
          Take the points whose first n binary digits contain an odd number of ones. Flip any one of those digits and you cross from inside to outside. For finite n this is a set of stripes. Now ask for a rule that reads <em>all</em> the digits, endless in number, and still changes its answer whenever a single digit is flipped. The axiom of choice provides one: sort the digit strings into classes that differ in finitely many places, choose one string from each
          class, and count the differences from it.
        </Prose>
        <Prose>
          Its set would have no length. Flipping the digit in place k carries the inside to the outside, so the set would fill exactly half of every interval, however small. But a measurable set fills nearly all or nearly none of a small enough window at almost every point.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Lengths that add up over lists and ignore slides cannot be given to every set.</li>
          <li>The proof needs the axiom of choice, and Solovay showed that something of the kind is unavoidable.</li>
          <li>A set of positive length overlaps every copy of itself that is slid a little.</li>
          <li>Finite stand-ins always have a length. It is the endless choosing that destroys it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="banach-tarski">The Banach–Tarski Paradox</LessonLink> for what goes wrong in space, and <LessonLink slug="sigma-algebras">Sigma-Algebras</LessonLink> for the families of sets that are safe to measure.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
