import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PotentialDemo } from '@/components/BlackHoles/Orbits/PotentialDemo';
import { PrecessionDemo } from '@/components/BlackHoles/Orbits/PrecessionDemo';
import { IscoDemo } from '@/components/BlackHoles/Orbits/IscoDemo';

export const metadata: Metadata = {
  title: 'Orbits | Black Holes | MathAtlas',
  description:
    'Orbits around a black hole, integrated live: the effective potential with its extra 1/r³ term, ellipses that turn a little each lap, and the innermost stable circular orbit at 6M.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function OrbitsPage() {
  return (
    <BlackHolesPageLayout slug="orbits">
      <PageHeader title="Orbits" theme="teal">
        <p>
          Far from a black hole, a planet or star orbits it just as it would orbit any other mass of the same size. Close in, three things change: ellipses stop closing, a particle with too
          little angular momentum falls in however fast it circles, and below a certain radius no circular orbit is stable at all. Every orbit on this page is integrated as you move the sliders.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Effective Potential"
          theme="teal"
          description={<p>Set the particle’s angular momentum and where it is released. The lime line is its energy; it can only go where the line lies above the teal curve.</p>}
        />
        <ClientOnly minHeight={680}>
          <PotentialDemo />
        </ClientOnly>
        <p className={PROSE}>
          For motion in the equatorial plane, energy and angular momentum per unit mass, E and L, are conserved, and the radial motion obeys a one-dimensional equation like a ball rolling on a
          curve. In units of M:
        </p>
        <TheoremProof
          kind="Theorem"
          name="Radial equation for a Schwarzschild orbit"
          accent="teal"
          statement={
            <>
              (dr/dτ)² = E² − V(r), with V(r) = (1 − 2/r)(1 + L²/r²) = 1 − 2/r + L²/r² − 2L²/r³.
            </>
          }
        >
          <p>
            The time and angle symmetries of the Schwarzschild metric give E = (1 − 2/r) dt/dτ and L = r² dφ/dτ. Put them into the normalisation −(1 − 2/r)(dt/dτ)² + (dr/dτ)²/(1 − 2/r) + r²(dφ/dτ)²
            = −1 and multiply through by (1 − 2/r).
          </p>
        </TheoremProof>
        <p className={PROSE}>
          The first three terms of V are Newton’s, written so that ½(E² − 1) plays the part of the Newtonian energy. The last, −2L²/r³, is new. Far out it is tiny; close in it wins over the
          centrifugal L²/r² term, so the potential has a peak and then falls to zero at the horizon. Angular momentum alone cannot keep a particle out.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Orbits That Turn"
          theme="teal"
          description={<p>Choose the closest and furthest distances of an orbit. Compare the measured turn of each closest approach with the exact and the weak-field answers.</p>}
        />
        <ClientOnly minHeight={680}>
          <PrecessionDemo />
        </ClientOnly>
        <p className={PROSE}>
          The −2L²/r³ term pulls a little harder near the closest point, so the particle swings a little further round before it climbs out again. Each lap, the whole ellipse turns. Far from the
          hole the turn per lap is
        </p>
        <Formula>Δφ ≈ 6πM / (a(1 − e²)),</Formula>
        <p className={PROSE}>
          where a is the semi-major axis and e the eccentricity. Einstein found this in November 1915 and used it to explain the 43 arcseconds per century by which Mercury’s orbit turns beyond
          what the other planets cause. Near a black hole the same effect is tens of degrees per lap. The star S2 shows it around the black hole at the centre of the Milky Way, as in{' '}
          <Link href="/black-holes/finding-black-holes" className={LINK}>
            Finding Black Holes
          </Link>
          .
        </p>
        <DeepDive title="The exact turn, as an elliptic integral" accentColor="teal">
          <p>
            With u = 1/r, the orbit equation becomes (du/dφ)² = 2u³ − u² + 2u/L² − (1 − E²)/L² = 2(u − u₁)(u − u₂)(u − u₃), where u₁ and u₂ are the turning points and u₁ + u₂ + u₃ = ½. The angle
            from one closest approach to the next is twice the integral of dφ = du/√(…) between the turning points, a complete elliptic integral:
          </p>
          <Formula>Δφ = 4K(k) / √(2(u₃ − u₁)), k² = (u₂ − u₁)/(u₃ − u₁).</Formula>
          <p>
            K is computed with Gauss’s arithmetic–geometric mean, which converges in a handful of steps. When u₃ is large, k is small and K(k) ≈ π/2, which recovers the weak-field formula.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Innermost Stable Orbit"
          theme="teal"
          description={<p>Place a particle on a circular orbit and nudge it. Find the radius below which every nudge ends the orbit.</p>}
        />
        <ClientOnly minHeight={640}>
          <IscoDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="The innermost stable circular orbit"
          accent="teal"
          statement={<>Circular orbits around a Schwarzschild black hole exist for r &gt; 3M, and are stable only for r ≥ 6M.</>}
        >
          <p>
            Differentiating, V′(r) = 2/r² − 2L²/r³ + 6L²/r⁴ = (2/r⁴)(r² − L²r + 3L²) in units of M. A circular orbit sits where V′ = 0, so L²(r − 3) = r²: it needs r &gt; 3. For a given L
            the two roots are r = (L² ± L√(L² − 12))/2. The larger is a minimum of V, a stable orbit, and the smaller a maximum. They merge, and the minimum disappears, when L² = 12, at r = 6.
            Every larger L puts the minimum outside 6 and the maximum between 3 and 6.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          Gas in a disk around a black hole loses angular momentum slowly and drifts inwards through a sequence of nearly circular orbits. At 6M the sequence ends and the gas falls in, so the
          bright inner edge of the disk sits there. Reaching it, the gas has given up 1 − √(8/9), about 5.7%, of its rest energy, the number behind the power of quasars in{' '}
          <Link href="/black-holes/accretion-disks" className={LINK}>
            Accretion Disks
          </Link>
          . For spinning black holes the innermost orbit moves in, as in{' '}
          <Link href="/black-holes/spinning-black-holes" className={LINK}>
            Spinning Black Holes
          </Link>
          .
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Orbits obey (dr/dτ)² = E² − V(r) with V = (1 − 2M/r)(1 + L²/r²); the −2ML²/r³ term is what Newton lacks.</li>
          <li>Ellipses turn by about 6πM/(a(1 − e²)) per lap; close to the hole the turn is large and computed exactly by an elliptic integral.</li>
          <li>Circular orbits exist down to 3M but are stable only outside 6M, the innermost stable circular orbit.</li>
          <li>With too little angular momentum, L &lt; √12 M, there is no barrier and a particle falls in.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for Kepler orbits and effective potentials in Newton’s gravity,{' '}
          <ModuleLink href="/relativity">Relativity</ModuleLink> for Mercury’s perihelion, and{' '}
          <Link href="/black-holes/bending-light" className={LINK}>
            Bending Light
          </Link>{' '}
          for the same analysis applied to light.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
