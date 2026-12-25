import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { WeighGalaxyDemo } from '@/components/Cosmology/DarkMatter/WeighGalaxyDemo';
import { WeighClusterDemo } from '@/components/Cosmology/DarkMatter/WeighClusterDemo';
import { CollidingClustersDemo } from '@/components/Cosmology/DarkMatter/CollidingClustersDemo';

export const metadata: Metadata = {
  title: 'Dark Matter | Cosmology | MathAtlas',
  description:
    'Weigh real galaxies from their rotation, weigh a cluster as Fritz Zwicky did in 1933, and crash two clusters together to separate dark matter from gas.',
};

export default function DarkMatterPage() {
  return (
    <CosmologyPageLayout slug="dark-matter">
      <PageHeader title="Dark Matter" theme="cyan">
        <p>You can weigh the Sun without touching it, from how fast the planets go round. The same works for galaxies and for clusters of galaxies. It has been done thousands of times, and the answer is always too big. There seems to be about five times as much matter that we cannot see as there is of the kind that makes stars, gas and people.</p>
      </PageHeader>

      <DemoSection title="Weigh a Galaxy" try="The orange curve is all that the visible matter can do. Add a halo and adjust it until the cyan curve runs through the red points." demo={<WeighGalaxyDemo />} minHeight={1250}>
        <Formula>
          v<sup>2</sup>/r = G M(r)/r<sup>2</sup> , so M(r) = v<sup>2</sup>r/G
        </Formula>
        <Prose>
          If the speed v stays the same as you go outwards, the mass M(r) inside must keep growing with r, although the light has run out. In 1970 Vera Rubin and Kent Ford measured the rotation of Andromeda with a new and very sensitive spectrograph and found no sign of a decline at the edge. By 1980, with Norbert Thonnard, they had 21 more spirals of the same type, and none of their curves fell. Radio astronomers, Albert Bosma among them, followed hydrogen gas much farther out, and there the speed stayed high as well. The curves in the demo are of this later kind.
        </Prose>
        <DeepDive title="Dark matter or different gravity?" accentColor="cyan">
          <p>Some change to the laws of motion could also do it. Milgrom’s rule of 1983 describes the rotation of very many galaxies with one constant, and better than anyone had a right to expect. This regularity is real, and the usual theory has to explain it by the way galaxies form.</p>
          <p>But the case for dark matter does not rest on galaxies alone. Clusters need extra mass even with Milgrom’s rule. The peaks in the <Link href="/cosmology/sound-waves-in-the-sky" className={LINK}>microwave background</Link> need something that has weight and does not bounce with the light. And without it the ripples in the early universe would not have had time to grow into the <Link href="/cosmology/the-cosmic-web" className={LINK}>cosmic web</Link>. All three ask for about the same amount.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Weigh a Cluster" try="Compare the mass that the speeds demand with the mass of the stars. Then take the dark matter away." demo={<WeighClusterDemo />} minHeight={1150}>
        <Prose>
          Fritz Zwicky did this in 1933 for the Coma cluster. Its galaxies move at about 1,000 km/s relative to each other. He knew how much light they gave and estimated how much mass goes with it. The speeds called for some 400 times more. His distance to the cluster was far too small, as everyone’s was then, and much of the ordinary matter is hot gas that shines only in X-rays. Put both right and a factor of about six remains.
        </Prose>
      </DemoSection>

      <DemoSection title="Pull Them Apart" try="Run the crash from the start. Then let the dark matter bump into itself and compare." demo={<CollidingClustersDemo />} minHeight={950}>
        <Prose>
          In a cluster the hot gas between the galaxies weighs several times as much as all the stars. When two clusters collide, the gas is caught in the middle. In 2006 Douglas Clowe and colleagues mapped the mass of the Bullet cluster by the way it distorts the images of galaxies behind it. Most of the mass was not where most of the ordinary matter is.
        </Prose>
        <DeepDive title="What could it be?" accentColor="cyan">
          <p>Nobody knows. It has mass, it moves slowly, it does not shine or absorb light, and it was there when the universe was seconds old. It cannot be ordinary matter in the form of dim stars or planets: the amounts of <Link href="/cosmology/the-first-three-minutes" className={LINK}>helium and deuterium</Link> do not allow for so much. The known neutrinos are too light and too fast.</p>
          <p>Candidates range over some eighty powers of ten in mass, from particles so light that their waves are as long as a small galaxy to black holes from the first second. Detectors deep underground have looked for heavy particles for decades and have found none that others could confirm. More on the particles in <ModuleLink href="/particle-physics">Particle Physics</ModuleLink>.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>In the outer parts of galaxies the speed stays high where the light has run out. Something unseen holds them.</li>
          <li>The galaxies in clusters move too fast for the visible matter, even with all the hot gas counted.</li>
          <li>In colliding clusters, gravity follows the galaxies, and not the gas.</li>
          <li>What dark matter is made of is unknown.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/relativity/gravity-bends-light">Gravity Bends Light</ModuleLink> for how lenses weigh things, <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for orbits, and <Link href="/cosmology/the-cosmic-web" className={LINK}>The Cosmic Web</Link> for what dark matter builds.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
