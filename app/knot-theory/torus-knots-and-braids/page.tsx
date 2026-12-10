import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { KnotFamilies } from '@/components/KnotTheory/TorusKnotsBraids/KnotFamilies';
import { BraidBuilder } from '@/components/KnotTheory/TorusKnotsBraids/BraidBuilder';
import { BraidMoves } from '@/components/KnotTheory/TorusKnotsBraids/BraidMoves';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'Torus Knots and Braids | Knot Theory | MathAtlas',
  description:
    'Torus knots T(p, q) wound live on a see-through torus, twist and pretzel knots, braids built one generator at a time and closed into knots, and Artin’s relations with Alexander’s and Markov’s theorems.',
};

const LINK = 'text-module hover:underline';

export default function TorusKnotsAndBraidsPage() {
  return (
    <KnotTheoryPageLayout slug="torus-knots-and-braids">
      <PageHeader title="Torus Knots and Braids" theme="cyan">
        <p>
          Most knots in the table were found one at a time, but some come in families with a dial to turn. The simplest family lives on the surface of a doughnut:
          wind a string p times round the hole one way and q times through it the other way, and when the ends meet you have the torus knot T(p, q). Braids give a
          way to build every knot at all. Hold a row of strands, cross neighbours over and under, and glue the top ends to the bottom ones.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Knots with a Dial"
          theme="cyan"
          description={
            <p>
              Turn the dials to wind a torus knot, add half twists to a twist knot, or set the three columns of a pretzel knot. Each curve is flattened from your
              view and named from the table; the family&rsquo;s formulas sit beside it.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <KnotFamilies />
        </ClientOnly>
        <DeepDive title="What the formulas say" accentColor="cyan">
          <p>
            T(p, q) and T(q, p) are the same knot, and T(p, q) is the unknot when p or q is 1. Otherwise its crossing number is min(p(q − 1), q(p − 1)), proved by
            Kunio Murasugi (Transactions of the AMS, 1991), and its genus is (p − 1)(q − 1)/2. The genus is also its unknotting number: John Milnor conjectured this
            in 1968, and Peter Kronheimer and Tomasz Mrowka proved it in 1993 using gauge theory. Seven torus knots have 12 crossings or fewer, from{' '}
            <Knot name="3_1" /> = T(2, 3) to <Knot name="11a_367" /> = T(2, 11). One of them, <Knot name="8_19" /> = T(3, 4), is the knot David Leigh&rsquo;s group
            tied in a loop of 192 atoms in 2017. Torus knots are one of Thurston&rsquo;s three kinds of knot; see{' '}
            <Link href="/knot-theory/hyperbolic-knots" className={LINK}>
              Hyperbolic Knots
            </Link>{' '}
            for the others.
          </p>
          <p>
            A pretzel knot P(a, b, c) is three columns of half twists joined at the top and bottom, and a twist knot is P(n, 1, 1): n half twists closed with a
            clasp. The determinant of P(a, b, c) is |ab + bc + ca|, which the demo checks against |Δ(−1)| computed from the view. The family meets the torus knots:
            P(−2, 3, 3) is <Knot name="8_19" /> and P(−2, 3, 5) is <Knot name="10_124" /> = T(3, 5). The library&rsquo;s tests identify every torus knot, twist knot
            and pretzel knot above in the KnotInfo table.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Build a Braid"
          theme="cyan"
          description={
            <p>
              Click generators to cross neighbouring strands. The dashed arcs join each end back to its start, and the closure appears in 3D, where it can relax
              into shape and be named.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <BraidBuilder />
        </ClientOnly>
        <DeepDive title="Alexander’s theorem, and the braid group" accentColor="cyan">
          <p>
            In 1923 James Waddell Alexander proved, in the Proceedings of the National Academy of Sciences, that every knot and link is the closure of some braid.
            Load any knot from the table and you get KnotInfo&rsquo;s braid for it; the torus knot T(p, q) is the closure of (σ<sub>1</sub>σ<sub>2</sub>…σ
            <sub>p−1</sub>)<sup>q</sup>. The fewest strands a knot needs is its braid index: 2 for <Knot name="3_1" />, 3 for <Knot name="4_1" />, and min(p, q) for
            T(p, q).
          </p>
          <p>
            Braids on n strands form a group: put one braid after another to multiply them, and reflect a braid top to bottom to invert it. Emil Artin described
            this group in 1925, with generators σ<sub>1</sub>, …, σ<sub>n−1</sub>, and gave a complete proof of its relations in 1947. Representing braids by
            matrices is an old and hard problem: the Burau representation, from 1936, is faithful for three strands and known to fail from five strands up. In July
            2026 Bharathram, Birman and Brendle posted a proof that it is faithful for four strands (arXiv 2607.05283), not yet refereed. See{' '}
            <ModuleLink href="/group-theory">Group Theory</ModuleLink> for groups given by generators and relations.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Same Knot, Different Braids"
          theme="cyan"
          description={
            <p>
              Many braids close up to the same knot. Rewrite a braid with Artin&rsquo;s relations, or change it with Markov&rsquo;s two moves, and watch the Jones
              polynomial of the closure stay the same.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <BraidMoves />
        </ClientOnly>
        <DeepDive title="Markov’s theorem" accentColor="cyan">
          <p>
            Artin&rsquo;s relations say when two words give the same braid: σ<sub>i</sub>σ<sub>j</sub> = σ<sub>j</sub>σ<sub>i</sub> when the strands are at least
            two apart, σ<sub>i</sub>σ<sub>i+1</sub>σ<sub>i</sub> = σ<sub>i+1</sub>σ<sub>i</sub>σ<sub>i+1</sub>, and σ<sub>i</sub>σ<sub>i</sub>
            <sup>−1</sup> = 1. Andrei Markov announced in 1935, with the paper in 1936, when two braids have the same closure: exactly when one can be turned into
            the other by these relations together with conjugation (moving a letter from one end of the word to the other) and stabilisation (adding a strand with
            a single crossing, or removing one).
          </p>
          <p>
            This turns knots into algebra. A knot invariant is the same thing as a function on braids that does not change under Markov&rsquo;s moves, which is
            how Vaughan Jones first found his polynomial: from a trace on an algebra that braids act on, adjusted to survive stabilisation. See{' '}
            <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
              The Jones Polynomial
            </Link>
            . The theorem does not give an algorithm by itself, since stabilising can make a braid longer before it gets shorter, as the scrambled words show.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>T(p, q) winds p times round a torus one way and q times the other; it is a knot when gcd(p, q) = 1, and T(p, q) = T(q, p).</li>
          <li>Its crossing number is min(p(q − 1), q(p − 1)), and its genus and unknotting number are both (p − 1)(q − 1)/2.</li>
          <li>Twist knots and pretzel knots are other families with a dial; P(−2, 3, 5) is the torus knot T(3, 5).</li>
          <li>Alexander (1923): every knot or link is a closed braid. Artin described the braid group by generators and relations.</li>
          <li>Markov (1936): two braids close to the same link exactly when Artin&rsquo;s relations, conjugation and stabilisation connect them.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/hyperbolic-knots" className={LINK}>
            Hyperbolic Knots
          </Link>{' '}
          for torus knots among Thurston&rsquo;s three kinds,{' '}
          <Link href="/knot-theory/the-jones-polynomial" className={LINK}>
            The Jones Polynomial
          </Link>{' '}
          for the invariant that came from braids, and <ModuleLink href="/group-theory">Group Theory</ModuleLink> for presentations of groups.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}
