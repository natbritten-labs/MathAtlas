import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { EventsOnALine } from '@/components/MeasureTheory/Chance/EventsOnALine';
import { InfinitelyOften } from '@/components/MeasureTheory/Chance/InfinitelyOften';
import { RandomSigns } from '@/components/MeasureTheory/Chance/RandomSigns';

export default function ProbabilityAsMeasurePage() {
  return (
    <MeasureTheoryPageLayout slug="probability-as-measure">
      <PageHeader title="Probability as Measure" theme="rose">
        <p>
          Toss a coin for ever, and write 1 for heads and 0 for tails. The result is a string of binary digits, and so it is a point between 0 and 1. The chance of an event is the length of the set of points for which it happens. In 1933 Andrei Kolmogorov made this the foundation of the whole subject.
        </p>
      </PageHeader>

      <DemoSection title="Events Are Sets" try="Choose two events and compare the last two numbers. Then flip the tosses of the amber point." demo={<EventsOnALine />} minHeight={900}>
        <Theorem kind="Definition" name="Kolmogorov, 1933" accent="rose">
          A <strong>probability space</strong> is a set Ω of outcomes, a <LessonLink slug="sigma-algebras">sigma-algebra</LessonLink> of events, and a measure P on the events with P(Ω) = 1. A <strong>random variable</strong> is a <LessonLink slug="measurable-functions">measurable function</LessonLink> on Ω, and its expected value is its <LessonLink slug="lebesgue-integration">integral</LessonLink>.
        </Theorem>
        <Prose>
          One notion belongs to probability alone. Events A and B are <strong>independent</strong> when P(A and B) = P(A) P(B). In the picture, B then fills the same share of A as it does of the whole line. Length on the line makes all the digits of a point independent of one another, and that is why a point picked at random can stand for coin tosses without end.
        </Prose>
      </DemoSection>

      <DemoSection title="Will It Ever Stop Happening?" try="Move the power across 1 and run again a few times." demo={<InfinitelyOften />} minHeight={960}>
        <TheoremProof kind="Theorem" name="Borel–Cantelli" accent="rose" statement={<>If ΣP(A<sub>n</sub>) is finite, then with probability 1 only finitely many of the events A<sub>n</sub> happen. If the sum is infinite and the events are independent, then with probability 1 infinitely many of them do.</>}>
          <p>Infinitely many happen only if, for every N, some A<sub>n</sub> with n ≥ N does. That has a chance of at most the sum of P(A<sub>n</sub>) over n ≥ N, which goes to 0 as N grows. For the second part, the chance that none of A<sub>N</sub>, …, A<sub>M</sub> happens is, by independence,</p>
          <Formula>
            (1 − P(A<sub>N</sub>)) … (1 − P(A<sub>M</sub>)) ≤ e<sup>−P(A<sub>N</sub>) − … − P(A<sub>M</sub>)</sup>,
          </Formula>
          <p>and this goes to 0 as M grows. So for every N, some later event is certain to happen, up to probability 0.</p>
        </TheoremProof>
        <Prose>
          Émile Borel used the idea in 1909 to show that almost every number is <strong>normal</strong>: in every base, each digit turns up with its fair share, and so does each block of digits. All numbers but a set of length 0 have this property. It is widely believed that √2, e and π do, and it has not been proved for any of them.
        </Prose>
      </DemoSection>

      <DemoSection title="Chance Leaves No Doubt" try="Move s slowly from 1 down past 1/2, and toss again at each stop." demo={<RandomSigns />} minHeight={780}>
        <Theorem name="Kolmogorov’s zero–one law" accent="rose">
          Let X<sub>1</sub>, X<sub>2</sub>, … be independent. An event that is not affected by changing any finite number of them has probability 0 or 1.
        </Theorem>
        <Prose>
          Whether a series converges is such an event, since its first million terms do not matter. So the series ±1 ± 1/2<sup>s</sup> ± 1/3<sup>s</sup> ± … converges with probability 0 or 1, and never with probability 1/3. Which one it is depends on the squares. Hans Rademacher proved in 1922 that it converges with probability 1 when Σ 1/n<sup>2s</sup> is finite, and Aleksandr Khinchin and Kolmogorov proved in 1925 that otherwise it diverges with probability 1. The border is at s = 1/2, and at the border it diverges.
        </Prose>
        <DeepDive title="Why the answer can only be 0 or 1" accentColor="rose">
          <p>
            Let A be such an event. For every n it depends only on the variables after the nth, so it is independent of anything that is settled by the first n. But every event built from the whole sequence can be approximated as closely as you like by events that are settled by finitely many variables. A itself is one of those events. So A is independent of A, and P(A) = P(A and A) = P(A)<sup>2</sup>. The only numbers equal to their own square are 0 and 1.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Probability is a measure of total size 1. Events are sets, and random variables are functions.</li>
          <li>Independence means that measures multiply. It is what probability adds to measure theory.</li>
          <li>If the chances of a list of events have a finite sum, only finitely many of them happen.</li>
          <li>Questions about the far end of an independent sequence have the answer yes or no, with certainty.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/probability/what-probability-is-made-of">What Probability Is Made Of</ModuleLink> for the rules by themselves, <ModuleLink href="/probability/law-of-large-numbers">The Law of Large Numbers</ModuleLink>, and <LessonLink slug="mixing-and-recurrence">Mixing and Recurrence</LessonLink> for averages without independence.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
