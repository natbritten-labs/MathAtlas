import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { CenturyDemo } from '@/components/Cosmology/Tension/CenturyDemo';
import { ShorterRulerDemo } from '@/components/Cosmology/Tension/ShorterRulerDemo';
import { SirensDemo } from '@/components/Cosmology/Tension/SirensDemo';

export const metadata: Metadata = {
  title: 'The Hubble Tension | Cosmology | MathAtlas',
  description:
    'Follow the Hubble constant through a century of mistakes, try to repair the young universe so that both values agree, and let colliding neutron stars decide.',
};

export default function TheHubbleTensionPage() {
  return (
    <CosmologyPageLayout slug="the-hubble-tension">
      <PageHeader title="The Hubble Tension" theme="cyan">
        <p>How fast is the universe growing? Measure it nearby, with stars and supernovae, and you get about 73 kilometres a second for every megaparsec (3.26 million light years). Work it out from the oldest light, and you get about 67. Each camp says that its error is about one percent. They cannot both be right, unless something is missing from the story in between.</p>
      </PageHeader>

      <DemoSection title="A Hundred Years of One Number" try="Go to 1931 and look at the age of the universe. Then move forward one step at a time." demo={<CenturyDemo />} minHeight={1200}>
        <Prose>
          It is called a constant because it is the same everywhere at one time. It was larger in the past.
        </Prose>
        <Formula>
          speed = H<sub>0</sub> × distance
        </Formula>
        <Prose>
          The early values were wrong because the distances were. Each repair came from somebody who found that two different things had been taken for the same: two kinds of stars, or stars and glowing clouds. That is why astronomers now check every step of the ladder with a second method. The best combined local value of 2026 rests on many overlapping methods, and no single one of them carries the result. A group in Chicago that uses other kinds of stars finds a value in between, with a larger error, so not everybody agrees that the two camps really differ.
        </Prose>
        <DeepDive title="How large is the disagreement?" accentColor="cyan">
          <p>Take 67.4 ± 0.5 from Planck and 73.5 ± 0.8 from the ladders. The difference is 6.1, and the error of a difference is √(0.5<sup>2</sup> + 0.8<sup>2</sup>) ≈ 0.95. So they are more than six standard errors apart. If the errors were bell-shaped and complete, luck would do this less than once in a hundred million tries. This leaves a hidden mistake or new physics. In the past it has nearly always been a hidden mistake.</p>
          <p>Relativity lets you put <ModuleLink href="/relativity/cosmology">two mistakes into the measurements</ModuleLink> and see which size would make them agree.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Can a Shorter Ruler Help?" try="Compare the burst of early energy with stranger dark energy. Watch what happens to the yellow points." demo={<ShorterRulerDemo />} minHeight={1550}>
        <Prose>
          The value of 67 is not read off the sky directly. What is measured is an angle: the sound ruler in the oldest light covers 0.6 degrees. To turn it into a distance, one has to know how long the ruler is, and this is calculated from the physics of the first 380,000 years.
        </Prose>
        <Formula>
          angle = r<sub>s</sub> / D , H<sub>0</sub> from D
        </Formula>
        <Prose>
          If something made the young universe grow a little faster, sound had less time to travel. The ruler would be shorter, the oldest light nearer, and today’s expansion faster. Changing only the recent universe is harder, because distances to galaxies and supernovae pin it down. That is why most attempts to solve the problem change the time before the fog cleared.
        </Prose>
        <DeepDive title="Why nobody has announced a solution" accentColor="cyan">
          <p>An early burst of about 10% extra energy, together with 8% more dark matter, was proposed in 2018 and 2019 by Vivian Poulin, Tristan Smith and colleagues. The demo gives H<sub>0</sub> = 71.5 for their numbers, close to what their full calculation finds. But the expansion is not all there is. More energy early on changes how the small spots fade, and more dark matter makes galaxies clump more. The Atacama telescope reported in 2025 that its maps show no sign of early energy or of a fourth kind of light particle. That limits the idea and does not rule it out: other analyses of the same year, with DESI’s galaxies added, still leave room for a burst of several percent. A fourth neutrino would also have made <Link href="/cosmology/the-first-three-minutes" className={LINK}>too much helium</Link>.</p>
          <p>Some proposals instead let the fog clear slightly earlier, for example with magnetic fields. The South Pole Telescope found a mild preference for such ideas in 2025, much too weak to settle anything.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Listening for the Answer" try="Let it run and see how many collisions it takes. Then make each one more precise." demo={<SirensDemo />} minHeight={1300}>
        <Prose>
          When two neutron stars collide, the ripples in space they send out carry their own distance. The theory of gravity says how strong they are at the source, so no ladder is needed. If telescopes also see the flash, they can find the galaxy and read its redshift. This was done for the first time in August 2017 and gave 70, with an error of about 10.
        </Prose>
        <Formula>
          error of the mean = error of one / √n
        </Formula>
        <Prose>
          Since then no other collision has been seen that clearly. About fifty of them would give an error of two percent, by an estimate of 2017. Another way that avoids both camps uses galaxies whose gravity shows the same distant quasar several times. In 2026 it gave 71.1, with an error of 2.4, and so it cannot decide yet either.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Local measurements give about 73 km/s per megaparsec and the young universe about 67, each with an error near one percent.</li>
          <li>The low value depends on a calculated ruler. A shorter ruler would raise it.</li>
          <li>Changing only the recent universe does not work well, because galaxies measure it too.</li>
          <li>It may still be a mistake in the measurements. Independent methods, such as colliding neutron stars, could decide.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <Link href="/cosmology/the-distance-ladder" className={LINK}>The Distance Ladder</Link> for how the high value is made, <Link href="/cosmology/a-ruler-in-the-sky" className={LINK}>A Ruler in the Sky</Link> for the other side, and <ModuleLink href="/relativity">Relativity</ModuleLink> for ripples in space.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
