import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { StateSum } from '@/components/KnotTheory/JonesPolynomial/StateSum';
import { JonesLive } from '@/components/KnotTheory/JonesPolynomial/JonesLive';
import { StrongerRelatives } from '@/components/KnotTheory/JonesPolynomial/StrongerRelatives';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'The Jones Polynomial | Knot Theory | MathAtlas',
  description:
    'Kauffman’s state sum shown one state at a time, the Jones polynomial computed live for a 3D knot you can pull about, chirality detected, HOMFLY-PT, and the open question of whether V(t) = 1 forces the unknot.',
};

const LINK = 'text-module hover:underline';

export default function JonesPolynomialPage() {
  return (
    <KnotTheoryPageLayout slug="the-jones-polynomial">
      <PageHeader title="The Jones Polynomial" theme="cyan">
        <p>
          For more than fifty years the Alexander polynomial was the main computable knot invariant. Then in 1984 Vaughan Jones, working on operator algebras, came
          across a new one. His polynomial V(t) tells many knots apart that Alexander&rsquo;s cannot, it can tell a knot from its mirror image, and it opened
          connections to statistical mechanics and quantum physics that are still being followed. Jones received a Fields Medal for it in 1990. Soon afterwards
          Louis Kauffman found a way to compute it that anyone can follow with a pencil.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Kauffman’s State Sum"
          theme="cyan"
          description={
            <p>
              Split every crossing apart one of two ways, count the loops left over, and add up a term for every possible choice. Play through the states and watch
              the running sum become the Kauffman bracket, then the Jones polynomial.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <StateSum />
        </ClientOnly>
        <DeepDive title="Why the sum is an invariant" accentColor="cyan">
          <p>
            Kauffman&rsquo;s bracket (&ldquo;State models and the Jones polynomial&rdquo;, Topology, 1987) is defined by three rules: a crossing equals A times its
            A-smoothing plus A<sup>−1</sup> times its B-smoothing, a separate loop multiplies by d = −A² − A<sup>−2</sup>, and a single round loop is 1. Expanding
            every crossing gives the sum over states. Checking the Reidemeister moves one by one, the second and third leave the bracket unchanged, because d was
            chosen to make the extra terms cancel, while a kink (the first move) multiplies it by −A<sup>±3</sup>. The writhe w, the sum of the crossing signs,
            changes by ±1 under the same kink, so (−A³)<sup>−w</sup>⟨D⟩ does not change at all. With A = t<sup>−1/4</sup> it is Jones&rsquo;s V(t).
          </p>
          <p>
            Listing states costs 2<sup>n</sup> terms, which is why the demo stops at 12 crossings. The module computes the bracket of bigger diagrams another way:
            it absorbs the crossings one at a time into a growing tangle, keeping only how the tangle&rsquo;s loose ends are paired up. That stays fast as long as
            the boundary of the tangle stays short, which it does for the diagrams here. In general, computing the Jones polynomial is believed to be hard: it is
            #P-hard, the counting analogue of NP-hard.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Polynomial for the Knot in Your Hands"
          theme="cyan"
          description={
            <p>
              Pull the tube about. Every few frames the program flattens the view into a diagram, however many crossings it has, and computes V(t) from it. Mirror
              the knot and V(t) becomes V(1/t).
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <JonesLive />
        </ClientOnly>
        <DeepDive title="Chirality, and the unknot question" accentColor="cyan">
          <p>
            Reflecting a diagram switches every crossing, which turns A into A<sup>−1</sup> in the bracket and t into 1/t in V. So if V(t) ≠ V(1/t), the knot and
            its mirror image are different knots. That gives a two-line proof that the trefoil is chiral, a fact Max Dehn first proved in 1914 with far more work.
            The test is one-sided: <Knot name="9_42" /> has a symmetric Jones polynomial but is chiral, and KnotInfo lists five more such knots up to 10 crossings.
          </p>
          <p>
            The best-known open question about V(t) is whether it detects the unknot: is there a knotted loop with V(t) = 1? Alexander&rsquo;s polynomial fails this
            test, as{' '}
            <Link href="/knot-theory/the-alexander-polynomial" className={LINK}>
              The Alexander Polynomial
            </Link>{' '}
            shows. For Jones, Robert Tuzun and Adam Sikora checked every knot up to 24 crossings and found none (arXiv 2003.06724, 2020). Its refinement, Khovanov
            homology, does detect the unknot, as Peter Kronheimer and Tomasz Mrowka proved in 2011; see{' '}
            <Link href="/knot-theory/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Stronger Relatives"
          theme="cyan"
          description={
            <p>
              The HOMFLY-PT polynomial, found in 1985, has two variables and contains both the Jones and the Alexander polynomials. Pick a knot to see it computed
              live, specialised back to V(t) and ∇(z), and compared across the table.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <StrongerRelatives />
        </ClientOnly>
        <DeepDive title="HOMFLY-PT, and Witten’s physics" accentColor="cyan">
          <p>
            Within months of Jones&rsquo;s announcement, four groups found a two-variable polynomial obeying a skein relation that generalises both Conway&rsquo;s and
            Jones&rsquo;s: Freyd and Yetter, Hoste, Lickorish and Millett, and Ocneanu, published together in the Bulletin of the AMS in 1985, and independently
            Przytycki and Traczyk (1987). The name HOMFLY-PT is made from their initials. In the convention used here, v<sup>−1</sup>P(L<sub>+</sub>) − vP(L
            <sub>−</sub>) = zP(L<sub>0</sub>); setting v = t and z = t<sup>½</sup> − t<sup>−½</sup> gives Jones&rsquo;s relation, and v = 1 gives Conway&rsquo;s. The
            module computes P by switching crossings until the diagram unravels, which is exponential in the worst case, so it is limited to 16 crossings.
          </p>
          <p>
            Why should such polynomials exist at all? In &ldquo;Quantum field theory and the Jones polynomial&rdquo; (Communications in Mathematical Physics, 1989)
            Edward Witten explained V(t) as an expectation value in Chern–Simons theory, a quantum field theory in three dimensions with no notion of distance, so
            that its answers are topological. With gauge group SU(2) the theory gives V(t) at t = e<sup>2πi/(k+2)</sup>, where the whole number k is the level of
            the theory, and other gauge groups give HOMFLY-PT and its relatives. Witten also received a Fields Medal in 1990. See <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for the physics.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Jones found his polynomial in 1984; Kauffman&rsquo;s bracket (1987) computes it as a sum over the 2<sup>n</sup> ways of smoothing a diagram.</li>
          <li>The writhe correction (−A³)<sup>−w</sup> makes the bracket invariant under all three Reidemeister moves.</li>
          <li>Mirroring replaces t by 1/t, so V(t) ≠ V(1/t) proves a knot chiral; the converse fails, as for <Knot name="9_42" />.</li>
          <li>Whether V(t) = 1 forces the unknot is open; no counterexample exists up to 24 crossings.</li>
          <li>HOMFLY-PT contains both the Jones and Conway polynomials, and Witten explained them through Chern–Simons quantum field theory.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/the-alexander-polynomial" className={LINK}>
            The Alexander Polynomial
          </Link>{' '}
          for the older invariant,{' '}
          <Link href="/knot-theory/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for Khovanov homology, and <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for Witten&rsquo;s explanation.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}
