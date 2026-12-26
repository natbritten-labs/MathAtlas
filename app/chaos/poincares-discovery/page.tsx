import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { SitnikovDemo } from '@/components/Chaos/Tangle/SitnikovDemo';
import { SmallMistakeDemo } from '@/components/Chaos/Tangle/SmallMistakeDemo';
import { TangleDemo } from '@/components/Chaos/Tangle/TangleDemo';

export const metadata: Metadata = {
  title: 'Poincaré’s Discovery | Chaos | MathAtlas',
  description:
    'Draw the tangle that Poincaré would not draw, measure the mistake that cost him his prize money, and type numbers for a speck of dust to act out.',
};

export default function PoincaresDiscoveryPage() {
  return (
    <ChaosPageLayout slug="poincares-discovery">
      <PageHeader title="Poincaré’s Discovery" theme="fuchsia">
        <p>In 1889 Henri Poincaré won a prize from King Oscar II of Sweden and Norway for a memoir on the motion of three bodies. It had already been printed when he found a mistake in it. In repairing the mistake, he became the first person to see chaos.</p>
      </PageHeader>

      <DemoSection title="The Tangle" try="Start from 0 kicks and add them one by one. Then kick the teal patch, and look closer near the second rest state." demo={<TangleDemo />} minHeight={1050}>
        <Prose>
          A pendulum balanced upside down can fall, swing once round and come back up to balance again. Without disturbance, the curve that leaves the balance is the same as the curve that arrives. Poincaré had assumed that this stays so for three bodies. It does not. A small disturbance splits the curve in two, and the two halves cross.
        </Prose>
        <Prose>
          Where they cross once, they must cross infinitely often, in a net without end. “One will be struck by the complexity of this figure, which I will not even attempt to draw,” he wrote some years later. A computer draws the beginning of it in a blink.
        </Prose>
        <TheoremProof
          accent="fuchsia"
          name="One crossing makes infinitely many"
          statement="If the curve out of a rest state meets the curve into it at a point other than the rest state, the two curves meet at infinitely many points."
        >
          <p>Let the point m lie on both curves. The rule carries each curve into itself. So the next position of m lies on both curves as well, and so does the one after it, and every earlier one.</p>
          <p>These positions are all different. If two were the same, m would go round a closed orbit for ever. But m lies on the curve into the rest state, so its positions close in on that state without ever leaving again. A closed orbit cannot do that.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="The Mistake" try="Speed up the shaking and follow the gap down the scale. It never reaches zero." demo={<SmallMistakeDemo />} minHeight={1000}>
        <Prose>
          Why did nobody notice? Because the gap is absurdly small. Poincaré calculated with series, as everyone did, and every term said that the curves close up. The gap is smaller than any power of the disturbance, so no term can show it.
        </Prose>
        <Formula>
          widest gap ≈ π × push / cosh(π × beat / 2)
        </Formula>
        <Prose>
          While the memoir was being prepared for print, the young editor Edvard Phragmén asked about some unclear passages. Poincaré’s answers led to the discovery of the error, and at the end of November 1889 Poincaré telegraphed to Gösta Mittag-Leffler to stop the press. Copies that had gone out were called back. Poincaré paid for the new printing: over 3,500 crowns, when the prize had been 2,500. The new version came out in December 1890.
        </Prose>
        <DeepDive title="How the formula works" accentColor="fuchsia">
          <p>The formula goes back to an idea of Poincaré’s own, and Vladimir Melnikov worked it out in general in 1963. To first order, the gap is the total push that the pendulum gets from the shaking along the whole undisturbed swing. If the shaking is fast, pushes to and fro nearly cancel. They cancel so well that what is left shrinks like e<sup>−πω/2</sup> for the beat ω. For planets, ω is large because their mutual pull is so weak compared with the Sun’s.</p>
          <p>When both the push and the slowness of the swing are tied to the same small number, the first-order rule itself has to be justified again, and that took mathematicians until the end of the twentieth century.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Any Numbers You Like" try="Type your own digits, perhaps a birthday without zeros. Then add a tiny error to the speed." demo={<SitnikovDemo />} minHeight={1250}>
        <Prose>
          Here is the simplest case of three bodies in which the tangle does something you can see. Two suns circle each other on ellipses. A speck of dust moves up and down on the line through their centre. As the suns swing apart and together, the speck gains a little speed on some passes and loses it on others, and near the speed of escape a tiny gain makes the difference between three years away and nine.
        </Prose>
        <Prose>
          Kirill Sitnikov studied it in 1960, and Vladimir Alekseev and Jürgen Moser drew the full conclusion: name any series of large enough whole numbers, and there is a start for which the speck is away for just so many years on each trip. It may even fail to come back at the end. No formula can foretell such motion in general. To know the hundredth trip, you must already know the start to hundreds of digits.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The curves into and out of an unstable rest state usually cross, and one crossing forces an endless tangle.</li>
          <li>The effect can be smaller than any term of a series, which is how it stayed hidden from careful people.</li>
          <li>Three bodies under gravity can follow any schedule you write down.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/chaos/stretch-and-fold" className={LINK}>Stretch and Fold</Link> for the horseshoe that sits in every such tangle, and <ModuleLink href="/classical-mechanics/gravity-and-orbits">Gravity and Orbits</ModuleLink> in Classical Mechanics.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
