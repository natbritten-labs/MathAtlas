import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { MillionPendulumsDemo } from '@/components/Chaos/Pendulum/MillionPendulumsDemo';
import { RealPendulumDemo } from '@/components/Chaos/Pendulum/RealPendulumDemo';
import { SeveralComputersDemo } from '@/components/Chaos/Pendulum/SeveralComputersDemo';

export const metadata: Metadata = {
  title: 'A Million Pendulums | Chaos | MathAtlas',
  description:
    'Let go of a million double pendulums at once, forecast a real one from its recording, and run the same swing with three, seven and sixteen digits.',
};

export default function TheDoublePendulumPage() {
  return (
    <ChaosPageLayout slug="the-double-pendulum">
      <PageHeader title="A Million Pendulums" theme="fuchsia">
        <p>Hang one pendulum from another and let go. It is about the simplest machine there is, and nobody can say what it will be doing a minute from now. One such pendulum shows you a wild dance. To see where the wildness begins and ends you need all of them.</p>
      </PageHeader>

      <DemoSection title="Let Go of All of Them" try="Watch for ten seconds. Then drag the marker from a smooth region into the dust, and zoom in on a border between the two." demo={<MillionPendulumsDemo />} minHeight={1250}>
        <Prose>
          Every point of the square is a double pendulum of its own. How far across it lies is the angle at which its upper arm was held, how far up is the angle of the lower arm. All of them are let go together. In the middle of the square both arms hung nearly straight down, and these pendulums only sway: their colours change slowly and together. Farther out the colours are wound up and ground finer and finer.
        </Prose>
        <Prose>
          Zooming into the dust does not turn it back into a smooth picture, or only for the first seconds. In the smooth regions, better aim gives a better forecast. In the dust it buys a second or two.
        </Prose>
        <DeepDive title="What the picture can and cannot show" accentColor="fuchsia">
          <p>Graphics cards keep about seven digits. For a wild swing these are used up after some fifteen to twenty seconds, and then the colour of a point in the dust is no longer the colour that the exact equations would give it. What survives is the pattern: which regions are smooth, which are dust, and how fine the threads are.</p>
          <p>Energy tells part of the story. If both arms start low enough, neither can ever turn over, since there is not enough energy to get to the top. Those starts form the calm region in the middle, and it stays calm for as long as anyone has cared to compute. The <ModuleLink href="/classical-mechanics/chaos">mechanics lesson on chaos</ModuleLink> maps when each pendulum first flips.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Real One" try="Move the moment of the forecast through the recording. Some moments are far harder to forecast from than others, and it gets easier as friction calms the swing." demo={<RealPendulumDemo />} minHeight={1100}>
        <Prose>
          Is all this only a matter of calculation? Here is a pendulum made of metal, filmed in a laboratory at the University of Washington. Its builders measured the weights and lengths and fitted the friction. Pick any moment, give the equations the state that the camera saw, and let them run on alone.
        </Prose>
        <Prose>
          They do well, and then quite suddenly they do not. The error was there from the beginning, since no camera reads an angle exactly and no list of forces is complete. It grew quietly, and for a while it was too small to see.
        </Prose>
      </DemoSection>

      <DemoSection title="Ask Several Computers" try="Let the arms go from high up and note when each calculation goes astray. Then try a gentle start." demo={<SeveralComputersDemo />} minHeight={1050}>
        <Prose>
          When a computer draws a chaotic path, can you believe it? One calculation cannot answer that. Two can: repeat the run with more digits or smaller steps, and trust the first one only for as long as the second agrees.
        </Prose>
        <Formula>
          trusted time ≈ T<sub>λ</sub> · ln(10) · (digits kept)
        </Formula>
        <Prose>
          T<sub>λ</sub> is the time in which errors grow by a factor of 2.718, a few tenths of a second to about a second here, depending on the start. After that, both paths are wrong as forecasts. They are not worthless: for many systems some true path, with a slightly different start, stays close to the computed one for a long time. <Link href="/chaos/what-stays-predictable" className={LINK}>What Stays Predictable</Link> shows such a shadow.
        </Prose>
        <DeepDive title="Why energy is no proof" accentColor="fuchsia">
          <p>Checking that energy is conserved is good practice, and a run that fails has certainly gone wrong. But a path can keep its energy to ten digits and still be the wrong path. Energy says that you are on the right surface, not that you are in the right place on it. In the demo the half-precision run loses its energy as well as its way, while the others only lose their way.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The same machine is calm for some starts and chaotic for others, and the border between them is infinitely fine.</li>
          <li>For a real double pendulum with known weights and friction, forecasts hold for between one and a few seconds while it is swinging widely.</li>
          <li>Trust a computed path only as long as a more careful calculation agrees with it. Conserved energy is not enough.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/classical-mechanics/chaos">Chaos</ModuleLink> in Classical Mechanics for the equations of motion, and <Link href="/chaos/how-chaotic-is-it" className={LINK}>How Chaotic Is It?</Link> for putting a number on it.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
