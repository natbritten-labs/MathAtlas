import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { FlyOutDemo } from '@/components/Cosmology/Looking/FlyOutDemo';
import { StarlightDemo } from '@/components/Cosmology/Looking/StarlightDemo';
import { DarkNightDemo } from '@/components/Cosmology/Looking/DarkNightDemo';

export const metadata: Metadata = {
  title: 'Looking Back in Time | Cosmology | MathAtlas',
  description:
    'Fly from the Moon to the oldest light in the universe, find a star whose light left in the year you were born, and learn why the night sky is dark.',
};

export default function LookingBackPage() {
  return (
    <CosmologyPageLayout slug="looking-back-in-time">
      <PageHeader title="Looking Back in Time" theme="cyan">
        <p>
          Light takes time to arrive. So nobody has ever seen the universe as it is now. You see the Moon as it was a second ago, the stars as they were years ago, and the most distant galaxies as they were before the Earth existed. This is not a nuisance. It is how anyone can know the
          history of everything from one small planet: look farther away, and you see earlier.
        </p>
      </PageHeader>

      <DemoSection title="Fly to the Beginning" try="Press Play, or drag the slider. Watch the three numbers underneath: they start out equal, and end up very different." demo={<FlyOutDemo />} minHeight={900}>
        <Formula>
          look-back time = (distance the light covered) / c
        </Formula>
        <Prose>
          For the Moon or Andromeda, “2.5 million light years away” and “2.5 million years ago” say the same thing. For distant galaxies they do not, since space has been growing while the light was under way. There are then three honest distances: how far away the galaxy was when the light left, how
          far the light travelled, and how far away the galaxy is today.{' '}
          <Link href="/cosmology/how-old-and-how-big" className={LINK}>
            How Old and How Big
          </Link>{' '}
          takes them apart.
        </Prose>
        <Prose>
          The flight ends at a wall of light. It was sent when the universe was about 380,000 years old and its hot gas had just become transparent. It is not the edge of the universe. Someone living there now sees galaxies around them, as we do, and if they look our way they see the same glow,
          sent by the gas that we are made of. More about it in{' '}
          <Link href="/cosmology/the-afterglow" className={LINK}>
            The Afterglow
          </Link>
          .
        </Prose>
      </DemoSection>

      <DemoSection title="A Star for Every Year" try="Choose the year you were born, or any other, and find a star whose light set out then." demo={<StarlightDemo />} minHeight={950}>
        <Prose>
          The yellow ball is the part of the galaxy that light from the Earth of your year has reached. The first radio programmes, from the 1920s, have gone a little over a hundred light years by now. That sounds a lot. The Milky Way is about a thousand times wider.
        </Prose>
      </DemoSection>

      <DemoSection title="Why Is the Night Dark?" try="Make this universe older and watch the sky fill up with light." demo={<DarkNightDemo />} minHeight={900}>
        <Prose>
          If the universe were endless, unchanging and ageless, every line of sight would end on a star, and the sky would be as bright as the Sun’s surface, day and night. Johannes Kepler worried about this in 1610. It is named after Heinrich Olbers, who wrote about it in 1823. Edgar
          Allan Poe guessed the answer in 1848, in an essay called <em>Eureka</em>: the light from the farthest stars has not reached us yet. So the simplest observation in astronomy, that it gets dark at night, says something about the age of everything.
        </Prose>
        <DeepDive title="Does the expansion make the night dark?" accentColor="cyan">
          <p>
            It helps a little. The expansion stretches light and thins it out, so distant galaxies look dimmer than they would otherwise. But this changes the light of the night sky by a factor of about two only. The main reason is that stars have been shining for about 13 billion years, and in that time they
            could never have filled space with enough light. All the starlight ever made would warm empty space to no more than a degree or two above absolute zero.
          </p>
          <p>
            And in one sense the sky does glow in every direction. Every line of sight does end on a hot surface, the fog of the early universe at 3,000 degrees. The expansion has stretched its light 1,090 times, down to microwaves. If your eyes could see them, the night would be bright all over.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Farther away means longer ago. A telescope is a machine for looking into the past.</li>
          <li>Within a hundred million light years or so, distance and look-back time are the same number. Beyond, the growth of space pulls them apart.</li>
          <li>The oldest light comes from when the universe became transparent. It marks a time, and not an edge.</li>
          <li>The night is dark since the stars have not been shining for ever.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/relativity/speed-of-light">The Speed of Light</ModuleLink> for why nothing outruns it, <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for light itself, and{' '}
          <Link href="/cosmology/the-expanding-universe" className={LINK}>
            The Expansion of Space
          </Link>{' '}
          for how we know that space grows.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
