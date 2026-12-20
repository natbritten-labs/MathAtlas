import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { CoverageDemo } from '@/components/BlackHoles/EHT/CoverageDemo';
import { ReconstructDemo } from '@/components/BlackHoles/EHT/ReconstructDemo';
import { RingSizeDemo } from '@/components/BlackHoles/EHT/RingSizeDemo';

export const metadata: Metadata = {
  title: 'Photographing a Black Hole | Black Holes | MathAtlas',
  description:
    'How the Event Horizon Telescope works: telescopes on a turning Earth sample the Fourier transform of the sky, an image is rebuilt from sparse samples, and the ring of M87* is the size general relativity predicts.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function PhotographingABlackHolePage() {
  return (
    <BlackHolesPageLayout slug="photographing-a-black-hole">
      <PageHeader title="Photographing a Black Hole" theme="teal">
        <p>
          The shadow of M87* is about 40 microarcseconds across, about forty million times smaller than the full Moon. Resolving it at a wavelength of 1.3 mm takes a telescope as wide as the Earth. Nobody can build one,
          so the Event Horizon Telescope links radio dishes across the planet and lets the Earth’s rotation do the rest. This lesson computes how.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Sampling the Sky’s Fourier Transform"
          theme="teal"
          description={<p>Choose a source and an array, then let the Earth turn and watch the measurements fill the (u, v) plane.</p>}
        />
        <ClientOnly minHeight={680}>
          <CoverageDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="The van Cittert–Zernike theorem"
          accent="teal"
          statement={
            <>
              For a distant, incoherent source of brightness I(l, m) on the sky, the correlation of the signals at two telescopes separated by (u, v) wavelengths, projected on the sky, is the Fourier
              component V(u, v) = ∬ I(l, m) e<sup>−2πi(ul + vm)</sup> dl dm.
            </>
          }
        >
          <p>
            Light from the patch of sky at (l, m) reaches the two telescopes with a path difference of (ul + vm) wavelengths, so its contribution to the product of their signals carries the phase
            e<sup>−2πi(ul + vm)</sup>. Different patches of an incoherent source have random relative phases, so when the product is averaged their cross terms vanish, leaving the sum of each
            patch’s brightness times its own phase factor: the Fourier integral.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          The EHT’s first campaign ran in April 2017 with eight telescopes at six sites. Each station records its signal against an atomic clock onto hard drives, which are flown to correlators where
          the pairs are combined afterwards.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Rebuilding the Image"
          theme="teal"
          description={<p>Start from a ray-traced truth, sample it as the EHT would, and watch the reconstruction fit the samples.</p>}
        />
        <ClientOnly minHeight={560}>
          <ReconstructDemo />
        </ClientOnly>
        <p className={PROSE}>
          Sparse samples have infinitely many images that fit them exactly. Reconstruction chooses among them with extra assumptions: the sky is never negative, and it is probably smooth. To guard
          against those choices biasing the result, the EHT split into teams that imaged the 2017 data independently, without comparing notes, before they agreed on the ring.
        </p>
        <DeepDive title="Images since 2019" accentColor="teal">
          <p>
            The image of M87* was published on 10 April 2019 and that of Sagittarius A* on 12 May 2022, both from the 2017 campaign. M87* was observed again in later years, and its ring persisted with
            the same size, as general relativity requires for a hole whose mass does not change. In September 2025 the collaboration reported that the pattern of polarised light round M87* changed
            between 2017 and 2021, reversing its direction of twist, evidence that the magnetic fields near the horizon are dynamic rather than fixed.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why the Ring Is the Size It Is"
          theme="teal"
          description={<p>Set the mass of the hole and compare the shadow general relativity predicts with the ring the EHT measured.</p>}
        />
        <ClientOnly minHeight={600}>
          <RingSizeDemo />
        </ClientOnly>
        <Formula>
          θ<sub>shadow</sub> = 2√27 GM/(c²D), &nbsp; V<sub>ring</sub>(ρ) = J₀(πθρ)
        </Formula>
        <p className={PROSE}>
          The dark centre is the shadow of{' '}
          <Link href="/black-holes/the-view-up-close" className={LINK}>
            The View Up Close
          </Link>
          : light aimed inside √27 GM/c² is captured, whatever the gas round the hole is doing. That makes the size of the ring a measure of mass over distance, and for Sagittarius A*, whose mass and
          distance are known from stars, a test of general relativity.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Each pair of telescopes measures one Fourier component of the sky; the Earth’s rotation sweeps each pair across the (u, v) plane.</li>
          <li>Baselines nearly as long as the Earth resolve about 25 microarcseconds at 1.3 mm, enough to see the ring.</li>
          <li>The image is reconstructed from sparse samples using assumptions such as positivity and smoothness, checked by independent teams.</li>
          <li>The ring’s size follows from the shadow, 2√27 GM/(c²D): for Sagittarius A* it matches the mass from stellar orbits.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/fourier">Fourier</ModuleLink> for the transforms behind interferometry, <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for
          diffraction and resolution, and{' '}
          <Link href="/black-holes/finding-black-holes" className={LINK}>
            Finding Black Holes
          </Link>{' '}
          for weighing Sagittarius A* with S2.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
