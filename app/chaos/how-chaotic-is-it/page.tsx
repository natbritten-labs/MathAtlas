import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { BuyingTimeDemo } from '@/components/Chaos/Measure/BuyingTimeDemo';
import { StretchBallDemo } from '@/components/Chaos/Measure/StretchBallDemo';
import { WordFractalDemo } from '@/components/Chaos/Measure/WordFractalDemo';

export const metadata: Metadata = {
  title: 'How Chaotic Is It? | Chaos | MathAtlas',
  description:
    'Stretch a small disc of starts into a thread, type a word and see its fractal, and find out how much time ten times better measurements buy.',
};

export default function HowChaoticPage() {
  return (
    <ChaosPageLayout slug="how-chaotic-is-it">
      <PageHeader title="How Chaotic Is It?" theme="fuchsia">
        <p>Some chaotic systems lose track of an error in a fraction of a second, others in millions of years. One number tells them apart: the pace at which small errors grow.</p>
      </PageHeader>

      <DemoSection title="From a Disc to a Thread" try="Drag the yellow disc, then raise the number of steps. Compare the four rules." demo={<StretchBallDemo />} minHeight={1100}>
        <Prose>
          Take all the starts within a tiny distance of one another. A step of the rule turns this disc into an ellipse. Another step makes the ellipse longer and thinner, and so on. In the long run its length is multiplied by a steady average factor, which hardly depends on where you began. The natural logarithm of that factor is the <em>Lyapunov exponent</em>, after Aleksandr Lyapunov, who studied stability in his thesis of 1892.
        </Prose>
        <Formula>
          error after n steps ≈ (first error) × e<sup>λn</sup>
        </Formula>
        <Prose>
          If λ is above zero, errors grow and the motion is unpredictable. If it is below zero, they die out. A disc in the plane has two such numbers, one for its length and one for its width. When they add up to less than zero, areas shrink, and everything ends up on a thin set.
        </Prose>
        <DeepDive title="Is a positive exponent enough for chaos?" accentColor="fuchsia">
          <p>No. The rule x → 2x has the exponent ln 2, but its orbits simply run off to infinity, each keeping its order. Chaos also needs the motion to stay in a limited space, so that the stretched thread is folded back on itself. Three tests for chaos are tried out in <Link href="/chaos/exact-but-unpredictable" className={LINK}>Exact but Unpredictable</Link>.</p>
          <p>The number is also a long-run average. On the way there the pace changes: an error can sleep for a while and then grow a thousandfold in a few steps. That is why some days are easier to forecast than others.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Every Word Has a Picture" try="Type a word of your own, such as ABBA. Then move the dot to a shore between blue and purple, and zoom in." demo={<WordFractalDemo />} minHeight={1250}>
        <Prose>
          The logistic rule x → r x(1 − x) has one dial, r. Here the dial changes at every step, following your word. For the word AB it takes the value A, then B, then A again. Each point of the picture is one choice of the two values, and its colour shows the exponent.
        </Prose>
        <Prose>
          Light arms of order reach across dark seas and seem to pass over and under each other. Where they cross, two different repeating patterns are possible, and the start decides which one is reached. So the picture you see also depends on the start, here x = 0.499. It is remarkable, too, that two dials that each give chaos when held still can give order when they take turns.
        </Prose>
      </DemoSection>

      <DemoSection title="What Better Instruments Buy" try="Add correct digits one at a time and note what each one gains. Then switch on the small whirls." demo={<BuyingTimeDemo />} minHeight={1350}>
        <Prose>
          This is a small model of the weather with 40 places round a circle of latitude, which Edward Lorenz proposed in 1996. Its exponent is about 0.34 a day, so an error doubles in two days and grows tenfold in about a week. To make the forecast a week longer, you have to measure ten times better. To make it two weeks longer, a hundred times better.
        </Prose>
        <Formula>
          time of a useful forecast ≈ ln(largest error allowed ÷ first error) / λ
        </Formula>
        <Prose>
          The time 1/λ is called the <em>Lyapunov time</em>. It is a unit, not a wall. A forecast can reach ten or twenty Lyapunov times if the start is known well enough. For the planets it is about five million years, and yet eclipses can be foretold for thousands of years with great precision.
        </Prose>
        <DeepDive title="Why the real weather may have a wall" accentColor="fuchsia">
          <p>In 1969 Lorenz pointed out that the air is worse than this model. It holds whirls of every size, down to a breeze round a street corner. Small whirls overturn faster, so errors in them grow faster, and then they spread to larger ones. Knowing a system to a finer scale helps for less and less time. If you add up the times gained, 1 + 1/3 + 1/9 + …, say, the sum stays finite. Then even perfect knowledge of everything but the smallest whirls would give only a limited forecast.</p>
          <p>A study with a detailed model in 2019 put this limit at about two weeks for the weather of the middle latitudes. That is an estimate from models. Nobody has proved it from the equations of fluids.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The Lyapunov exponent is the average pace at which small errors grow, and its sign separates order from chaos.</li>
          <li>With a fixed pace, every further correct digit buys the same amount of time.</li>
          <li>The Lyapunov time is a yardstick. How far you can see also depends on how well you know the start.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/chaos/hidden-in-the-data" className={LINK}>Hidden in the Data</Link> for the exponent of a real circuit, and <ModuleLink href="/fractals/bifurcation">The Bifurcation Diagram</ModuleLink> for the logistic rule with one dial.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
