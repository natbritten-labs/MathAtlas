import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { EveryCentreDemo } from '@/components/Cosmology/Expansion/EveryCentreDemo';
import { RedshiftDemo } from '@/components/Cosmology/Expansion/RedshiftDemo';
import { HubbleLineDemo } from '@/components/Cosmology/Expansion/HubbleLineDemo';
import { BoundOrNotDemo } from '@/components/Cosmology/Expansion/BoundOrNotDemo';

export const metadata: Metadata = {
  title: 'The Expansion of Space | Cosmology | MathAtlas',
  description:
    'See why every galaxy seems to be the centre of the expansion, match the lines in a spectrum to read its redshift, fit Hubble’s own data from 1929, and find out what does not expand.',
};

export default function TheExpandingUniversePage() {
  return (
    <CosmologyPageLayout slug="the-expanding-universe">
      <PageHeader title="The Expansion of Space" theme="cyan">
        <p>Galaxies are moving apart. Not from a point, and not into anything: the distances between them are growing, everywhere at once. If you run this backwards, everything we can see was once close together and very hot. That state is what the words Big Bang stand for. It did not happen somewhere. It happened here, and everywhere else.</p>
      </PageHeader>

      <DemoSection title="Everyone Is in the Middle" try="Tap a galaxy to live in. All the others flee from it. Then tap another." demo={<EveryCentreDemo />} minHeight={850}>
        <TheoremProof kind="Theorem" accent="cyan" name="why the law must be a straight line" statement={<>If the galaxies’ velocities look the same from every galaxy, and depend smoothly on position, then in every direction they are proportional to distance: v = Hd.</>}>
          <p>Put yourself at the origin and write v(d) for the velocity of a galaxy at position d. A friend in the galaxy at position s sees the galaxy at d at a distance d − s, moving with velocity v(d) − v(s). If your friend finds the same law as you, then v(d − s) = v(d) − v(s) for all s and d.</p>
          <p>So v turns sums into sums, and smooth functions that do this are linear. If no direction is special either, a linear law can only be a stretching by one number, v = Hd. The number H may change with time. Its value today is the Hubble constant.</p>
        </TheoremProof>
        <Prose>
          People often picture an explosion, with galaxies as splinters flying out into empty space. An explosion has a centre and an edge. The expansion has neither, as far as anyone can tell. A better picture is a table of distances between towns in which all entries grow by the same factor. If that factor is steady, a town twice as far away recedes twice as fast. Sufficiently distant galaxies recede faster than light, and this breaks no law: nothing overtakes light on its own road.
        </Prose>
      </DemoSection>

      <DemoSection title="Read a Redshift" try="Choose an object and drag sideways until the dashed lines of the laboratory sit on its own lines." demo={<RedshiftDemo />} minHeight={950}>
        <Formula>
          1 + z = (wavelength received) / (wavelength sent) = (distances now) / (distances then)
        </Formula>
        <Prose>
          Atoms give out and swallow light at exact wavelengths, the same in a laboratory as in a galaxy. If all of a galaxy’s lines are shifted by one common factor, its light has been stretched. In 1912 Vesto Slipher at the Lowell Observatory measured the first such shift for a spiral nebula, Andromeda. By 1923 he had contributed 36 of the 41 that were known. Nearly all but the closest were red shifts.
        </Prose>
        <Prose>
          For a galaxy with a large redshift it is best not to think of a speed. The light is stretched little by little all the way, as the space it crosses grows. The redshift tells you, with no theory of the contents of the universe at all, how much larger distances are now than when the light left.
        </Prose>
      </DemoSection>

      <DemoSection title="Hubble’s Line" try="Drag the ring to put your own line through the 24 galaxies of 1929. Then switch to data from 2023." demo={<HubbleLineDemo />} minHeight={950}>
        <Prose>
          In 1927 Georges Lemaître, a Belgian priest and physicist, derived the expansion from Einstein’s equations, linked it with Slipher’s redshifts and worked out its rate, in a French journal that few people read. Two years later Edwin Hubble published the plot in the demo. His distances came from Henrietta Leavitt’s pulsating stars and from guesses about the brightest stars in each galaxy, and they were far too small. In 2018 the International Astronomical Union recommended the name Hubble–Lemaître law.
        </Prose>
        <Prose>
          The slope is a rate: how fast distances grow, in proportion. Its unit, km/s per megaparsec, hides this. Seventy of them mean that distances now grow by about 7% in a billion years.
        </Prose>
      </DemoSection>

      <DemoSection title="What Does Not Expand" try="Take a pair of galaxies and see whether gravity or the expansion wins. Then make the pair lighter, or move them apart." demo={<BoundOrNotDemo />} minHeight={950}>
        <Prose>
          “If the universe expands, do I?” No. The expansion is not a force that stretches things. It is the way that galaxies have been moving since the beginning. Where matter has pulled itself together, into a planet, a galaxy or a cluster of galaxies, that motion has ended.
        </Prose>
        <DeepDive title="How weak is the push on the solar system?" accentColor="cyan">
          <p>Dark energy does push everywhere, by H<sub>0</sub><sup>2</sup> Ω<sub>Λ</sub> r on something at a distance r. For the Earth and the Sun this is about 5 × 10<sup>−25</sup> m/s<sup>2</sup>. The Sun’s pull is 6 × 10<sup>−3</sup> m/s<sup>2</sup>, about 10<sup>22</sup> times stronger. The push does not make the orbit grow. It makes it larger than it would otherwise be by a fixed share, one part in 10<sup>22</sup> or so, far less than the width of an atom.</p>
          <p>The balance tips where GM/r<sup>2</sup> equals H<sub>0</sub><sup>2</sup> Ω<sub>Λ</sub> r. For the mass of the Milky Way and Andromeda together that is at about six million light years. It is the pink line of the demo.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>All distances between far galaxies grow in proportion. This looks the same from every galaxy and has no centre.</li>
          <li>A redshift says how much distances have grown while the light was under way.</li>
          <li>Lemaître found the law in 1927, Hubble in 1929, and both relied on Slipher’s spectra and Leavitt’s stars.</li>
          <li>Things held together by gravity, or by anything stronger, do not expand.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/relativity/cosmology">Relativity’s short version</ModuleLink> for how Einstein’s equations drive the expansion, <Link href="/cosmology/the-distance-ladder" className={LINK}>The Distance Ladder</Link> for how the distances are measured, and <Link href="/cosmology/the-hubble-tension" className={LINK}>The Hubble Tension</Link> for the argument about the slope.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
