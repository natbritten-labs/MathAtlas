import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { FirstMinutesDemo } from '@/components/Cosmology/Nuclei/FirstMinutesDemo';
import { FreezeOutDemo } from '@/components/Cosmology/Nuclei/FreezeOutDemo';
import { ReadOffDemo } from '@/components/Cosmology/Nuclei/ReadOffDemo';

export const metadata: Metadata = {
  title: 'The First Three Minutes | Cosmology | MathAtlas',
  description:
    'Run the nuclear furnace of the first minutes, see why a quarter of the universe is helium, and weigh all ordinary matter with a trace of deuterium.',
};

export default function TheFirstThreeMinutesPage() {
  return (
    <CosmologyPageLayout slug="the-first-three-minutes">
      <PageHeader title="The First Three Minutes" theme="cyan">
        <p>For a few minutes the whole universe was as hot as the inside of a star. It cooked the hydrogen it had into helium, and it stopped before it was done. What was left over is still around us, and it tells us what happened in the first second. No other evidence that we can touch goes back so far.</p>
      </PageHeader>

      <DemoSection title="The Furnace" try="Press “From the first tenth of a second” and watch neutrons and protons pair up. Nothing much happens for minutes, and then everything does." demo={<FirstMinutesDemo />} minHeight={1300}>
        <Prose>
          Deuterium is the bottleneck. A proton and a neutron stick together with an energy of 2.2 million electron volts, and there are more than a billion photons for each of them. Even when the average photon is far too weak to break the pair, the few strongest are enough. So everything waits until the temperature has fallen below a billion degrees. Then almost all neutrons end up in helium-4 within minutes.
        </Prose>
        <Formula>
          helium by mass ≈ 2n/(n + p) , with n/p ≈ 1/7: 2/8 = 25%
        </Formula>
        <Prose>
          It stops there. No nucleus with five or eight particles holds together, so helium cannot grow by adding one proton or by joining another helium. Stars get past this gap by squeezing three helium nuclei together. The young universe was too thin for that. All the carbon and oxygen in you was made in stars.
        </Prose>
        <DeepDive title="Who worked it out" accentColor="cyan">
          <p>In 1948 Ralph Alpher, in a thesis supervised by George Gamow, proposed that the elements were built up in a hot, dense beginning. In the same year Alpher and Robert Herman saw that a cool remnant of the heat should be left, at about 5 degrees above absolute zero. Few took notice.</p>
          <p>In 1950 Chushiro Hayashi showed that neutrons and protons must first have been in balance, so that their ratio follows from physics and need not be assumed. Fred Hoyle and Roger Tayler in 1964, James Peebles in 1966, and Robert Wagoner, William Fowler and Hoyle in 1967 worked out the amounts that the demo computes.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Why a Quarter" try="Make the weak force weaker and see how much helium you get." demo={<FreezeOutDemo />} minHeight={1100}>
        <Prose>
          A neutron weighs 0.14% more than a proton. While the weak force can turn one into the other, the heavier kind becomes rarer as it gets colder.
        </Prose>
        <Formula>
          n/p = e<sup>−Q/kT</sup> , Q = 1.293 MeV
        </Formula>
        <Prose>
          But the reactions need particles to meet, and they slow down very steeply as the universe thins and cools, roughly as the fifth power of the temperature. The expansion slows only as the second power. So there is a moment when the change is too slow to keep up, and the ratio is stuck. This pattern, a reaction losing the race against the growth of space, comes back again and again in cosmology. The neutrinos parted from the rest in this way, and dark matter may have as well.
        </Prose>
      </DemoSection>

      <DemoSection title="Weigh Everything" try="Drag the white line until the deuterium curve meets its red band. Then look at the other two." demo={<ReadOffDemo />} minHeight={1200}>
        <Prose>
          Deuterium is very sensitive to how much ordinary matter there was. Where matter was denser, more of it was used up. Stars only destroy it, so astronomers look for gas that has hardly been through stars: clouds that are seen as shadows in the light of distant quasars. One measured number, about 25 atoms of deuterium in a million of hydrogen, gives the amount of all ordinary matter, and it is only about a sixth of the matter that <Link href="/cosmology/dark-matter" className={LINK}>galaxies and clusters</Link> call for.
        </Prose>
        <DeepDive title="How well does it really agree?" accentColor="cyan">
          <p>Helium agrees well with a new survey from 2026, and with some older ones. The EMPRESS survey found a little less, 24.0%, with a larger error. For deuterium the main doubt is in the theory. It depends on how fast two deuterium nuclei fuse, and different ways of reading the laboratory data move the prediction by two or three percent. One calculation from 2026 comes out 1.7 standard errors below the measurement. The solver in these demos uses older fits for this rate, so take its deuterium with the same grain of salt.</p>
          <p>Lithium is off by a factor of about three. Perhaps old stars have destroyed some of theirs, since it burns easily. Perhaps something is missing. The demo about <Link href="/cosmology/what-we-dont-know" className={LINK}>open questions</Link> comes back to it.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>In its first minutes the universe turned a quarter of its ordinary matter into helium. The rest stayed hydrogen, with traces of a few others.</li>
          <li>The share of helium was decided about a second after the bang, when the growth of space overtook the weak force.</li>
          <li>Deuterium measures the amount of ordinary matter: about 5% of the critical density.</li>
          <li>The same number comes from the microwave background, by completely different physics. Lithium does not fit yet.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/particle-physics">Particle Physics</ModuleLink> for the weak force and neutrinos, <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for why heat favours the lighter state, and <Link href="/cosmology/sound-waves-in-the-sky" className={LINK}>Sound Waves in the Sky</Link> for the second way to weigh ordinary matter.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
