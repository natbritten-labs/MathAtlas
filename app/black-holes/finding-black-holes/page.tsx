import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { S2FitDemo } from '@/components/BlackHoles/Finding/S2FitDemo';
import { KeplerLawDemo } from '@/components/BlackHoles/Finding/KeplerLawDemo';
import { WobbleDemo } from '@/components/BlackHoles/Finding/WobbleDemo';

export const metadata: Metadata = {
  title: 'Finding Black Holes | Black Holes | MathAtlas',
  description:
    'Weigh the black hole at the centre of the Milky Way by fitting the real orbit of the star S2, test Kepler’s third law on planets, Gaia BH1 and S2, and find dark companions from the wobble of the stars they hold.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function FindingBlackHolesPage() {
  return (
    <BlackHolesPageLayout slug="finding-black-holes">
      <PageHeader title="Finding Black Holes" theme="teal">
        <p>
          A black hole gives off no light of its own, but it still has mass, and mass pulls on everything near it. Almost every black hole we know was found by watching something else move: a star,
          a stream of gas, or, since 2015, spacetime itself. This lesson weighs three of them with the oldest tool in astronomy, Kepler’s third law.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Weighing Sagittarius A*"
          theme="teal"
          description={<p>Shape an orbit through the measured positions and velocities of the star S2, then let the fit finish the job.</p>}
        />
        <ClientOnly minHeight={760}>
          <S2FitDemo />
        </ClientOnly>
        <p className={PROSE}>
          Two teams followed the stars at the centre of the Galaxy for decades, one led by Reinhard Genzel with telescopes in Chile and one by Andrea Ghez with the Keck telescopes in Hawaii. S2 completes
          an orbit in about 16 years, so they watched it go all the way round. Genzel and Ghez shared half of the 2020 Nobel Prize in Physics for the discovery of a supermassive compact object at the
          centre of our galaxy.
        </p>
        <TheoremProof
          kind="Theorem"
          name="Kepler’s third law"
          accent="teal"
          statement={
            <>
              Two bodies of total mass M on a bound orbit with semi-major axis a have period P with P² = 4π²a³/(GM). In astronomers’ units, M (in solar masses) = a³ (in au) / P² (in years).
            </>
          }
        >
          <p>
            For a circular orbit of the separation r the gravitational force GMμ/r² supplies the centripetal force μω²r, where μ is the reduced mass, so ω² = GM/r³ and P = 2π/ω. For an ellipse the
            area swept per unit time is constant, ½√(GMa(1 − e²)), and dividing the ellipse’s area πa²√(1 − e²) by it gives the same P with r replaced by a. The Earth, with a = 1 au and P = 1 year,
            fixes the units.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="One Law, Three Masses"
          theme="teal"
          description={<p>Slide the central mass until its line passes through the planets, then through a star orbiting a black hole, then through S2.</p>}
        />
        <ClientOnly minHeight={600}>
          <KeplerLawDemo />
        </ClientOnly>
        <p className={PROSE}>
          The law needs no knowledge of what the central body is. That is why it works on black holes: the mass comes out of the orbit, and the lack of light from so much mass in so small a space does
          the rest.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Dark Companions"
          theme="teal"
          description={<p>Change the unseen companion of a star and watch the star’s velocity swing, and the least mass the companion can have.</p>}
        />
        <ClientOnly minHeight={600}>
          <WobbleDemo />
        </ClientOnly>
        <Formula>
          f = PK³(1 − e²)<sup>3/2</sup>/(2πG) = (M₂ sin i)³/(M₁ + M₂)²
        </Formula>
        <p className={PROSE}>
          The first black hole found this way was Cygnus X-1, an X-ray source whose blue supergiant partner swings round an unseen companion; by the early 1970s its mass made it the first strong case.
          It is bright in X-rays because gas from the star falls onto the hole. The Gaia satellite, which measures the positions of over a billion stars, has since found quiet black holes with no gas
          at all, by the wobble of their companions on the sky.
        </p>
        <DeepDive title="The black holes Gaia found" accentColor="teal">
          <p>
            Gaia BH1, reported by Kareem El-Badry and colleagues in 2022, is about 9.6 solar masses with a Sun-like star in a 186-day orbit, roughly 1,560 light years away: the nearest known black hole.
            Gaia BH2 followed in 2023, about 8.9 solar masses with a red giant in a 1,277-day orbit. Gaia BH3, announced by the Gaia Collaboration in 2024, is about 33 solar masses, the heaviest
            stellar black hole known in the Milky Way. None of them is accreting; without Gaia’s astrometry they would be invisible.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Black holes are found and weighed by the motion of things near them.</li>
          <li>Kepler’s third law, M = a³/P² in au, years and solar masses, weighs a planet’s sun, a black hole binary and the centre of the Galaxy alike.</li>
          <li>The orbit of S2 puts about four million solar masses inside about 120 au: Sagittarius A*.</li>
          <li>A star’s velocity curve gives a minimum mass for an unseen partner; above the neutron-star limit, it is a black hole.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for Kepler’s laws from Newton’s, <ModuleLink href="/statistics">Statistics</ModuleLink> for least-squares
          fitting, and{' '}
          <Link href="/black-holes/photographing-a-black-hole" className={LINK}>
            Photographing a Black Hole
          </Link>{' '}
          for seeing Sagittarius A* directly.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
