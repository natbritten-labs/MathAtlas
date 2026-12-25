import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { BuildUniverseDemo } from '@/components/Cosmology/Build/BuildUniverseDemo';
import { FateMapDemo } from '@/components/Cosmology/Build/FateMapDemo';
import { WhoRulesDemo } from '@/components/Cosmology/Build/WhoRulesDemo';

export const metadata: Metadata = {
  title: 'Building a Universe | Cosmology | MathAtlas',
  description:
    'Fill a universe with matter, light and dark energy and live through its whole history: bangs, bounces, crunches, rips, and universes that nearly stand still.',
};

export default function BuildingAUniversePage() {
  return (
    <CosmologyPageLayout slug="building-a-universe">
      <PageHeader title="Building a Universe" theme="cyan">
        <p>One equation governs how a universe grows. What goes into it is a shopping list: how much matter, how much light, how much dark energy. Change the list and you change everything, from whether there was a beginning to how it all ends. It is odd that something so large can be so simple. The reason is that on the largest scales the universe looks the same everywhere.</p>
      </PageHeader>

      <DemoSection title="Choose Your Ingredients" try="Go through the presets and play each life from start to finish. Then move the sliders and look for a universe with neither a beginning nor an end." demo={<BuildUniverseDemo />} minHeight={1300}>
        <Formula>
          (ȧ/a)<sup>2</sup> = H<sub>0</sub><sup>2</sup> [ Ω<sub>r</sub>/a<sup>4</sup> + Ω<sub>m</sub>/a<sup>3</sup> + Ω<sub>k</sub>/a<sup>2</sup> + Ω<sub>Λ</sub> ]
        </Formula>
        <Prose>
          This is Alexander Friedmann’s equation of 1922. Here a is the size of the universe, meaning any large distance divided by what it is today, and ȧ is how fast it grows. The Ω are the shares of light, matter, curvature and dark energy today. The equation comes from Einstein’s theory, and <ModuleLink href="/relativity/cosmology">Relativity</ModuleLink> derives it. Read it as an account: the speed of the growth on one side, and what is there to pay for it on the other.
        </Prose>
        <Prose>
          The two circles in the second picture are horizons, and they are different things. The yellow one is about the past: it holds everything whose light has had time to arrive. The pink one is about the future: events beyond it, happening at that moment, will never be seen, because space in between grows too fast. Only universes that speed up, or that end, have the second kind.
        </Prose>
        <DeepDive title="What w means" accentColor="cyan">
          <p>Pressure gravitates. In Einstein’s theory the pull of a substance goes with its density plus three times its pressure. The number w is pressure divided by density. For slow matter it is 0, for light 1/3. A substance with w below −1/3 pushes instead of pulling.</p>
          <p>As space grows, a substance with constant w thins out as a<sup>−3(1 + w)</sup>. With w = −1 it does not thin out at all. This is the cosmological constant. With w below −1 its density rises, and if this goes on for ever it becomes infinite within a finite time, the Big Rip described by Robert Caldwell, Marc Kamionkowski and Nevin Weinberg in 2003. Many physicists doubt that such a substance can exist.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Map of All Fates" try="Drag the white ring across the map. Cross a border slowly and watch the life in the second picture change its character." demo={<FateMapDemo />} minHeight={1050}>
        <Prose>
          Each point of the map is a universe with some amount of matter and a constant dark energy. On the dashed line space is flat, so that the angles of the largest triangles add up to 180 degrees. Above it space is curved like a ball, and below like a saddle. The <ModuleLink href="/topology">Topology</ModuleLink> module has more on what shapes a space can have. Measurements put us on the dashed line, or within a few parts in a thousand of it.
        </Prose>
      </DemoSection>

      <DemoSection title="Each Has Its Turn" try="Drag through the history of the universe and see which ingredient is in charge." demo={<WhoRulesDemo />} minHeight={1000}>
        <Prose>
          Light was in charge for the first 50,000 years, then matter for ten billion, and now dark energy is. This follows from how each is diluted. Double all distances and matter is spread over eight times the volume. Light is too, and in addition each photon’s wave is stretched to double length, which halves its energy. Dark energy, if it is a constant, stays as it is.
        </Prose>
        <DeepDive title="Why now?" accentColor="cyan">
          <p>Look at the second picture. Over the whole history shown, matter thins out by 24 powers of ten, while dark energy does not change. The two lines cross once, and we happen to live close to the crossing. Nobody knows whether this is a coincidence, a hint about what dark energy is, or a condition for anyone being there to ask. In a universe with a great deal more dark energy, galaxies would never have formed. You can try this in <Link href="/cosmology/dark-energy" className={LINK}>Dark Energy</Link>.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>One equation and a list of contents give the whole history of a universe.</li>
          <li>Depending on the mixture there is a bang or a bounce, and then endless growth, a crunch or a rip.</li>
          <li>One horizon limits what can be seen so far. Another limits what can ever be seen.</li>
          <li>Light ruled first, then matter, and now dark energy.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/relativity/einstein-equations">Einstein’s Equations</ModuleLink> for where Friedmann’s equation comes from, <ModuleLink href="/loop-quantum-gravity/the-big-bounce">the Big Bounce</ModuleLink> for an idea in which quantum gravity replaces the bang, and <Link href="/cosmology/the-far-future" className={LINK}>The Far Future</Link> for what awaits our own universe.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
