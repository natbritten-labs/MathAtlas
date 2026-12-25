import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { TwoNumbersDemo } from '@/components/Cosmology/Changing/TwoNumbersDemo';
import { HideMistakeDemo } from '@/components/Cosmology/Changing/HideMistakeDemo';
import { FakeSkiesDemo } from '@/components/Cosmology/Changing/FakeSkiesDemo';

export const metadata: Metadata = {
  title: 'Is Dark Energy Changing? | Cosmology | MathAtlas',
  description:
    'Walk through universes whose dark energy may change, test how a small mistake with supernovae would matter, and make thousands of fake skies to see what luck can do.',
};

export default function IsDarkEnergyChangingPage() {
  return (
    <CosmologyPageLayout slug="is-dark-energy-changing">
      <PageHeader title="Is Dark Energy Changing?" theme="cyan">
        <p>In 2024 and 2025 a survey of millions of galaxies gave a hint that dark energy is not constant. If this holds, it is the largest news in cosmology in a quarter of a century. It may also go away. This page lets you look at the evidence yourself, with the real numbers, and it does not know the answer.</p>
      </PageHeader>

      <DemoSection title="Two Numbers" try="Compare the green point, a constant, with the region where the walk spends its time. Then leave out the supernovae." demo={<TwoNumbersDemo />} minHeight={1400}>
        <Prose>
          To let dark energy change, one replaces the constant w = −1 by a straight line in the size of the universe.
        </Prose>
        <Formula>
          w(a) = w<sub>0</sub> + w<sub>a</sub>(1 − a)
        </Formula>
        <Prose>
          The best fits have w above −1 today and below −1 in the past. Taken literally, dark energy grew denser for a while and is now thinning out. A single simple field cannot do that. So either the straight line is too crude a picture, or several things are going on, or something in the data is off. With a constant dark energy, the rulers, the oldest light and the supernovae ask for slightly different amounts of matter, and that small mismatch is what drives the result.
        </Prose>
        <DeepDive title="How the numbers have moved" accentColor="cyan">
          <p>In March 2025 DESI’s second release gave 3.1σ against a constant from its rulers with the microwave background. With supernovae added it was 2.8σ, 3.8σ or 4.2σ, depending on which of three collections was used.</p>
          <p>Then the supernovae were looked at again. The Dark Energy Survey recalibrated its own, and its 4.2σ became 3.2σ in November 2025. In January 2026 a revision of Union3 took 3.8σ to 3.4σ, while a correction to the third collection raised its 2.8σ to 3.2σ. In July 2026 DESI added what the light of distant quasars says about the gas between galaxies and found 2.7σ without supernovae and 3.2σ with them.</p>
          <p>So the three collections now agree better with each other, at a little over 3σ. In September 2026 two of them were joined into one, which gave 3.3σ. Some researchers prefer another way of counting, in which a theory pays for every extra number it needs. By that count the joined collection favours change only weakly, and a study from December 2026 finds no consistent preference for it. Another study of that month added the gas between galaxies as an older survey saw it, and its result agrees with a constant.</p>
          <p>As of December 2026 more data are coming. The full sample of DESI is still to be published. The Euclid satellite plans to publish its first results on cosmology in June 2027, and the Rubin Observatory began its ten-year survey in June 2026. Together they may decide it.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="How Small a Mistake?" try="Make the nearest supernovae 4% brighter and look at the evidence." demo={<HideMistakeDemo />} minHeight={1050}>
        <Prose>
          All supernova collections compare distant explosions, seen with large modern telescopes, with a few hundred nearby ones that many smaller telescopes collected over decades. If the brightness scales of the two do not match, it looks like a change in dark energy. To exclude this, teams observe the same standard stars again and again. New nearby samples from single telescopes are on their way.
        </Prose>
      </DemoSection>

      <DemoSection title="What Can Luck Do?" try="Let it run with constant dark energy and count how many skies get as far as the real one." demo={<FakeSkiesDemo />} minHeight={1150}>
        <Prose>
          Three standard errors sound safe: chances are only a few in a thousand. But physicists have seen many such effects go away. They make many measurements, so rare things will happen to some of them, and the quoted errors leave out what nobody has thought of. This is why they wait for five.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>DESI’s galaxies, the microwave background and supernovae together prefer a dark energy that changes, at a little over 3σ.</li>
          <li>This is a hint and no discovery. It has moved up and down as the supernova data were revised.</li>
          <li>An error of a few percent in the brightness of nearby supernovae would weaken it a lot, though not remove it all.</li>
          <li>If it is confirmed, dark energy is not Einstein’s constant.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/statistics">Statistics</ModuleLink> for what a standard error means, <ModuleLink href="/string-theory">String Theory</ModuleLink> for one place where changing dark energy would be welcome, and <Link href="/cosmology/a-ruler-in-the-sky" className={LINK}>A Ruler in the Sky</Link> for the ruler that started it.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
