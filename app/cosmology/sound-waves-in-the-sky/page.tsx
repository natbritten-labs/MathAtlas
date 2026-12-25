import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { OneWaveDemo } from '@/components/Cosmology/Peaks/OneWaveDemo';
import { FitPeaksDemo } from '@/components/Cosmology/Peaks/FitPeaksDemo';
import { PolarisedDemo } from '@/components/Cosmology/Peaks/PolarisedDemo';

export const metadata: Metadata = {
  title: 'Sound Waves in the Sky | Cosmology | MathAtlas',
  description:
    'Follow one sound wave of the young universe to its place in the sky, fit five numbers to the Planck measurements live, and predict polarised light before looking.',
};

export default function SoundWavesInTheSkyPage() {
  return (
    <CosmologyPageLayout slug="sound-waves-in-the-sky">
      <PageHeader title="Sound Waves in the Sky" theme="cyan">
        <p>For its first 380,000 years the universe was full of sound. Nobody could have heard it. The deepest notes took hundreds of thousands of years for a single swing. But the sound was recorded, in the brightness of the oldest light, and we can still read off what instrument was playing.</p>
      </PageHeader>

      <DemoSection title="Follow One Wave" try="Compare the first peak, the first valley and the second peak. The only difference is how far each wave had got in its swing." demo={<OneWaveDemo />} minHeight={1200}>
        <Prose>
          Gravity pulled gas into places that were a little denser. As it was squeezed it got hotter, and the light in it pushed back. So it swung in and out, as a weight does on a spring. All waves of the same length swung in step, everywhere, because all of them began at the same moment, the beginning. When the electrons were caught, the light flew off and took the state of each wave with it.
        </Prose>
        <Formula>
          k r<sub>s</sub> ≈ π, 2π, 3π, … , r<sub>s</sub> = ∫ c<sub>s</sub> dt / a
        </Formula>
        <Prose>
          Short waves swing faster. The wave that had just been squeezed for the first time makes the first peak, on spots about 0.8° across. The one that had been squeezed and then had swung out again makes the second. Here r<sub>s</sub> is the distance that sound could travel, about 144 million parsecs in today’s lengths, and it is the ruler of <Link href="/cosmology/a-ruler-in-the-sky" className={LINK}>A Ruler in the Sky</Link>.
        </Prose>
        <DeepDive title="What each peak tells" accentColor="cyan">
          <p><strong>The first peak’s place</strong> is an angle: a known length, seen from a known distance. In curved space it would be somewhere else. Space turned out to be flat to within a fraction of a percent.</p>
          <p><strong>The second against the first.</strong> Ordinary matter gives weight to the gas but no push. It makes the squeezed phase stronger than the thinned one, so odd peaks grow and even ones shrink. This weighs ordinary matter.</p>
          <p><strong>The third.</strong> Where light is the heaviest thing, the hollows of gravity fade away just as the gas has fallen into them, and the swing gets a kick. Dark matter keeps the hollows deep. A high third peak beside the second cannot be had without it.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Read the Recipe" try="Improve the bad guess by hand for a while. Then press “Let the computer fit it” and watch it find our universe." demo={<FitPeaksDemo />} minHeight={1400}>
        <Prose>
          The fit uses the light alone. It knows nothing of supernovae, galaxies or old stars. It comes out with a Hubble constant of about 67, and with 5% ordinary matter, the same as <Link href="/cosmology/the-first-three-minutes" className={LINK}>deuterium</Link> says. People often call the present picture of the universe a story with too much dark stuff added to save it. This is the reason why cosmologists believe it nevertheless: a handful of numbers, and thousands of independent measurements that they get right.
        </Prose>
        <DeepDive title="How the computer does it" accentColor="cyan">
          <p>For small changes, each point of the curve moves in proportion to each number. So the computer changes the five numbers one at a time, notes how every point reacts, and solves for the combination that would bring the sum of squared misses to its lowest value. The reactions are not quite proportional, so it repeats this a few times. The method goes back to Gauss.</p>
          <p>The spread it quotes is what these points allow if everything else is known. Planck’s team also let go of the amount of rescattered light, used much smaller spots, and followed dozens of numbers that describe dust and the instruments. See <ModuleLink href="/statistics">Statistics</ModuleLink> for the idea of a fit.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Predict, Then Look" try="Find a valley in the first curve and see what the third does there. Then show the measured polarisation." demo={<PolarisedDemo />} minHeight={1100}>
        <Prose>
          Light that scatters off an electron comes away polarised if more light arrives from one side than from another. In the moving gas of the early universe this was the case by a tiny amount. Polarisation therefore shows how fast the gas was moving, while heat shows how much it was squeezed. For a swing these two are a quarter turn out of step, like the speed and the height of a pendulum.
        </Prose>
        <Prose>
          The DASI telescope at the South Pole first saw this polarisation in 2002. The prediction was much older, and it could have failed.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The spots in the oldest light are sound waves, caught at different moments of their swing.</li>
          <li>The first peak shows that space is flat or very nearly so. The heights of the others weigh ordinary and dark matter.</li>
          <li>Five or six numbers are enough to fit thousands of measurements.</li>
          <li>The polarisation came out as predicted from the temperature alone.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for splitting a pattern into waves, <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for standing waves and polarised light, and <Link href="/cosmology/inflation" className={LINK}>Inflation</Link> for what may have struck the bell.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
