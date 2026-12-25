import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { ParallaxDemo } from '@/components/Cosmology/Ladder/ParallaxDemo';
import { LeavittDemo } from '@/components/Cosmology/Ladder/LeavittDemo';
import { LadderDemo } from '@/components/Cosmology/Ladder/LadderDemo';

export const metadata: Metadata = {
  title: 'The Distance Ladder | Cosmology | MathAtlas',
  description:
    'Measure a star’s distance from the width of Earth’s orbit, use Henrietta Leavitt’s pulsating stars to reach another galaxy, and see how errors climb the distance ladder.',
};

export default function TheDistanceLadderPage() {
  return (
    <CosmologyPageLayout slug="the-distance-ladder">
      <PageHeader title="The Distance Ladder" theme="cyan">
        <p>The sky is flat to look at. A faint star may be small and near or huge and far. To find out how large the universe is, you first need a way of telling them apart, and there is no single method that works at all distances. So astronomers use several, each good over some range, and hang each one on the one before.</p>
      </PageHeader>

      <DemoSection title="Measure a Star With Your Own Orbit" try="Let the Earth go round, choose an instrument, and push the star farther away until the instrument gives up." demo={<ParallaxDemo />} minHeight={1050}>
        <Formula>
          distance in parsecs = 1 / (parallax in seconds of arc)
        </Formula>
        <Prose>
          Hold up a finger and shut one eye, then the other. The finger jumps against the background, and more so the closer it is. For stars, your two eyes are the Earth in January and in July, 300 million kilometres apart. Even so the nearest star moves by less than a second of arc to each side, the width of a hair seen from ten metres or so. The ancient Greeks knew that the stars show no such shift to the eye, and most of them took it as a reason to think that the Earth stands still. The first believable measurement came in 1838.
        </Prose>
        <Prose>
          A parsec is the distance at which the parallax would be one second of arc: 3.26 light years. Astronomers count in megaparsecs, a million of these, and this is where the odd unit of the Hubble constant comes from.
        </Prose>
      </DemoSection>

      <DemoSection title="Leavitt’s Law" try="Drag the orange stars down until they fall in line with the red ones." demo={<LeavittDemo />} minHeight={950}>
        <Prose>
          Henrietta Swan Leavitt worked at the Harvard College Observatory measuring stars on photographic plates. In 1912 she published 25 pulsating stars in the Small Magellanic Cloud, and noticed that the brighter ones pulsate more slowly, by a fixed rule. All of them are at about the same distance, so the rule must be about their true brightness. Time how long such a star takes to brighten and fade, and you know how bright it really is. Compare that with how bright it looks, and you know how far away it is.
        </Prose>
        <Formula>
          distance = 32.6 light years × 10<sup>(m − M)/5</sup>
        </Formula>
        <Prose>
          Here m is the magnitude in our sky and M is what the star would have at 32.6 light years. The rule needs a few stars whose distance is known in some other way, and this is where the parallaxes come in. In the 1920s Edwin Hubble used Leavitt’s law to show that Andromeda lies far outside the Milky Way. Stars of this kind are called Cepheids, after δ Cephei, the orange point at 5.4 days.
        </Prose>
      </DemoSection>

      <DemoSection title="Errors Climb Too" try="Improve one rung at a time and watch the width of the peak. Then add a hidden mistake." demo={<LadderDemo />} minHeight={1000}>
        <Prose>
          Cepheids can be seen in galaxies out to a hundred million light years or so, with a space telescope. The next rung is a kind of exploding star, the Type Ia supernova, which can outshine a whole galaxy. These all reach nearly the same brightness, and the slower ones to fade are a little brighter, so they can be corrected. But how bright is that? Somebody has to find some in galaxies near enough to have visible Cepheids. Those galaxies are the narrow waist of the ladder.
        </Prose>
        <DeepDive title="Ways round the ladder" accentColor="cyan">
          <p>Some methods skip rungs. A pair of eclipsing stars gives its distance from its orbit and the temperatures of the stars. The galaxy NGC 4258 has clouds of water vapour circling its black hole, whose motions give its distance directly, by geometry. When a distant quasar is lensed into several images, its flickers arrive at different times, and the delays measure lengths. And colliding neutron stars and black holes send gravitational waves that carry their own distance, a method called standard sirens.</p>
          <p>The strongest cross-check starts at the other end. The young universe left a ruler of known length in the sky, and one can work inwards from there. That this ruler and the ladder disagree by about 9% is the <Link href="/cosmology/the-hubble-tension" className={LINK}>Hubble tension</Link>.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Parallax needs only geometry, and all other distances of stars rest on it.</li>
          <li>Leavitt’s law turns a rhythm into a brightness, and a brightness into a distance.</li>
          <li>Random errors shrink with more data. A mistake shared by all the data stays.</li>
          <li>The ladder’s weakest place is the small number of supernovae near enough to be calibrated.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/relativity/gravitational-waves">Gravitational Waves</ModuleLink> for the signals that carry their own distance, <ModuleLink href="/statistics">Statistics</ModuleLink> for how errors add up, and <Link href="/cosmology/the-expanding-universe" className={LINK}>The Expansion of Space</Link> for what the ladder was built to find.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
