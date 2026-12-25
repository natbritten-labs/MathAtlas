import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { LensLabDemo } from '@/components/Relativity/Lensing/LensLabDemo';
import { EclipseDemo } from '@/components/Relativity/Lensing/EclipseDemo';
import { MicrolensingDemo } from '@/components/Relativity/Lensing/MicrolensingDemo';

export const metadata: Metadata = {
  title: 'Gravity Bends Light | Relativity | MathAtlas',
  description:
    'Drag a galaxy across the Hubble Ultra Deep Field and split a quasar into four, measure the eclipse plates of 1919 again, and find a planet from the flicker of a distant star.',
};

export default function GravityBendsLightPage() {
  return (
    <RelativityPageLayout slug="gravity-bends-light">
      <PageHeader title="Gravity Bends Light" theme="amber">
        <p>
          Light takes the straightest path through curved spacetime, so a heavy body in front of a star shifts it, splits it or stretches it into a ring. A century ago this was the test that made Einstein famous. Today it is a telescope.
        </p>
      </PageHeader>

      <DemoSection title="A Galaxy as a Lens" try="Drag the lens over the picture. How many images of the quasar can you get? Switch on the caustics to see why." demo={<LensLabDemo />} minHeight={1050}>
        <TheoremProof
          kind="Theorem"
          name="Einstein’s ring"
          accent="amber"
          statement={
            <>
              A point source exactly behind a mass M appears as a ring of angular radius θ<sub>E</sub> = √(4GM D<sub>LS</sub> / c² D<sub>L</sub> D<sub>S</sub>), where the D are the distances to the lens, to the source, and from one to the other.
            </>
          }
        >
          <p>
            Light passing at distance b is turned by 4GM/c²b. Seen at angle θ from the lens it passes at b = D<sub>L</sub>θ. Small angles add like lengths, so the source’s true angle is β = θ − (D<sub>LS</sub>/D<sub>S</sub>) · 4GM/c²D<sub>L</sub>θ = θ − θ<sub>E</sub>²/θ.
          </p>
          <p>
            For a source exactly behind, β = 0 and θ = θ<sub>E</sub>, in every direction: a ring. For any other β the equation θ² − βθ − θ<sub>E</sub>² = 0 has two solutions, one on each side, and there are two images.
          </p>
        </TheoremProof>
        <Prose>
          A lens spreads images out but does not change how bright each patch of the picture is. An image that looks bigger is therefore brighter, and distant galaxies too faint for any telescope are found behind clusters of nearer ones. The stretching also
          weighs the lens, including the part of it that does not shine. This is some of the best evidence for dark matter.
        </Prose>
      </DemoSection>

      <DemoSection title="The Eclipse of 1919, Measured Again" try="Move the slider until your arrows match the measured ones. Then leave out a star and fit again." demo={<EclipseDemo />} minHeight={950}>
        <Formula>
          bending at the edge of the Sun = 4GM / c²R = 1.75″
        </Formula>
        <Prose>
          If light were a stream of Newton’s particles it would bend too, by half as much. Johann von Soldner worked that out in 1801, and Einstein got the same half in 1911 from the equivalence principle alone. The other half is curved space, and he
          found it in November 1915. The plates had to decide between 0.87″ and 1.75″.
        </Prose>
        <Prose>
          The story is often told as a triumph, and sometimes as a fraud. The paper itself is open about everything. One telescope at Sobral lost its focus in the heat and gave 0.93″, near the half value; the authors explained why they gave it little weight. The
          other, whose plates you measured, was sharp. On Príncipe, Arthur Eddington had clouds and only a few stars. When the Sobral plates were measured again by machine at Greenwich in 1979, even the blurred set came out in favour of Einstein.
        </Prose>
        <DeepDive title="Better than an eclipse" accentColor="amber">
          <p>
            Radio waves bend as light does, and radio telescopes can watch close to the Sun on any day. Networks of them have measured the shifts of quasars all over the sky and confirmed the prediction to about 2 parts in 10,000 (Shapiro and
            colleagues, 2004). The delay of radio signals to the Cassini spacecraft, described in{' '}
            <Link href="/relativity/tests-of-relativity" className={LINK}>
              Tests of Relativity
            </Link>
            , did ten times better.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Planet in the Flicker of a Star" try="Drag the ends of the path so that the star crosses the bright outlines. Then load the planet of 2005 and look for its bump." demo={<MicrolensingDemo />} minHeight={1000}>
        <Prose>
          When one star drifts in front of another, the images are far too close together to separate, but their combined light rises and falls over some weeks. Einstein worked this out in 1936 and added that there was no great chance of observing it. He
          was thinking of one star at a time. Since the 1990s surveys have watched hundreds of millions of stars every night, and catch it happening constantly.
        </Prose>
        <Prose>
          A planet beside the lens star breaks the symmetry and creates <strong className="text-foreground">caustics</strong>, lines where the brightening would be infinite for a source of no size. You have seen such lines at the bottom of a sunlit swimming pool.
          The method finds planets far from their stars, and even planets with no star at all, which other methods miss.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Light grazing the Sun is bent by 1.75″, twice what Newton’s gravity would give.</li>
          <li>A lens can make two, four or more images of one source, and perfect alignment makes a ring.</li>
          <li>Images are created and destroyed in pairs, at caustics, where the brightness soars.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/curved-spacetime" className={LINK}>
            Curved Spacetime
          </Link>{' '}
          for why there are two halves, <ModuleLink href="/black-holes">Black Holes</ModuleLink> for light bent all the way round, and <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for ordinary lenses.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
