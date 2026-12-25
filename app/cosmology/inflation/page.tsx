import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { HorizonDemo } from '@/components/Cosmology/Inflation/HorizonDemo';
import { RollDemo } from '@/components/Cosmology/Inflation/RollDemo';
import { FreezeDemo } from '@/components/Cosmology/Inflation/FreezeDemo';

export const metadata: Metadata = {
  title: 'Inflation | Cosmology | MathAtlas',
  description:
    'See why the even temperature of the sky is a puzzle, roll a field down a hill and compare it with the sky, and freeze quantum ripples into the plan of the galaxies.',
};

export default function InflationPage() {
  return (
    <CosmologyPageLayout slug="inflation">
      <PageHeader title="Inflation" theme="cyan">
        <p>Look at the microwave sky in one direction, then in the opposite one. The temperature is the same to one part in a hundred thousand. But in the plain Big Bang these two places never had time to send each other so much as a flash of light. Inflation is the most popular answer: a tiny moment in which space grew by an enormous factor. It explains a great deal and it has passed some hard tests. It has not been proved.</p>
      </PageHeader>

      <DemoSection title="How Did They Agree?" try="Start without inflation. Then press “Just enough” and watch the two pasts meet." demo={<HorizonDemo />} minHeight={1300}>
        <Prose>
          In the first picture light always moves at the same slope. The past of a place is then a cone below it. Without inflation the cones of two opposite places are tiny and far from each other, because the time between the beginning and the clearing of the fog was so short. The sky would fall apart into almost ten thousand regions, each about two degrees wide, with no reason to agree.
        </Prose>
        <Formula>
          contact so far = ∫ c dt / a(t)
        </Formula>
        <Prose>
          During inflation the size a(t) grows so fast that this integral gets a huge contribution from the first instant. The cones become long enough to meet. All that we see was once much smaller than an atom and had time to even out.
        </Prose>
        <DeepDive title="Two more puzzles it was made for" accentColor="cyan">
          <p><strong>Flatness.</strong> In ordinary expansion any curvature of space becomes more and more important. For space to be as flat as it is now, its density one second after the start must have been right to some sixteen decimal places. Inflation stretches space until it looks flat, as the Earth looks flat from the ground.</p>
          <p><strong>Missing monopoles.</strong> Many theories that unite the forces predict heavy magnetic particles in large numbers. None has been found. This was what Alan Guth was working on when he proposed inflation in 1981. A burst of growth would thin them out to one or none in the part we see. Alexei Starobinsky had found a similar solution in 1980 for other reasons, and Andrei Linde, Andreas Albrecht and Paul Steinhardt repaired a flaw in Guth’s first version.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Which Hill?" try="Try the bowl, the simplest hill of all. Then look for one that the sky allows." demo={<RollDemo />} minHeight={1450}>
        <Prose>
          What could drive this? In the simplest models it is a field that fills space, a relative of the Higgs field. While it rolls slowly down a gentle slope, its energy hardly changes, and space with constant energy grows exponentially. When it reaches the bottom, the energy turns into hot particles. That would be the start of the hot Big Bang.
        </Prose>
        <Formula>
          ε = ½ (V′/V)<sup>2</sup> , n<sub>s</sub> = 1 − 6ε + 2η , r = 16ε
        </Formula>
        <Prose>
          Every hill leaves its own marks in the sky. The tilt n<sub>s</sub> says how much weaker small ripples are than large ones. The number r says how strong the ripples of space itself are. They would twist the polarisation of the microwave background in a special way. In 2014 a team at the South Pole announced that it had seen this. It turned out to be mostly dust in our own galaxy. The limits have come down since, and the simplest hills have been ruled out one after another.
        </Prose>
      </DemoSection>

      <DemoSection title="Frozen Ripples" try="Watch one of the three waves until it stops. Then change the tilt and look at the frozen picture." demo={<FreezeDemo />} minHeight={1250}>
        <Prose>
          Fields in empty space tremble. Normally this has no lasting effect. But when space grows so fast that a ripple becomes longer than the distance over which contact is possible, its crest and trough lose touch, and it freezes. New ripples freeze on top of it, at the same height, so every size ends up nearly equally strong.
        </Prose>
        <Formula>
          height of a wave = √(1 + (k/aH)<sup>2</sup>) → 1
        </Formula>
        <Prose>
          If inflation is right, these frozen ripples are the spots in the microwave sky, and gravity has made galaxies of them. Viatcheslav Mukhanov and Gennady Chibisov worked this out in 1981. They predicted a slight tilt, and Planck found one: 0.965, with an error of 0.004. The largest structures in the universe would then be quantum noise, enlarged.
        </Prose>
        <DeepDive title="What has been tested and what has not" accentColor="cyan">
          <p><strong>Passed:</strong> space is flat to a fraction of a percent. The ripples follow a bell curve. They have nearly the same strength at every size, with a small tilt. All ingredients rise and fall together. Waves longer than any contact before the fog cleared are already there, all in step.</p>
          <p><strong>Open:</strong> nobody has seen the ripples of space, and nobody knows what the field is. Some hills would predict that inflation goes on for ever elsewhere and makes other universes, which nobody knows how to test. Critics, Steinhardt among them, say that a theory with so many hills can fit nearly anything. Others study a universe that shrank before it grew, such as <ModuleLink href="/loop-quantum-gravity/the-big-bounce">the Big Bounce</ModuleLink> of loop quantum gravity.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Without inflation, most of the sky never had contact, and yet it has one temperature.</li>
          <li>Some sixty e-folds, a growth by 10<sup>26</sup>, are enough to explain it if inflation happened at the highest energies.</li>
          <li>Inflation predicted flat space and nearly even ripples with a small tilt. All of this has been measured.</li>
          <li>Its ripples of space have not been found, and the field behind it is unknown. It is the leading idea and not an established fact.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <Link href="/cosmology/sound-waves-in-the-sky" className={LINK}>Sound Waves in the Sky</Link> for what became of the ripples, <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for why empty space trembles, and <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for waves of every size.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
