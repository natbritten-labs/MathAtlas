import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { FlyThroughDemo } from '@/components/Relativity/Seeing/FlyThroughDemo';
import { TerrellRotationDemo } from '@/components/Relativity/Seeing/TerrellRotationDemo';
import { StarshipSkyDemo } from '@/components/Relativity/Seeing/StarshipSkyDemo';

export const metadata: Metadata = {
  title: 'Seeing at High Speed | Relativity | MathAtlas',
  description:
    'Fly down a street close to the speed of light with every effect on its own switch, photograph a passing cube that seems to turn, and watch the real stars crowd ahead of a starship.',
};

export default function SeeingAtHighSpeedPage() {
  return (
    <RelativityPageLayout slug="seeing-at-high-speed">
      <PageHeader title="Seeing at High Speed" theme="amber">
        <p>
          A moving street is short. So would it look squashed from a fast car? For half a century even physicists said yes. They had forgotten that seeing takes time: light that reaches your eye together did not set out together.
        </p>
      </PageHeader>

      <DemoSection title="A Street Near the Speed of Light" try="Drag the view to look around, and keep an eye on the striped balls. Then switch the effects off one at a time, and compare “what you would measure”." demo={<FlyThroughDemo />} minHeight={1150}>
        <Prose>
          The blue plan is where the gates are for you at this moment: straight, and squeezed along the way. The yellow plan is where you see them. Light from the far end of the street left long ago, when that end was farther away, so the street
          ahead looks long, not short. Sideways, a flat gate bulges, because its ends are farther from you than its middle.
        </Prose>
        <Formula>
          cos θ<sub>seen</sub> = (cos θ + β) / (1 + β cos θ)
        </Formula>
        <Prose>
          Contraction and travel time together make one tidy rule, <strong className="text-foreground">aberration</strong>, which moves every direction towards the front. James Bradley found it with starlight in 1728: the stars lean by up to 20
          seconds of arc as the Earth goes round the Sun. In the demo, turning off one of the two parts gives a view that nobody would ever have.
        </Prose>
        <Prose>
          The same speed changes colour. Light from ahead arrives faster in its rhythm, by γ(1 + β) straight in front, and slower from behind. Sweeping the spectrum along brings heat rays into view on one side and pushes visible light out of it on the
          other.
        </Prose>
      </DemoSection>

      <DemoSection title="The Cube That Seems to Turn" try="Raise the speed, then swap in a resting cube that has only been turned. Try the ball as well." demo={<TerrellRotationDemo />} minHeight={1050}>
        <TheoremProof
          kind="Theorem"
          name="Terrell and Penrose, 1959"
          accent="amber"
          statement={<>A small body flying past at speed βc looks, at the moment it is seen crossing the line of sight at right angles, like the same body at rest turned by the angle φ with sin φ = β.</>}
        >
          <p>
            Take a cube of side 1, far from the camera. Light from the back edge of its trailing side has 1 more unit to travel, so it must leave 1 time unit earlier, when the cube was β farther back. The trailing side therefore shows with width β.
            The near face is contracted to √(1 − β²).
          </p>
          <p>A resting cube turned by φ shows a side of width sin φ and a face of width cos φ. With sin φ = β these are the same two widths.</p>
        </TheoremProof>
        <Prose>
          James Terrell and Roger Penrose published this independently in 1959; Penrose showed that a ball always keeps a round outline. Anton Lampa had seen part of it in 1924 and was not noticed. In 2025 a group in Vienna staged it in the laboratory,
          combining pictures taken with extremely short laser pulses as if light went at less than 2 metres a second (Dominik Hornof and colleagues, Communications Physics).
        </Prose>
      </DemoSection>

      <DemoSection title="The Sky From a Starship" try="Bring up the speed and watch Orion shrink. Then look back." demo={<StarshipSkyDemo />} minHeight={950}>
        <Prose>
          These are the real stars, in their real colours. Three things happen together: directions crowd forward, colours shift, and light from ahead gets denser. A cool star such as Betelgeuse gives off most of its light as heat rays, so it gains
          more than a hot star, whose light moves out into the ultraviolet.
        </Prose>
        <DeepDive title="Why black bodies stay black bodies" accentColor="amber">
          <p>
            Count photons. The number in a small box of position and momentum is the same for every observer, because the box keeps its volume under a change of frame. For a black body that number is 1/(e<sup>hf/kT</sup> − 1), which depends only on
            f/T. A frequency shift by D is therefore the same as a temperature D times as high. The brightness of a patch of sky, summed over all colours, goes up by D<sup>4</sup>.
          </p>
          <p>
            Our own motion does this to the oldest light there is. The microwave background is 0.12% warmer in one direction and cooler in the opposite one, which tells us that the Sun travels at 370 km/s relative to it.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Measuring asks where things are at one moment. Seeing collects light that arrives at one moment.</li>
          <li>Length contraction is measured. A photograph shows the body turned, not squashed.</li>
          <li>Aberration crowds directions towards the front, and the Doppler factor D sets both colour and brightness.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/lorentz" className={LINK}>
            Lorentz Transformations
          </Link>{' '}
          for measured lengths, and <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for the ordinary Doppler effect.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
