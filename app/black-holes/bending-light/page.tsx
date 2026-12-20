import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RayFanDemo } from '@/components/BlackHoles/Light/RayFanDemo';
import { DeflectionDemo } from '@/components/BlackHoles/Light/DeflectionDemo';
import { WindingsDemo } from '@/components/BlackHoles/Light/WindingsDemo';

export const metadata: Metadata = {
  title: 'Bending Light | Black Holes | MathAtlas',
  description:
    'Send light rays past a black hole: bending of 4M/b far away, capture inside b = √27 M, and rays that wind round the photon sphere at 3M any number of times before escaping.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function BendingLightPage() {
  return (
    <BlackHolesPageLayout slug="bending-light">
      <PageHeader title="Bending Light" theme="teal">
        <p>
          Everything you could see near a black hole arrives along a bent path. The path of light depends on a single number, its impact parameter b: how far from the hole it would pass if it
          went straight. This lesson follows rays one at a time;{' '}
          <Link href="/black-holes/the-view-up-close" className={LINK}>
            The View Up Close
          </Link>{' '}
          puts millions of them together into a picture.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Fan of Rays"
          theme="teal"
          description={<p>Send parallel rays past the hole from the left, and pick one to follow closely. Find the impact parameter that separates the rays that escape from those that are caught.</p>}
        />
        <ClientOnly minHeight={700}>
          <RayFanDemo />
        </ClientOnly>
        <p className={PROSE}>
          Light follows the same kind of equation as the orbits in{' '}
          <Link href="/black-holes/orbits" className={LINK}>
            Orbits
          </Link>
          , with no rest mass. Written for u = M/r as a function of the angle φ round the hole, it is remarkably simple:
        </p>
        <TheoremProof
          kind="Theorem"
          name="The orbit equation for light"
          accent="teal"
          statement={
            <>
              A light ray in the Schwarzschild geometry obeys u″ = −u + 3u², with u = M/r and ′ = d/dφ, and its first integral (u′)² = 1/b² − u²(1 − 2u). The term 3u² is all of general
              relativity; without it the solutions are straight lines.
            </>
          }
        >
          <p>
            For light the normalisation is −(1 − 2/r)(dt/dλ)² + (dr/dλ)²/(1 − 2/r) + r²(dφ/dλ)² = 0, with conserved E = (1 − 2/r) dt/dλ and L = r² dφ/dλ, and b = L/E. Dividing by L² and changing
            variable to u = 1/r, with dr/dλ = −L du/dφ, gives (du/dφ)² + u²(1 − 2u) = 1/b². Differentiating with respect to φ and dividing by 2u′ gives u″ + u = 3u².
          </p>
        </TheoremProof>
        <p className={PROSE}>
          The potential u²(1 − 2u) has its peak, 1/27, at u = 1/3. So light with 1/b² &gt; 1/27, that is b &lt; √27 M ≈ 5.196 M, clears the peak and falls in. Light at exactly r = 3M can circle the
          hole: this is the photon sphere, an unstable orbit, as a ball balanced on a hill is unstable.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Much Light Bends"
          theme="teal"
          description={<p>Slide b over six powers of ten, from just outside capture to the edge of the Sun, and compare the exact bending with the approximations.</p>}
        />
        <ClientOnly minHeight={620}>
          <DeflectionDemo />
        </ClientOnly>
        <Formula>bending = 4M/b + 15πM²/(4b²) + …</Formula>
        <p className={PROSE}>
          Far from the mass, light is bent by 4M/b radians, or 4GM/(c²b) in ordinary units. A Newtonian particle of light moving at c is bent by half as much, 2M/b; Johann von Soldner worked that
          out around 1801. In 1919 expeditions led by Arthur Eddington and Frank Dyson photographed stars near the Sun during the total eclipse of 29 May and found the full Einstein value of
          about 1.75 arcseconds, within their large errors. Radio interferometry now confirms the value to about one part in ten thousand, and it is the basis of
          gravitational lensing, covered in <ModuleLink href="/relativity">Relativity</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Round and Round"
          theme="teal"
          description={<p>Move b closer and closer to √27 M, by powers of ten, and count how many times the ray goes round before it escapes.</p>}
        />
        <ClientOnly minHeight={640}>
          <WindingsDemo />
        </ClientOnly>
        <p className={PROSE}>
          Near the photon sphere the bending stops being a small correction. It grows as the logarithm of how close b is to √27 M: every time b moves 535 times closer, the ray makes one more full
          turn. Seen from far away, these rays form a sequence of ever thinner rings just outside the shadow, each extra turn making a ring about 535 times thinner: the photon rings of{' '}
          <Link href="/black-holes/the-view-up-close" className={LINK}>
            The View Up Close
          </Link>
          .
        </p>
        <DeepDive title="Where the factor 535 comes from" accentColor="teal">
          <p>
            Near the top of the potential, write u = 1/3 + δ. The orbit equation becomes δ″ ≈ δ to first order: small departures from the photon sphere grow like e<sup>φ</sup>. A ray that starts its
            approach a distance ε from the critical one therefore stays near 3M for an angle of about ln(1/ε) before it peels off. Doing the bookkeeping exactly gives
          </p>
          <Formula>bending ≈ −ln(b/b<sub>c</sub> − 1) + ln(216(7 − 4√3)) − π,</Formula>
          <p>so each extra 2π of bending needs b/b<sub>c</sub> − 1 smaller by e<sup>2π</sup> ≈ 535.</p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Light obeys u″ = −u + 3u² with u = M/r; the 3u² term is general relativity.</li>
          <li>Rays with impact parameter below √27 M ≈ 5.196 M are captured. The photon sphere at 3M is an unstable circular orbit for light.</li>
          <li>Far away the bending is 4M/b, twice the Newtonian value; for light grazing the Sun it is 1.75 arcseconds.</li>
          <li>Near b = √27 M the bending grows like −ln(b/b<sub>c</sub> − 1): one more loop for every factor of 535.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/relativity">Relativity</ModuleLink> for gravitational lensing by galaxies and stars,{' '}
          <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for the RK4 method used to integrate every ray, and{' '}
          <Link href="/black-holes/accretion-disks" className={LINK}>
            Accretion Disks
          </Link>{' '}
          for the bent light of a glowing disk.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
