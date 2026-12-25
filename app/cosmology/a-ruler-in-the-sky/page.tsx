import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { RippleDemo } from '@/components/Cosmology/Ruler/RippleDemo';
import { FindRulerDemo } from '@/components/Cosmology/Ruler/FindRulerDemo';
import { RulerSkyDemo } from '@/components/Cosmology/Ruler/RulerSkyDemo';

export const metadata: Metadata = {
  title: 'A Ruler in the Sky | Cosmology | MathAtlas',
  description:
    'Drop a dense spot into the young universe and watch its sound wave freeze, find the ruler it left by counting pairs of galaxies, and see it at eight distances.',
};

export default function ARulerInTheSkyPage() {
  return (
    <CosmologyPageLayout slug="a-ruler-in-the-sky">
      <PageHeader title="A Ruler in the Sky" theme="cyan">
        <p>Galaxies are scattered across the sky without any order that you could see. But if you count millions of pairs, one distance turns up a little more often than it should: about 490 million light years. This length was laid down by sound before there were any atoms. It has grown with the universe since then, and it is the best ruler we have.</p>
      </PageHeader>

      <DemoSection title="A Ripple Freezes" try="Play it from the start and watch light and gas run out together. Then the light goes on without the gas." demo={<RippleDemo />} minHeight={1200}>
        <Prose>
          Take one spot that is a little denser than the rest. There is more dark matter in it, more gas and more light. The light wants out and takes the gas along, at up to 58% of the speed of light. The dark matter stays behind. About 380,000 years later the light lets go, and the gas stops in a shell. Its radius can be calculated from the amounts of matter and light, which are well known.
        </Prose>
        <Formula>
          r<sub>d</sub> = ∫ c<sub>s</sub> dt / a ≈ 147 Mpc ≈ 480 million light years
        </Formula>
        <Prose>
          The young universe was full of such spots, of all strengths, and their shells overlap everywhere. That is why nobody sees rings in the sky.
        </Prose>
      </DemoSection>

      <DemoSection title="Count the Pairs" try="Move your circle to the bump. Then switch to the real galaxies and find it again." demo={<FindRulerDemo />} minHeight={1250}>
        <Prose>
          Two teams saw the bump for the first time in 2005: Daniel Eisenstein and colleagues with the Sloan survey, and Shaun Cole and colleagues with the 2dF survey. James Peebles and Jer Yu, and Rashid Sunyaev and Yakov Zeldovich, had worked out the physics of the waves in 1970. For galaxies one speaks of baryon acoustic oscillations.
        </Prose>
        <DeepDive title="Why does it take so many galaxies?" accentColor="cyan">
          <p>The gas in the shell is only a sixth of all matter, and it was dragged into the hollows of the dark matter. So the shell has very little more than its share of galaxies, about one pair in a hundred extra. To see this over the noise takes huge volumes: BOSS used 1.2 million galaxies over ten thousand square degrees, and DESI has measured many times more.</p>
          <p>In the 13 billion years since, galaxies have moved by some tens of millions of light years, and this blurs the bump. Since the motions can be estimated from the map itself, they can partly be undone. The real data shown here have been sharpened in this way.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="One Ruler, Eight Distances" try="Adjust the matter until the measurements lie on the line. Then see whether the oldest light agrees." demo={<RulerSkyDemo />} minHeight={1050}>
        <Prose>
          If you know how long something is, its apparent size tells you how far away it is. The ruler works across the line of sight as an angle and along it as a difference of redshifts. So each survey gives two answers: how far, and how fast space was growing then.
        </Prose>
        <DeepDive title="What the ruler can and cannot tell" accentColor="cyan">
          <p>The measurements give distances in units of the ruler. To get the Hubble constant you need the ruler’s length in light years, and that comes from the physics of the young universe. If there had been something extra then, the ruler would be shorter and the Hubble constant larger. This is one of the proposals in <Link href="/cosmology/the-hubble-tension" className={LINK}>The Hubble Tension</Link>.</p>
          <p>The shape of the curve does not depend on this. DESI’s curve together with the microwave background prefers a dark energy that changes with time, a little. <Link href="/cosmology/is-dark-energy-changing" className={LINK}>Is Dark Energy Changing?</Link> looks at how strong that evidence is.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Sound carried gas about 150 Mpc outwards, in today’s lengths, and left it there when the light was set free.</li>
          <li>Galaxies are therefore slightly more often this far apart. It takes hundreds of thousands of them to notice.</li>
          <li>The same ruler can be seen in the microwave background and in galaxies at many redshifts. Together they trace how the universe has grown.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/relativity/cosmology">The Oldest Light</ModuleLink> in Relativity, <ModuleLink href="/statistics">Statistics</ModuleLink> for telling a bump from chance, and <Link href="/cosmology/sound-waves-in-the-sky" className={LINK}>Sound Waves in the Sky</Link> for the same waves in the light.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
