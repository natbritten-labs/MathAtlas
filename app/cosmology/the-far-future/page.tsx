import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { LonelySkyDemo } from '@/components/Cosmology/Future/LonelySkyDemo';
import { EndingsDemo } from '@/components/Cosmology/Future/EndingsDemo';
import { LastLightDemo } from '@/components/Cosmology/Future/LastLightDemo';

export const metadata: Metadata = {
  title: 'The Far Future | Cosmology | MathAtlas',
  description:
    'Watch other galaxies slip over the horizon, compare a rip, a crunch and an endless night, and follow one galaxy until its last black hole is gone.',
};

export default function TheFarFuturePage() {
  return (
    <CosmologyPageLayout slug="the-far-future">
      <PageHeader title="The Far Future" theme="cyan">
        <p>The past of the universe can be checked, because its light still reaches us. The future cannot. But if dark energy stays as it is, we can work out what comes, and it is a strange story. The sky gets emptier. The stars go out. What is left after that lasts so much longer than the time of the stars that all of history so far is over in a blink.</p>
      </PageHeader>

      <DemoSection title="An Emptier Sky" try="Let it play to the end. Then go back to 100 billion years and build better telescopes." demo={<LonelySkyDemo />} minHeight={1250}>
        <Prose>
          Dark energy makes distances double again and again, at an even pace. Every galaxy that is not bound to ours is carried over a horizon, about 17 billion light years away, beyond which no message can reach it. We never see it cross. Its light arrives more and more stretched and thinned out, like the last light from something falling into a <ModuleLink href="/black-holes">black hole</ModuleLink>.
        </Prose>
        <Formula>
          horizon → c / (H<sub>0</sub> √Ω<sub>Λ</sub>) ≈ 17.5 billion light years
        </Formula>
        <Prose>
          Our own neighbourhood is held together by gravity and stays. Whether the Milky Way and the Andromeda galaxy will merge is less certain than it seemed: a study published in 2025 gives it even odds within the next ten billion years. Either way, one island of stars remains.
        </Prose>
        <DeepDive title="The end of cosmology" accentColor="cyan">
          <p>Lawrence Krauss and Robert Scherrer pointed out in 2007 what this means for astronomers of the distant future. They would see no other galaxies, so there would be no redshifts to measure. The microwave background would be stretched until its waves are longer than the clouds of gas in their galaxy let through. Even the helium of the first minutes would be hidden under that made by stars. They could do everything right and would conclude that the universe is one galaxy in an empty space that never changes.</p>
          <p>It makes one wonder whether something is already out of sight for us.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Rip, Crunch or Endless Night" try="Move w closer to −1 and see how much time there is left. Then let dark energy run down." demo={<EndingsDemo />} minHeight={1250}>
        <Prose>
          All of this rests on a guess: that dark energy stays the same. If it grows, it ends up stronger than any force that holds things together. If it runs down and becomes negative, it pulls, and everything falls back.
        </Prose>
        <Formula>
          t<sub>rip</sub> − t<sub>now</sub> ≈ 2 / (3 |1 + w| H<sub>0</sub> √(1 − Ω<sub>m</sub>))
        </Formula>
        <Prose>
          Measurements say that the end is not near. A rip in less than some hundred billion years, or a crunch in less than some tens of billions, would need a dark energy that we would have noticed by now, at least in simple models. The hints that <Link href="/cosmology/is-dark-energy-changing" className={LINK}>dark energy may be changing</Link> do not settle which way it will go, since they are about its past.
        </Prose>
      </DemoSection>

      <DemoSection title="The Last Light" try="Play it through once. Then choose protons that last for ever and compare the end." demo={<LastLightDemo />} minHeight={1250}>
        <Prose>
          Stars like the Sun shine for some ten billion years. The smallest are so thrifty that they last a thousand times as long, and the time of the stars ends only when the last of them fades, after some ten trillion years. Then only chance and quantum physics are left to change anything.
        </Prose>
        <Formula>
          life of a star ∝ mass<sup>−2.5</sup> , life of a black hole ∝ mass<sup>3</sup>
        </Formula>
        <Prose>
          A black hole gives off a faint glow, and it can only shrink once the sky around it is colder than itself. For one with the mass of the Sun this will take another 300 billion years. After that it evaporates, for 10<sup>67</sup> years. The giants in the middle of galaxies need up to 10<sup>100</sup>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>If dark energy is constant, all galaxies but our own neighbours will fade from view within some hundred billion years.</li>
          <li>We would see no crossing of the horizon, only light that gets redder and fainter.</li>
          <li>If dark energy grows, the universe is torn apart. If it runs down, it may fall back. Neither can happen soon.</li>
          <li>The last stars go out after some ten trillion years, and the last black holes after about 10<sup>100</sup>. The latest steps rest on physics that nobody has tested.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <Link href="/cosmology/how-old-and-how-big" className={LINK}>How Old and How Big</Link> for horizons, <ModuleLink href="/black-holes">Black Holes</ModuleLink> for how they evaporate, and <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for why everything tends to even out.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
