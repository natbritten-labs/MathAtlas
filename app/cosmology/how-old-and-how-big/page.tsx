import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { MessageDemo } from '@/components/Cosmology/Horizons/MessageDemo';
import { FourDistancesDemo } from '@/components/Cosmology/Horizons/FourDistancesDemo';
import { AgeDemo } from '@/components/Cosmology/Horizons/AgeDemo';

export const metadata: Metadata = {
  title: 'How Old and How Big | Cosmology | MathAtlas',
  description:
    'Send a flash of light to a distant galaxy and see if it ever arrives, compare four kinds of cosmic distance, and check the age of the universe against its oldest stars.',
};

export default function HowOldAndHowBigPage() {
  return (
    <CosmologyPageLayout slug="how-old-and-how-big">
      <PageHeader title="How Old and How Big" theme="cyan">
        <p>The universe is 13.8 billion years old. The part of it that we can see reaches 46 billion light years in every direction. Many people think at first that one of these numbers must be wrong. Both are right, and the reason is that space has been growing under the feet of the light.</p>
      </PageHeader>

      <DemoSection title="Can You Still Get There?" try="Drag the cyan line to a galaxy and see whether your flash reaches it. Find the farthest one it can." demo={<MessageDemo />} minHeight={950}>
        <Formula>
          χ = c ∫ dt / a(t)
        </Formula>
        <Prose>
          This is how far light gets, measured in today’s distances. In each moment dt it covers c dt, and that stretch of road has since grown, or will shrink to, a share a of what it is today. Add it up from the beginning until now and you get 46 billion light years: the edge of what we can see. Add it up from now to the end of time and you get only about 17 billion. This sum is finite in our universe because the expansion is speeding up.
        </Prose>
        <Prose>
          So nearly all galaxies in our pictures are out of reach already, even for light. A little more than nine tenths of the space we can see lies beyond the pink line, and more crosses it every day. Nothing happens to a galaxy when it does. Its people notice nothing. But no news of what they do from then on will ever come to us.
        </Prose>
      </DemoSection>

      <DemoSection title="Four Distances to One Galaxy" try="Drag the redshift upwards and watch the galaxy shrink, and then grow again." demo={<FourDistancesDemo />} minHeight={1050}>
        <Prose>
          Astronomers measure distances through size or through brightness. In a space that does not grow, the two would agree. Here they do not. The apparent size tells you how far away the galaxy was when its light set out. The brightness makes it seem farther than it is, since each photon arrives stretched, with less energy, and the photons arrive less often.
        </Prose>
        <Formula>
          (distance by brightness) = (1 + z)<sup>2</sup> × (distance by size)
        </Formula>
        <Prose>
          This relation, found by I. M. H. Etherington in 1933, holds in any curved space whatever is in it, as long as no light gets lost. For the oldest light the factor is over a million.
        </Prose>
        <DeepDive title="Faster than light?" accentColor="cyan">
          <p>The distance of a galaxy more than about 14.5 billion light years away grows by more than 300,000 km every second. Nothing in relativity forbids this. The limit c holds for things passing each other at the same place. The growth of distances between far places is not motion past anything, and no message travels faster than light by means of it.</p>
          <p>It is also not true that we cannot see such galaxies. Most galaxies in the deepest pictures have always receded faster than light. Their light was at first carried away from us, although it was aimed at us. Later the expansion rate fell, and the light got into regions that recede more slowly than c. From there it could gain ground.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="No Star Is Older Than the Universe" try="Start with a universe of pure matter. Drag it until there is enough time for the oldest stars." demo={<AgeDemo />} minHeight={950}>
        <Prose>
          The age follows from the expansion rate and the contents. Run the film backwards: a universe that has always been slowing down gets to zero sooner. With pure matter the age is two thirds of 1/H<sub>0</sub>, and for the measured H<sub>0</sub> this is less than ten billion years. Stars have their own clocks, since their light depends on how much of their fuel is spent. The oldest have been burning for some 12 or 13 billion years. That contradiction was one of the reasons to take dark energy seriously even before 1998.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>We see galaxies that are now up to 46 billion light years away, by light at most 13.8 billion years old.</li>
          <li>A flash sent today will never get to galaxies that are now more than about 17 billion light years away.</li>
          <li>“Distance” has at least four meanings in cosmology, and past a redshift of 1.6 or so galaxies look larger again.</li>
          <li>The age of the universe agrees with the ages of its oldest stars.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/relativity/cosmology">The Oldest Light</ModuleLink> in Relativity for the same story as a light cone, <ModuleLink href="/black-holes">Black Holes</ModuleLink> for the other kind of horizon, and <Link href="/cosmology/the-far-future" className={LINK}>The Far Future</Link> for a sky in which almost everything has crossed the line.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
