import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { CountOrIntegrate } from '@/components/KnotTheory/LinkingNumber/CountOrIntegrate';
import { PushThrough } from '@/components/KnotTheory/LinkingNumber/PushThrough';
import { LinkedAnyway } from '@/components/KnotTheory/LinkingNumber/LinkedAnyway';

export const metadata: Metadata = {
  title: 'Linking Number | Knot Theory | MathAtlas',
  description:
    'Count the signed crossings between two loops, or integrate over the curves in space as Gauss did: the two always agree. Rings pushed through each other, and the Whitehead link and Borromean rings, linked with linking number 0.',
};

const LINK = 'text-module hover:underline';

export default function LinkingNumberPage() {
  return (
    <KnotTheoryPageLayout slug="linking-number">
      <PageHeader title="Linking Number" theme="cyan">
        <p>
          Two closed loops in space can be tangled together without either being knotted. The simplest measure of how much they wind round each other is the{' '}
          <strong>linking number</strong>. It can be read off any diagram: look only at the crossings where one loop passes the other, add up their signs, and
          halve the total. It can also be computed with no diagram at all, by an integral over the two curves that Gauss wrote down in 1833. The two methods
          always give the same whole number.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Count, or Integrate"
          theme="cyan"
          description={
            <p>
              Drag the link to turn it. The diagram shows what the camera sees, with the crossings between the cyan and amber loops signed in emerald (+) and rose
              (−). The slider runs Gauss’s integral round the cyan loop: the amber line is the integral so far, the cyan steps the crossings passed where cyan is on
              top.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <CountOrIntegrate />
        </ClientOnly>
        <DeepDive title="Why the count and the integral agree" accentColor="cyan">
          <p>
            For curves r₁ and r₂, Gauss’s integral is
          </p>
          <p className="text-center font-mono text-sm">Lk = (1/4π) ∮∮ (r₁ − r₂) · (dr₁ × dr₂) / |r₁ − r₂|³.</p>
          <p>
            Take a point on each loop and note the direction from one to the other: a point on the unit sphere. Running both points round their loops sweeps out a
            map from a torus of pairs onto the sphere, and the integrand is exactly the signed area this map covers, so dividing by 4π, the area of the sphere,
            counts how many times the sphere is covered. Now pick one direction, the one you are looking along. The pairs that point that way are exactly the
            crossings where cyan lies in front of amber, each counted with its sign. So the cyan-over crossings add up to the integral, the amber-over crossings do
            too, and half the full signed count is the same number.
          </p>
          <p>
            The demo integrates polygons, not smooth curves. Each pair of straight segments contributes the exact solid angle swept between them (the formula of
            Klenin and Langowski, Biopolymers, 2000), so the total is a whole number up to rounding, and the running total in the chart is the honest integral over
            the part of the cyan loop covered so far.
          </p>
          <p>
            Gauss recorded the integral in his notebook in a note dated 22 January 1833, without proof; it was published only after his death, in 1867, in volume V
            of his collected works.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Only Cutting Changes It"
          theme="cyan"
          description={
            <p>
              Slide the amber ring along. The integral stays a whole number, and the chart shows it jumping only at the dashed lines, where the two rings touch. The
              picture is a fixed view of the rings in space.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <PushThrough />
        </ClientOnly>
        <DeepDive title="Why the linking number is an invariant" accentColor="cyan">
          <p>
            In space the argument is short: while the loops move without touching, the integral changes continuously, and a continuous whole number cannot change
            at all. On diagrams it is a check of the three Reidemeister moves. A kink involves a single loop, so it adds no crossing between the two. A bigon
            pushed between the loops adds two crossings of opposite sign. A triangle slide moves crossings past each other without changing any sign.
          </p>
          <p>
            Another way to count: take a surface whose edge is the cyan loop, here the flat disc it bounds, and count how often the amber loop passes through it,
            with a sign for each direction. When the amber ring goes through once, the linking number is ±1. When it misses or goes in and straight back out, the
            passes cancel. Reversing the direction of one loop changes the sign, and so does taking the mirror image, which is why the Hopf link and its mirror
            give −1 and +1.
          </p>
          <p>
            The integrand is the Biot–Savart law of magnetism. If a unit current flows round the cyan loop, the integral is, in suitable units, the circulation of
            its magnetic field round the amber loop, and Ampère’s law says this is the current threading the amber loop: the linking number again. See{' '}
            <ModuleLink href="/vector-calculus/stokes-and-divergence">Stokes and Divergence</ModuleLink> for the theorem behind it.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Linked, With Linking Number Zero"
          theme="cyan"
          description={
            <p>
              A nonzero linking number proves two loops are linked, but zero proves nothing. Remove loops to see what is left. The Jones polynomial and the
              simplifier from Reidemeister Moves judge the remains.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <LinkedAnyway />
        </ClientOnly>
        <DeepDive title="The Whitehead link and the Borromean rings" accentColor="cyan">
          <p>
            In the Whitehead link one loop is a band that clasps itself, and the other runs round the band. In its usual diagram the two loops cross four times,
            twice with each sign, so the linking number is 0, yet the Jones polynomial differs from that of two separate circles, so they cannot be pulled apart.
          </p>
          <p>
            The Borromean rings go further. No two of the three rings are linked: remove any one and the other two fall apart, as the simplifier shows by removing
            every crossing. All three together cannot be separated. The pairwise linking numbers are all 0 and cannot see this. A finer invariant can: John
            Milnor’s triple linking number (Annals of Mathematics, 1954), which is defined when the pairwise linking numbers vanish, is ±1 for the Borromean rings.
          </p>
          <p>
            The model here uses three mutually perpendicular ellipses, each passing through the other two. In the usual diagram of the rings, each one lies
            entirely over one neighbour and entirely under the other.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The linking number of two loops is half the sum of the signs of the crossings between them, in any diagram.</li>
          <li>Counting only the crossings where one chosen loop is on top gives the same number.</li>
          <li>Gauss’s double integral over the curves in space gives it too, with no diagram at all.</li>
          <li>It changes only when the loops pass through each other, so it is a link invariant.</li>
          <li>Linking number 0 does not mean unlinked: the Whitehead link and the Borromean rings are linked anyway.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/knot-diagrams" className={LINK}>
            Knot Diagrams
          </Link>{' '}
          for crossing signs,{' '}
          <Link href="/knot-theory/seifert-surfaces" className={LINK}>
            Seifert Surfaces
          </Link>{' '}
          for surfaces bounded by a loop,{' '}
          <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
            The Jones Polynomial
          </Link>{' '}
          for the invariant that sees the Whitehead link, and <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink> for line integrals and Ampère’s law.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}
