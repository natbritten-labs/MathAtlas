import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { SixDigitsDemo } from '@/components/Chaos/Exact/SixDigitsDemo';
import { DigitsRunOutDemo } from '@/components/Chaos/Exact/DigitsRunOutDemo';
import { WhatIsChaosDemo } from '@/components/Chaos/Exact/WhatIsChaosDemo';

export const metadata: Metadata = {
  title: 'Exact but Unpredictable | Chaos | MathAtlas',
  description:
    'Repeat Edward Lorenz’s accident of 1961, watch a computer run out of digits, and test six rules to see which of them are chaotic.',
};

export default function ExactButUnpredictablePage() {
  return (
    <ChaosPageLayout slug="exact-but-unpredictable">
      <PageHeader title="Exact but Unpredictable" theme="fuchsia">
        <p>A pendulum obeys exact laws. So does the air, as far as anyone can tell, and no dice are thrown anywhere. Then why can we give the time of an eclipse in a thousand years, but not say whether it will rain three weeks from now?</p>
      </PageHeader>

      <DemoSection title="Three Digits Instead of Six" try="Keep three digits of the printout and see how long the rerun stays with the first run. Then give it eight." demo={<SixDigitsDemo />} minHeight={1150}>
        <Prose>
          In the winter of 1961 Edward Lorenz wanted to see part of a computer run again. He had a toy atmosphere of twelve equations, programmed at MIT on a desk-sized Royal McBee LGP-30. He typed in the numbers from a printout of the middle of the run, went for coffee, and came back to a different weather. The machine had not broken down. It calculated with six digits, but to save space it printed only three. He had typed 0.506 where the computer held 0.506127.
        </Prose>
        <Prose>
          The rules were the same, and the start was the same to one part in a few thousand. That was not enough. The programs were the work of Ellen Fetter and Margaret Hamilton, and Lorenz thanked Fetter in the famous paper that followed in 1963. His smaller model with three equations, and the butterfly-shaped figure it draws, are in <ModuleLink href="/fractals/lorenz">The Lorenz Attractor</ModuleLink>.
        </Prose>
        <Formula>
          error after t days ≈ error now × 2<sup>t / T</sup>
        </Formula>
        <Prose>
          Here T is the time in which small errors double, about two days for this toy weather. Doubling explains why digits are such poor value: ten times the accuracy is only a little over three doublings.
        </Prose>
      </DemoSection>

      <DemoSection title="The Digits Run Out" try="Move the step slider to 50 and beyond, and compare the two numbers. Then try your own start." demo={<DigitsRunOutDemo />} minHeight={1000}>
        <Prose>
          The simplest chaotic rule fits on one line: double the number and drop whatever is in front of the point. In binary, doubling moves every digit one place to the left. So the first step uses the first digit of the start, the hundredth step the hundredth digit. What happens later was in the start all along, too far to the right to be noticed.
        </Prose>
        <DeepDive title="Does the computer do anything wrong?" accentColor="fuchsia">
          <p>No. Doubling is one of the few operations that a computer does without any rounding. The only error is made before the first step, when 0.1 is stored as the nearest fraction with a denominator of 2<sup>55</sup>. That fraction is not one tenth, and its own exact path really does end at 0.</p>
          <p>Most rules do round at every step, and then the digits are refilled with errors and not with zeros. The path goes on looking lively, which is more dangerous: nothing tells you that it has stopped being the path you asked for. The long demos in this module say when that happens.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="What Counts as Chaos?" try="Put each of the six suspects through the tests. Two pass." demo={<WhatIsChaosDemo />} minHeight={1050}>
        <Prose>
          Growing errors alone do not make chaos. Money at compound interest is sensitive to the first deposit, and nobody calls a savings account chaotic. The motion must also stay within bounds and keep coming back, so that errors which have grown get folded in among everything else. And it must follow a rule: chaos is what exact laws can do without any help from chance.
        </Prose>
        <DeepDive title="There is more than one definition" accentColor="fuchsia">
          <p>Robert Devaney’s, from 1986, asks for three things: some path comes arbitrarily close to every point, repeating paths lie everywhere among the others, and starts are sensitive. In 1992 John Banks and four colleagues showed that the third follows from the first two. Others ask for a positive Lyapunov exponent, which <Link href="/chaos/how-chaotic-is-it" className={LINK}>How Chaotic Is It?</Link> measures, or for positive entropy.</p>
          <p>For well-behaved examples these agree, but not always. The tests in the demo are practical versions: a rule without dice, small gaps that grow on average, and a small crowd that ends up everywhere. A computer can only try them out. It cannot prove them.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A rule can fix the future completely and still leave it unpredictable, because every small error in the start grows by the same factor again and again.</li>
          <li>Each further digit of accuracy buys a fixed extra time, not a fixed multiple of the time.</li>
          <li>Chaos needs an exact rule, growing gaps, and a bounded space in which paths keep returning. Sensitivity alone is not enough, and chance does not count.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/chaos/the-double-pendulum" className={LINK}>A Million Pendulums</Link> for a machine that behaves like this, <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for how numbers are stored, and <ModuleLink href="/fractals/lorenz">The Lorenz Attractor</ModuleLink> in Fractals.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
