import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DiskViewDemo } from '@/components/BlackHoles/Disk/DiskViewDemo';
import { RedshiftMapDemo } from '@/components/BlackHoles/Disk/RedshiftMapDemo';
import { EfficiencyDemo } from '@/components/BlackHoles/Disk/EfficiencyDemo';
import { peakFluxRadius } from '@/lib/black-holes/disk';

export const metadata: Metadata = {
  title: 'Accretion Disks | Black Holes | MathAtlas',
  description:
    'Glowing gas down to the innermost stable orbit, seen through a live ray tracer with redshift and beaming computed from the gas’s motion, and why accretion releases far more energy than fusion.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function AccretionDisksPage() {
  const peak = peakFluxRadius();
  return (
    <BlackHolesPageLayout slug="accretion-disks">
      <PageHeader title="Accretion Disks" theme="teal">
        <p>
          A black hole on its own is invisible. What we see is the gas falling into it. Gas with any sideways motion cannot fall straight in; it settles into a flat, spinning disk, and as
          friction slowly drains its angular momentum it spirals inwards, heating up until it glows. The disks around the largest black holes outshine whole galaxies.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Disk Through Bent Light"
          theme="teal"
          description={<p>The ray tracer from The View Up Close, now with a thin disk from 6M to 20M (its outer half thins out so the edge fades into the sky). Tilt it, fly in, and switch redshift and beaming on and off.</p>}
        />
        <ClientOnly minHeight={820}>
          <DiskViewDemo />
        </ClientOnly>
        <p className={PROSE}>
          Three things shape the picture. Light from the far side of the disk is bent up over the hole, so the disk seems to wrap round it. The gas near the inner edge orbits at half the speed of
          light, so the side coming towards you is blueshifted and beamed bright while the other side fades. And every photon loses energy climbing out of the hole’s gravity. In 1979 Jean-Pierre
          Luminet computed this view on an early computer and drew the result by hand in ink, dot by dot: the first picture of a black hole with a disk.
        </p>
        <DeepDive title="How bright each part of the disk is" accentColor="teal">
          <p>
            The tracer colours each disk crossing by the local temperature of the gas, shifted by the redshift factor g. The temperature profile is the Novikov–Thorne thin disk: the flux from
            each face, worked out by Don Page and Kip Thorne in 1974 from conservation of energy and angular momentum alone, is for a non-spinning hole
          </p>
          <Formula>
            F(r) = (3Ṁ / 8πM²) · [x − x₀ − (√3/2) ln((x − √3)/(x₀ − √3)) + (√3/2) ln((x + √3)/(x₀ + √3))] / (x⁴(x³ − 3x)),
          </Formula>
          <p>
            with x = √(r/M) and x₀ = √6. It is zero at the inner edge, peaks at r = {peak.toFixed(2)}M, and falls as r⁻³ far out, like Newton’s disk. The temperature is (F/σ)<sup>1/4</sup>. Because the
            specific intensity divided by the cube of frequency is the same for every observer, the light received is brighter by g⁴ and its temperature is shifted by g.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Redshift Across the Disk"
          theme="teal"
          description={<p>Each pixel shows how much the frequency of the light from that part of the disk has changed on the way to a camera 100M away. Tap the disk to read a value; tilt it to change the view.</p>}
        />
        <ClientOnly minHeight={620}>
          <RedshiftMapDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="The redshift of disk light"
          accent="teal"
          statement={
            <>
              Light emitted by gas on a circular orbit at radius r and received far away has frequency ratio g = √(1 − 3M/r) / (1 − Ωλ), with Ω = √(M/r³) the gas’s angular velocity and λ the photon’s
              angular momentum per unit energy about the disk’s axis.
            </>
          }
        >
          <p>
            A frequency measured by an observer with four-velocity u is −p·u. Far away, a static observer measures the photon’s conserved energy E. The gas has four-velocity uᵗ(1, 0, 0, Ω) with
            uᵗ = 1/√(1 − 3M/r) for a circular geodesic, so it measures uᵗ(E − Ω L<sub>z</sub>) = uᵗE(1 − Ωλ). The ratio of the two is g. For an observer at rest at a finite radius, divide by their
            own clock rate √(1 − 2M/r<sub>obs</sub>).
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Most Efficient Engine"
          theme="teal"
          description={<p>Set the hole’s spin and a quasar’s power, and see how much gas it must swallow each year compared with a star burning hydrogen.</p>}
        />
        <ClientOnly minHeight={600}>
          <EfficiencyDemo />
        </ClientOnly>
        <p className={PROSE}>
          Gas that spirals down a thin disk to the innermost stable orbit radiates its lost binding energy before it plunges. Around a non-spinning hole that is 1 − √(8/9) ≈ 5.7% of its rest
          energy, eight times what fusing the same mass of hydrogen into helium releases; around a fast-spinning hole it approaches a third, as in{' '}
          <Link href="/black-holes/spinning-black-holes" className={LINK}>
            Spinning Black Holes
          </Link>
          . This is why quasars, discovered in the 1960s as star-like points of light shining with the power of hundreds of galaxies, are now understood as disks around black holes of millions to
          billions of solar masses. Donald Lynden-Bell argued in 1969 that the black holes left behind by dead quasars should sit in the centres of ordinary galaxies, including our own.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Infalling gas forms a disk that spirals inwards to the innermost stable orbit, heating up and glowing as it goes.</li>
          <li>Seen through bent light, the far side of the disk appears above and below the hole.</li>
          <li>The redshift factor g = √(1 − 3M/r)/(1 − Ωλ) brightens the approaching side by g⁴ and dims the receding side.</li>
          <li>A thin disk radiates 5.7% of the rest energy around a non-spinning hole and up to about a third around a fast-spinning one, far more than fusion’s 0.7%.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/black-holes/orbits" className={LINK}>
            Orbits
          </Link>{' '}
          for the innermost stable orbit, <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for blackbody radiation, and{' '}
          <Link href="/black-holes/photographing-a-black-hole" className={LINK}>
            Photographing a Black Hole
          </Link>{' '}
          for real images of glowing gas around a hole.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
