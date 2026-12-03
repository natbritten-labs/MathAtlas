import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PointsThatComeBack } from '@/components/BSD/Torsion/PointsThatComeBack';
import { NagellLutzSearch } from '@/components/BSD/Torsion/NagellLutzSearch';
import { MazursFifteen } from '@/components/BSD/Torsion/MazursFifteen';

export const metadata: Metadata = {
  title: 'Points of Finite Order | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'Some rational points on an elliptic curve return to the point at infinity after a few additions. Watch them come back, find every one with the Nagell–Lutz theorem and check the answer by counting points modulo primes, and see a curve for each of the fifteen torsion groups Mazur proved are the only ones possible.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function PointsOfFiniteOrderPage() {
  return (
    <BsdPageLayout slug="points-of-finite-order">
      <PageHeader title="Points of Finite Order" theme="amber">
        <p>
          Some rational points return to the point at infinity after a few additions: they have finite order. Nagell and Lutz showed how to
          find them all, and Mazur proved that only fifteen groups can ever occur. They make up the torsion, the part of the group that the
          rank does not count, and it appears squared in the Birch and Swinnerton-Dyer formula.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Points That Come Back"
          theme="amber"
          description={
            <p>
              Pick a curve and a starting point, then press Step to add it to itself again and again. Points of finite order close up into a
              polygon; switch to 37a1 to watch a point that never comes back.
            </p>
          }
        />
        <PointsThatComeBack />
        <DeepDive title="The torsion subgroup" accentColor="amber">
          <p>
            <strong>Finite order.</strong> A point P has order n if nP = O and no smaller positive multiple is O. The points of finite order
            form a subgroup E(ℚ)<sub>tors</sub>, the torsion, and by Mordell’s theorem it is finite: E(ℚ) ≅ ℤ<sup>r</sup> ⊕ E(ℚ)<sub>tors</sub>.
            The rank counts independent points of infinite order, so it looks straight past the torsion; in the conjectured formula the
            torsion appears instead as #E(ℚ)<sub>tors</sub>², in the denominator.
          </p>
          <p>
            <strong>Over the complex numbers.</strong> As a complex curve, E is a torus ℂ/Λ for a lattice Λ, and adding points is adding
            complex numbers modulo Λ. The points with nP = O are the n² points (a/n)ω<sub>1</sub> + (b/n)ω<sub>2</sub>, a grid that forms
            the group (ℤ/n)². Over ℚ only a few of them have rational coordinates, and Mazur’s theorem below says how few. See also{' '}
            <Link href="/beautiful-varieties/curves-are-doughnuts" className={LINK}>
              curves are doughnuts
            </Link>{' '}
            in Beautiful Varieties.
          </p>
          <p>
            <strong>Order 2.</strong> 2P = O means P = −P, so the tangent at P is vertical: 2y + a<sub>1</sub>x + a<sub>3</sub> = 0. Then x is
            a root of the cubic 4x³ + b<sub>2</sub>x² + 2b<sub>4</sub>x + b<sub>6</sub>, so a curve has one or three rational points of order
            2, or none; three exactly when that cubic splits completely over ℚ, and then the torsion contains ℤ/2 × ℤ/2. On the real picture
            they are the points where the tangent is vertical.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Nagell–Lutz Search"
          theme="amber"
          description={
            <p>
              Choose a curve, or type your own coefficients, and press Play to test every candidate the theorem allows. Compare the torsion
              found with the gcd of the point counts beside it; try 11a2 and 210e8, where the two differ.
            </p>
          }
        />
        <NagellLutzSearch />
        <DeepDive title="Nagell–Lutz, and the view from reduction" accentColor="amber">
          <p>
            <strong>The theorem.</strong> Trygve Nagell (1935) and Élisabeth Lutz (1937), independently: on y² = x³ + Ax + B with whole-number
            A and B, a rational point of finite order has whole-number coordinates, and either y = 0 or y² divides 4A³ + 27B². So the torsion
            is among finitely many candidates, and each is decided by adding it to itself; by Mazur’s theorem twelve additions are enough.
            On a general equation with whole-number coefficients the same proof shows a torsion point is whole unless its order is a power of
            2, when 4x and 8y are whole. The proof is p-adic: a point whose coordinates have p in the denominator lies in a subgroup of
            E(ℚ<sub>p</sub>) that contains no points of finite order, apart from a small exception at p = 2. See also{' '}
            <Link href="/p-adic-numbers" className={LINK}>
              p-adic Numbers
            </Link>
            .
          </p>
          <p>
            <strong>Reduction.</strong> For a prime p of good reduction, reducing coordinates modulo p maps E(ℚ) to the finite group
            E(𝔽<sub>p</sub>), and it is one-to-one on the torsion of order prime to p; for odd p it is one-to-one on all of the torsion. So the
            torsion order divides #E(𝔽<sub>p</sub>) for every good odd prime, and the gcd of the counts is an upper bound. It need not be
            sharp: curves related by an isogeny have the same counts at every good prime, as 11a1 and 11a2 do, though their torsion differs.
            The counts themselves are the subject of{' '}
            <Link href="/langlands-program/curves-over-finite-fields" className={LINK}>
              curves over finite fields
            </Link>{' '}
            in the Langlands Program module.
          </p>
          <p>
            <strong>Torsion is easy, the rank is hard.</strong> In practice the two routes are used together: reduction gives a small bound,
            often the exact answer, and Nagell–Lutz or a direct search finds the points. Either way the torsion of any given curve is found
            by a finite computation that always ends. Nothing like this is known for the rank, which is why the conjecture matters.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Mazur’s Fifteen"
          theme="amber"
          description={
            <p>
              Click a tile to see a curve with that torsion group, and move the slider through the family. The torsion of every curve shown
              is computed afresh; the sixteenth tile is a group that never occurs.
            </p>
          }
        />
        <MazursFifteen />
        <DeepDive title="Mazur’s theorem and Kubert’s families" accentColor="amber">
          <p>
            <strong>The theorem.</strong> Barry Mazur proved in 1977, in the paper “Modular curves and the Eisenstein ideal”, that the torsion
            subgroup of an elliptic curve over ℚ is one of exactly fifteen groups: ℤ/n for n = 1, …, 10 or 12, or ℤ/2 × ℤ/2m for m = 1, …, 4.
            In particular no rational point has order 11 or more than 12.
          </p>
          <p>
            <strong>Modular curves.</strong> Pairs (E, P) of a curve and a point of order N are themselves the points of a curve, the modular
            curve X<sub>1</sub>(N), apart from finitely many cusps. A curve over ℚ with a rational point of order N is a rational point of
            X<sub>1</sub>(N) that is not a cusp. X<sub>1</sub>(N) has genus 0 exactly for N = 1, …, 10 and 12, and the analogous curves for
            ℤ/2 × ℤ/2m have genus 0 exactly for m = 1, …, 4: these are the fifteen cases, and a curve of genus 0 with a rational point has a
            rational parametrisation, which is a family like the ones in the demo. Mazur’s achievement was the other half, that in every
            other case the modular curve has no rational points but cusps.
          </p>
          <p>
            <strong>Kubert’s tables.</strong> Daniel Kubert (1976) listed a one-parameter family for each of the fifteen groups, most in the
            Tate normal form y² + (1 − c)xy − by = x³ − bx², on which (0, 0) has multiples (b, bc), (c, b − c), …; asking for nP = O ties b
            to c, and the parametrisation solves that relation. Over a number field of degree d the list of possible torsion groups is
            different, and Loïc Merel proved in 1996 that it is still finite: the order of a torsion point is bounded in terms of d alone.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A point of finite order returns to O after n additions; these points form the finite torsion subgroup.</li>
          <li>Nagell–Lutz: torsion points have whole-number coordinates with y = 0 or y² dividing 4A³ + 27B², so a finite search finds them all.</li>
          <li>The torsion order divides #E(𝔽<sub>p</sub>) for every good odd prime p, a quick independent check and bound.</li>
          <li>Mazur (1977): only fifteen torsion groups occur over ℚ, and #E(ℚ)<sub>tors</sub>² enters the conjectured formula.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
