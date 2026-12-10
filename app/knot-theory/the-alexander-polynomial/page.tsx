import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { AlexanderTwoWays } from '@/components/KnotTheory/AlexanderPolynomial/AlexanderTwoWays';
import { SkeinRelation } from '@/components/KnotTheory/AlexanderPolynomial/SkeinRelation';
import { AlexanderBlindSpots } from '@/components/KnotTheory/AlexanderPolynomial/AlexanderBlindSpots';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'The Alexander Polynomial | Knot Theory | MathAtlas',
  description:
    'The first knot polynomial, computed live from the knot on screen by Fox calculus and from a Seifert matrix. Conway’s skein relation checked at any crossing, and the knots with Alexander polynomial 1.',
};

const LINK = 'text-module hover:underline';

export default function AlexanderPolynomialPage() {
  return (
    <KnotTheoryPageLayout slug="the-alexander-polynomial">
      <PageHeader title="The Alexander Polynomial" theme="cyan">
        <p>
          In 1928 James Waddell Alexander attached to every knot a polynomial Δ(t), computed from any diagram and unchanged by every deformation. It was the first
          knot invariant that could be calculated mechanically for a knot of any size, and for half a century it was the main tool for telling knots apart. The
          trefoil has Δ(t) = t − 1 + t<sup>−1</sup>, the figure-eight knot −t + 3 − t<sup>−1</sup>, and the unknot 1. There are several ways to compute it; here
          are two, which agree on every knot, and the knots on which it fails.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Routes to Δ(t)"
          theme="cyan"
          description={
            <p>
              Pull or turn the tube. The diagram on the right is what the camera sees, with each arc in its own colour, and Δ(t) is computed from it twice: by Fox
              calculus from the arcs and crossings, and from the Seifert matrix of the same diagram.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <AlexanderTwoWays />
        </ClientOnly>
        <DeepDive title="Where the matrix comes from" accentColor="cyan">
          <p>
            The knot group has a generator for each arc and a relation for each crossing (see{' '}
            <Link href="/knot-theory/the-knot-group" className={LINK}>
              The Knot Group
            </Link>
            ). Ralph Fox&rsquo;s free differential calculus (Annals of Mathematics, 1953) differentiates each relation with respect to each generator, and sending
            every generator to the same variable t turns the result into a matrix of polynomials. Its minors of size one less than the number of crossings all agree
            up to a factor ±t<sup>k</sup>, and the common value is Alexander&rsquo;s polynomial, which he had found in 1928 by a different route through the regions
            of the diagram.
          </p>
          <p>
            The second route uses the Seifert matrix V of a surface the knot bounds, built in{' '}
            <Link href="/knot-theory/seifert-surfaces" className={LINK}>
              Seifert Surfaces
            </Link>
            : Δ(t) = det(V − tV<sup>T</sup>). Both describe the same object, the homology of the infinite cyclic cover of the knot complement, as a module over
            polynomials in t. That explains two of Δ&rsquo;s properties: it is symmetric, Δ(t) = Δ(1/t), and Δ(1) = 1. Its value at −1 gives the determinant, which
            counts colourings in{' '}
            <Link href="/knot-theory/colourings" className={LINK}>
              Colourings
            </Link>
            , and half its span is a lower bound for the genus.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Conway’s Skein Relation"
          theme="cyan"
          description={
            <p>
              Change one crossing and smooth it: the three diagrams L<sub>+</sub>, L<sub>−</sub> and L<sub>0</sub> have Conway polynomials that always satisfy ∇(L<sub>+</sub>) − ∇(L<sub>−</sub>) = z·∇(L<sub>0</sub>). Click a
              crossing to check it there.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <SkeinRelation />
        </ClientOnly>
        <DeepDive title="Conway’s polynomial" accentColor="cyan">
          <p>
            In &ldquo;An enumeration of knots and links, and some of their algebraic properties&rdquo; (1970, from a conference held in Oxford in 1967), John
            Conway rescaled the Alexander polynomial so that it obeys one rule. With z = t<sup>½</sup> − t<sup>−½</sup>, his polynomial ∇(z) satisfies
            ∇(L<sub>+</sub>) − ∇(L<sub>−</sub>) = z·∇(L<sub>0</sub>) and ∇(unknot) = 1, and that is enough to compute it for any knot or link: every diagram can be turned into an unlink by switching
            crossings, and each switch costs one smoothing with a crossing fewer. Links that fall into separate pieces have ∇ = 0. For knots, ∇(t<sup>½</sup> −
            t<sup>−½</sup>) = Δ(t).
          </p>
          <p>
            The demo computes each ∇ from a Seifert matrix rather than by recursion, as ∇(z) = det(t<sup>½</sup>V − t<sup>−½</sup>V<sup>T</sup>), so the relation
            on screen is a genuine check rather than a definition. Relations of this kind, linking three diagrams that differ at one crossing, are called skein
            relations. They returned in 1984 with the Jones polynomial and its generalisations; see{' '}
            <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
              The Jones Polynomial
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="What Δ(t) Cannot See"
          theme="cyan"
          description={
            <p>
              Some knotted loops have Δ(t) = 1, the same as the unknot. Here are three, each computed live from the view on screen alongside the Jones polynomial,
              which does see them.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <AlexanderBlindSpots />
        </ClientOnly>
        <DeepDive title="Mutants and doubles" accentColor="cyan">
          <p>
            Shinichi Kinoshita and Hidetaka Terasaka described their 11-crossing knot in 1957 (Osaka Mathematical Journal), and Conway found its partner, now
            called the Conway knot. They are <strong>mutants</strong>: cut a disc out of one that meets the knot in four points, rotate it half a turn and glue it
            back, and you get the other. Mutation preserves the Alexander, Jones and HOMFLY-PT polynomials and the hyperbolic volume, so all of these give
            identical values for the two knots. KnotInfo lists their genus as 3 for the Conway knot <Knot name="11n_34" /> and 2 for the Kinoshita–Terasaka knot{' '}
            <Knot name="11n_42" />, which tells them apart. Whether the Conway knot bounds a disc in four dimensions was settled in 2020; see{' '}
            <Link href="/knot-theory/slice-knots-and-four-dimensions" className={LINK}>
              Slice Knots and Four Dimensions
            </Link>
            .
          </p>
          <p>
            A Whitehead double is a satellite: two parallel strands follow a companion knot and are hooked together by a clasp. When the strands do not twist round
            each other, the Seifert surface can be chosen so that its Seifert matrix has a block of zeros, which forces Δ(t) = 1 whatever the companion. Each full
            twist adds a term, and the slider shows Δ(t) = −nt + 2n + 1 − nt<sup>−1</sup> for n twists. So Δ = 1 does not mean unknotted. The Jones polynomial,
            which is not 1 for any knot found so far, is the subject of{' '}
            <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
              The Jones Polynomial
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The Alexander polynomial (1928) is a knot invariant computed from any diagram; it is symmetric and has Δ(1) = 1.</li>
          <li>Fox calculus on the knot group and the Seifert matrix formula det(V − tV<sup>T</sup>) give the same polynomial.</li>
          <li>Conway&rsquo;s version ∇(z) obeys the skein relation ∇(L<sub>+</sub>) − ∇(L<sub>−</sub>) = z·∇(L<sub>0</sub>), which determines it from ∇(unknot) = 1.</li>
          <li>Δ(t) = 1 does not mean unknotted: untwisted Whitehead doubles and the Kinoshita–Terasaka and Conway knots all have Δ = 1.</li>
          <li>Mutant knots such as the Conway and Kinoshita–Terasaka knots share most polynomial invariants; genus separates these two.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/seifert-surfaces" className={LINK}>
            Seifert Surfaces
          </Link>{' '}
          for the matrix V,{' '}
          <Link href="/knot-theory/the-knot-group" className={LINK}>
            The Knot Group
          </Link>{' '}
          for the presentation Fox calculus starts from, and <ModuleLink href="/algebraic-topology">Algebraic Topology</ModuleLink> for covering spaces and homology.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}
