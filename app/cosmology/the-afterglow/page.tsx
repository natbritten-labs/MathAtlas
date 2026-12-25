import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { AfterglowDemo } from '@/components/Cosmology/Afterglow/AfterglowDemo';
import { FirasDemo } from '@/components/Cosmology/Afterglow/FirasDemo';
import { FogClearsDemo } from '@/components/Cosmology/Afterglow/FogClearsDemo';

export const metadata: Metadata = {
  title: 'The Afterglow | Cosmology | MathAtlas',
  description:
    'Turn a sky of the oldest light, computed live from the recipe of the universe, fit its perfect black-body glow, and watch the early fog clear.',
};

export default function TheAfterglowPage() {
  return (
    <CosmologyPageLayout slug="the-afterglow">
      <PageHeader title="The Afterglow" theme="cyan">
        <p>Between the stars the sky is not quite dark. It glows with microwaves, the same in every direction to one part in a hundred thousand. This light has been on its way since the universe was 380,000 years old. In its faint spots it carries the pattern of everything that came later.</p>
      </PageHeader>

      <DemoSection title="The Oldest Picture There Is" try="Turn the sphere, then change what the universe is made of. The spots and the curve change together, and only one recipe meets the points." demo={<AfterglowDemo />} minHeight={1250}>
        <Prose>
          The spots are tiny differences of temperature, about a hundred millionths of a degree. No theory says where in the sky a warm one should be. What physics does predict is how strong the spots of each size are. This is the curve in the second picture.
        </Prose>
        <Formula>
          D<sub>l</sub> = l(l + 1)C<sub>l</sub>/2π , for spots about 180°/l across
        </Formula>
        <Prose>
          The bumps in it are sound. Before the light was set free, it pushed against gravity, and the hot gas rang like the air in an organ pipe. Waves that were just at their loudest or their most rarefied when the fog cleared left the strongest spots. <Link href="/cosmology/sound-waves-in-the-sky" className={LINK}>The page on sound</Link> takes the bumps apart one by one.
        </Prose>
        <DeepDive title="What is computed here, and what is not" accentColor="cyan">
          <p>The curve comes from a small version of the programs that cosmologists use. For each wavelength it follows dark matter, gas, light with its polarisation, and neutrinos under gravity, from soon after the bang until today, and adds up what a telescope would see. Light that scattered again when the first stars had made the gas glow is included.</p>
          <p>The picture is made by drawing random waves on the sphere with these strengths. Our own sky is one such draw, and nobody can repeat it. That is why the points at the largest sizes have such long error bars: there are only a few spots that large to count. Press “Another sky” to see what luck does.</p>
          <p>In the real sky our galaxy covers part of the view, and our own motion at 370 km/s makes one half warmer by 3 thousandths of a degree. Both have been taken out of the data.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Perfect Glow" try="Change the temperature until the curve meets the points. Then enlarge what is left." demo={<FirasDemo />} minHeight={1100}>
        <Prose>
          In 1964 Arno Penzias and Robert Wilson could not get rid of a hiss in a very sensitive radio antenna in New Jersey. It came from all directions, day and night. Not far away, at Princeton, Robert Dicke, James Peebles, Peter Roll and David Wilkinson were just building a receiver to look for heat left over from a hot beginning. In 1965 the two groups published side by side. Penzias and Wilson received the Nobel Prize for 1978, and Peebles his for 2019.
        </Prose>
        <Prose>
          In 1990 the COBE satellite measured the glow at many frequencies. John Mather showed the first spectrum at a meeting, and the audience stood up and applauded. He and George Smoot, whose team had found the spots in 1992, shared the prize in 2006.
        </Prose>
      </DemoSection>

      <DemoSection title="The Fog Clears" try="Follow one ray of light. At first it cannot get anywhere. Then it can." demo={<FogClearsDemo />} minHeight={1150}>
        <Prose>
          Free electrons scatter light very well, and electrons in atoms hardly at all. At 3,000 degrees the hydrogen in the universe held on to its electrons, and within some hundred thousand years the fog had turned into clear gas. We see the light from that moment as a wall in every direction. It is no wall and no edge. It is like the underside of a cloud: the place where light last scattered on its way to us. Someone who lives there today sees galaxies around them, and sees our own part of space as part of their wall.
        </Prose>
        <DeepDive title="Why not sooner?" accentColor="cyan">
          <p>The energy to free an electron from hydrogen corresponds to 158,000 degrees. Yet atoms had to wait for about 3,000, again because there are so many photons. In addition, an electron that falls right into the lowest state sends out a photon that at once frees another. Real progress goes by way of rare detours, mainly one in which two photons are sent out instead of one. James Peebles, and Yakov Zeldovich with Vladimir Kurt and Rashid Sunyaev, worked this out in 1968. The solid curve is Peebles’ calculation, and the dashed one is without the traffic jam.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The microwave background is light from the time when the universe became transparent, about 380,000 years after the bang.</li>
          <li>It has the most perfect black-body spectrum known in nature, at 2.725 degrees above absolute zero.</li>
          <li>Its spots differ by only about one part in 100,000. How strong they are at each size follows from the recipe of the universe.</li>
          <li>The surface it comes from is not an edge of the universe. It is as far as light can bring us news.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for adding up waves, <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for black bodies, and <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> for where Planck’s law came from.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
