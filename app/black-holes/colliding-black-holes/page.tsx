import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ChirpDemo } from '@/components/BlackHoles/Merge/ChirpDemo';
import { GW150914Demo } from '@/components/BlackHoles/Merge/GW150914Demo';
import { RingdownDemo } from '@/components/BlackHoles/Merge/RingdownDemo';
import { CatalogueChart } from '@/components/BlackHoles/Merge/CatalogueChart';

export const metadata: Metadata = {
  title: 'Colliding Black Holes | Black Holes | MathAtlas',
  description:
    'The chirp of two black holes spiralling together, computed and played as sound; the chirp mass fitted to the real GW150914 signal; the ringdown and Hawking’s area theorem; and the growing catalogue of detections.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function CollidingBlackHolesPage() {
  return (
    <BlackHolesPageLayout slug="colliding-black-holes">
      <PageHeader title="Colliding Black Holes" theme="teal">
        <p>
          Two black holes in orbit stir spacetime and send out gravitational waves. The waves carry away energy, the orbit shrinks, the holes speed up, and the waves grow stronger and higher in pitch
          until the two merge. On 14 September 2015 the two LIGO detectors caught the last fifth of a second of such a merger, the first gravitational waves ever detected.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="The Chirp" theme="teal" description={<p>Pick two masses, see the last moments of the signal, and listen to it.</p>} />
        <ClientOnly minHeight={620}>
          <ChirpDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="The chirp"
          accent="teal"
          statement={
            <>
              At leading order, two bodies on a circular orbit emit gravitational waves at twice the orbital frequency, and that frequency rises as df/dt = (96/5) π<sup>8/3</sup> (G𝓜/c³)
              <sup>5/3</sup> f<sup>11/3</sup>, which depends on the masses only through the chirp mass 𝓜 = (m₁m₂)<sup>3/5</sup>/(m₁ + m₂)<sup>1/5</sup>.
            </>
          }
        >
          <p>
            Einstein’s quadrupole formula gives the power radiated by the orbit, P = (32/5)(G<sup>4</sup>/c<sup>5</sup>) m₁²m₂²(m₁ + m₂)/a<sup>5</sup>. The orbit’s energy is E = −Gm₁m₂/(2a), and
            Kepler’s third law ties a to the orbital frequency, so f = (1/π)√(G(m₁ + m₂)/a³). Setting dE/dt = −P and rewriting a in terms of f, the masses combine into 𝓜<sup>5/3</sup>, giving the
            formula.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Weighing GW150914"
          theme="teal"
          description={<p>Fit the chirp line to the frequencies measured in the real signal, by hand or by least squares.</p>}
        />
        <ClientOnly minHeight={640}>
          <GW150914Demo />
        </ClientOnly>
        <p className={PROSE}>
          Integrating the chirp shows that f<sup>−8/3</sup> falls in a straight line, reaching zero at the moment of merger. The slope gives the chirp mass, and the frequency at the end says how close
          the two bodies came. Rainer Weiss, Barry Barish and Kip Thorne shared the 2017 Nobel Prize in Physics for the detectors and the observation of gravitational waves.
        </p>
        <Formula>
          f<sup>−8/3</sup> = (256/5) π<sup>8/3</sup> (G𝓜/c³)<sup>5/3</sup> (t<sub>c</sub> − t)
        </Formula>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Ringdown and the Area Theorem"
          theme="teal"
          description={<p>Change the masses and the energy radiated, and compare the horizon area before and after the merger.</p>}
        />
        <ClientOnly minHeight={600}>
          <RingdownDemo />
        </ClientOnly>
        <p className={PROSE}>
          A black hole has no hair: once it settles it is fixed by mass and spin alone, so the tones it rings at are fixed too. Measuring them tests that the remnant is the Kerr black hole of{' '}
          <Link href="/black-holes/spinning-black-holes" className={LINK}>
            Spinning Black Holes
          </Link>
          . In 1971 Stephen Hawking proved that the total area of horizons can never decrease. The merger GW250114, observed in January 2025 and the loudest yet, let LIGO, Virgo and KAGRA measure the
          areas before and after, and found the area grew, as the theorem demands.
        </p>
        <DeepDive title="The growing catalogue" accentColor="teal">
          <p className="mb-3">
            Detections now arrive every few days while the detectors run. Most are pairs of black holes; a few involve neutron stars, among them GW170817, whose collision was also seen in light.
          </p>
          <CatalogueChart />
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Gravitational waves drain energy from an orbit, so the frequency and amplitude rise together into a chirp.</li>
          <li>The chirp’s sweep depends only on the chirp mass. For GW150914 it is about 30 solar masses as observed, too heavy and too compact for anything but black holes.</li>
          <li>The merged hole rings down at frequencies set by its mass and spin alone.</li>
          <li>The total horizon area grows in a merger, as Hawking’s area theorem requires; GW250114 tested this decisively.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/relativity">Relativity</ModuleLink> for gravitational waves, <ModuleLink href="/fourier">Fourier</ModuleLink> for signals and frequencies, and{' '}
          <Link href="/black-holes/hawking-radiation" className={LINK}>
            Hawking Radiation
          </Link>{' '}
          for the area of a horizon as an entropy.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
