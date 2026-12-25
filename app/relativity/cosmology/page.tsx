import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { FriedmannExplorer } from '@/components/Relativity/Cosmology/FriedmannExplorer';
import { ObservableUniverse } from '@/components/Relativity/Cosmology/ObservableUniverse';
import { DarkEnergyDemo } from '@/components/Relativity/Cosmology/DarkEnergyDemo';
import { HubbleTensionDemo } from '@/components/Relativity/Cosmology/HubbleTensionDemo';

export const metadata: Metadata = {
  title: 'The Expanding Universe | Relativity | MathAtlas',
  description:
    'Fill a universe with matter and dark energy and test it on 2,087 real supernovae, follow the oldest light, weigh the evidence that dark energy is changing, and try to resolve the Hubble tension.',
};

export default function CosmologyPage() {
  return (
    <RelativityPageLayout slug="cosmology">
      <PageHeader title="The Expanding Universe" theme="amber">
        <p>
          Apply Einstein’s equations to everything at once and they give a surprising answer: the universe cannot stand still. Einstein did not believe it and changed the equations. In the 1920s the galaxies turned out to be receding.
        </p>
      </PageHeader>

      <DemoSection title="Build a Universe" try="A universe of matter alone misses the supernovae. Add dark energy and take away matter until your curve goes through them." demo={<FriedmannExplorer />} minHeight={1250}>
        <TheoremProof
          kind="Theorem"
          name="Friedmann’s equation"
          accent="amber"
          statement={
            <>
              If the universe is the same everywhere and in all directions, its scale a changes as a″/a = −(4πG/3)(ρ + 3p), and (a′/a)² = (8πG/3)ρ − k/a², where k is a constant that gives the curvature of space (with c = 1).
            </>
          }
        >
          <p>
            Take the ball of dust from{' '}
            <Link href="/relativity/einstein-equations" className={LINK}>
              Einstein’s Equations
            </Link>
            . Its volume is proportional to a³, and seen from its centre the dust starts from rest or moves evenly outwards. The changing part of V″/V is 3a″/a, and by Einstein’s equations it is −4πG(ρ + 3p). This is the first equation.
          </p>
          <p>
            As a ball expands its energy ρa³ falls by the work its pressure does: ρ′ = −3(a′/a)(ρ + p). Multiply the first equation by 2a′a and use this. The right side becomes the derivative of (8πG/3)ρa². So a′² − (8πG/3)ρa² never changes, and calling this constant −k gives the
            second.
          </p>
        </TheoremProof>
        <Prose>
          Alexander Friedmann found these equations in 1922 and Georges Lemaître again in 1927. Lemaître also connected them with the redshifts of galaxies. In 1998 two teams looking at distant supernovae expected to measure how fast the expansion was slowing down. They found it speeding up. About 69% of
          the energy in the universe today seems to be of a kind whose pressure is negative. We call it dark energy, and do not know what it is.
        </Prose>
      </DemoSection>

      <DemoSection title="The Oldest Light" try="Drag the galaxy down the yellow line, all the way to the beginning." demo={<ObservableUniverse />} minHeight={1250}>
        <Formula>
          1 + z = (size of the universe now) / (size when the light set out)
        </Formula>
        <Prose>
          Light is stretched along with space, so its colour tells you how much smaller the universe was when it set out. No galaxy moves through space faster than light. But distances of thousands of millions of light years can grow faster than that, and special relativity, which rules
          each small region, does not forbid it. The limit of what we can see is not the age of the universe times c. It is more than three times as far, since the space behind the light kept expanding.
        </Prose>
        <Prose>
          The dashed red line is a true horizon. Galaxies that cross it can never again send us a message, however long we wait. Most of the galaxies we can see today have already crossed.
        </Prose>
      </DemoSection>

      <DemoSection title="Is Dark Energy Changing?" try="Start with supernovae alone, then add the galaxy rulers and the microwave background. Watch where the allowed region goes." demo={<DarkEnergyDemo />} minHeight={1150}>
        <Prose>
          The simplest dark energy is a cosmological constant, with pressure over density w = −1 at all times. A common way to allow for change is w = w<sub>0</sub> + w<sub>a</sub>(1 − a). In March 2025 the DESI collaboration, which had measured the distances of over 14 million galaxies and
          quasars, reported that its data together with others prefer a changing dark energy over a constant one. With the microwave background and one of three collections of supernovae the preference was 2.8σ (Pantheon+), 3.8σ (Union3) or 4.2σ (the Dark Energy Survey). The last of these fell to 3.2σ later that year, when the survey recalibrated its supernovae (arXiv:2511.07517). A second analysis, of light absorbed by hydrogen, followed in July 2026 (arXiv:2607.27410) and put the preference at 2.7σ with the microwave background and 3.2σ with
          supernovae as well.
        </Prose>
        <Prose>
          This is as things stood in December 2026. Preferences of this size have come and gone before. What makes this one interesting is that supernovae, galaxies and the microwave background pull the same way when combined. What makes it doubtful is how much the answer depends on the supernovae chosen: the three collections overlap, and small errors in the distances of the nearest ones could produce much of the effect.
        </Prose>
        <DeepDive title="A ruler half a billion light years long" accentColor="amber">
          <p>
            Before the universe became transparent, sound ran through its hot gas. When light and matter parted, the sound waves stopped where they were, about 490 million light years from where they had started, in today’s distances. Galaxies are still slightly more likely to be this far apart than somewhat nearer or farther.
          </p>
          <p>
            So nature has left a ruler lying about at every distance. Seen from here it covers a smaller angle the farther away it is, and DESI measures that angle at seven different epochs. The spots in the microwave background are the same ruler, at a redshift of 1,090.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Hubble Tension" try="Drag the ring into the green band and find out how large an error it would take to make the two sides agree." demo={<HubbleTensionDemo />} minHeight={950}>
        <Prose>
          The rate of expansion today can be got in two ways. Take the young universe, as the microwave background shows it, and run Friedmann’s equation forward: 67. Or measure distances to nearby galaxies step by step, with pulsating stars and then supernovae, and compare them with their redshifts: 73. The errors have
          shrunk for years, and the gap has not.
        </Prose>
        <Prose>
          Not everyone agrees that there is a problem. Wendy Freedman and colleagues, using the Webb telescope and three kinds of star, get about 70, which fits with either side. A large joint effort, the Local Distance Network, combined all the steps of the distance ladder and in 2026 arrived at 73.5 ± 0.8. The microwave background, as seen by Planck, SPT and ACT together, gives 67.2 ± 0.4 if the standard model of cosmology holds. Those two are 7.1 standard errors apart.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>What fills a universe determines its history: age, shape and end.</li>
          <li>Real supernovae are too faint for a universe that slows down. Something with negative pressure is speeding ours up.</li>
          <li>We see galaxies whose distance has always grown faster than light, because their light gained ground later.</li>
          <li>Whether dark energy changes, and how fast space expands today, were open questions at the end of 2026.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/einstein-equations" className={LINK}>
            Einstein’s Equations
          </Link>{' '}
          for the ball of dust, <ModuleLink href="/cosmology">Cosmology</ModuleLink> for the whole story, from the first minutes to the far future, <ModuleLink href="/black-holes">Black Holes</ModuleLink> for another kind of horizon, and <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink> for open space.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
