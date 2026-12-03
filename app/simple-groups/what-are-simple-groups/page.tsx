'use client';

import { SimpleGroupsPageLayout } from '@/components/SimpleGroups/SimpleGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CayleyQuotientExplorer } from '@/components/SimpleGroups/CayleyQuotientExplorer';

export default function WhatAreSimpleGroupsPage() {
  return (
    <SimpleGroupsPageLayout slug="what-are-simple-groups">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Atoms of Algebra
        </h2>
        <p className="text-foreground/80">
          A simple group cannot be split into smaller pieces. Like primes for whole numbers, simple
          groups are the atoms every finite group is built from.
        </p>
      </section>

      {/* Interactive Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Seeing Simplicity
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group, then build a candidate subgroup from whole conjugacy classes. When you find a
          normal subgroup, collapse its cosets and watch the quotient appear. For A₅ and PSL(2, 7),
          nothing survives except the two trivial choices.
        </p>
        <CayleyQuotientExplorer />
        <DeepDive title="Reading the Picture: Cayley Graphs and Classes" accentColor="amber">
          <p>
            The demo draws a <strong>Cayley graph</strong>: one node for each element g of the group,
            and an edge from g to g·s for each chosen generator s. The layout pulls nodes apart until
            distances in space match distances in the graph, and the shape that appears belongs to the
            group: A₄ settles into a truncated tetrahedron, S₄ into a truncated octahedron, and A₅,
            with generators of orders 2 and 5, into a soccer ball.
          </p>
          <p>
            Colors show <strong>conjugacy classes</strong>: x and y are conjugate when y = gxg⁻¹ for
            some g. A subgroup N is normal exactly when gNg⁻¹ = N for every g, so a normal subgroup
            is always a union of whole conjugacy classes, and it must contain the identity. Each class
            size divides the order of the group, and by Lagrange&apos;s theorem so must the size of N.
          </p>
          <p>
            For A₅ the class sizes are 1, 12, 12, 15 and 20. Adding 1 to any selection of the others
            gives 13, 16, 21, 25, 28, 33, 36, 40, 45, 48 or 60, and of these only 60 divides 60. So A₅
            has no normal subgroups except {'{'}e{'}'} and itself: it is simple. PSL(2, 7), with class
            sizes 1, 21, 42, 56, 24 and 24, falls to the same counting argument.
          </p>
          <p>
            When N is normal, its cosets gN partition the group into blocks of equal size, and they
            multiply as a group G/N. Merging each coset into one node turns the Cayley graph of G into
            the Cayley graph of G/N, with the images of the same generators. That is the collapse the
            demo animates.
          </p>
        </DeepDive>
        <DeepDive title="The Atoms of Algebra" accentColor="amber">
          <p>
            A <strong>simple group</strong> is a group G that has exactly two normal subgroups: the
            trivial group {'{'}e{'}'} and G itself. In other words, G has <em>no proper, non-trivial
            normal subgroups</em>. This definition may seem modest, but it plays a role in group theory
            analogous to the role of prime numbers in number theory or atoms in chemistry: simple groups
            are the indivisible building blocks from which all finite groups are assembled.
          </p>
          <p>
            Recall that a subgroup N of G is <strong>normal</strong> (written N ⊴ G) if gNg⁻¹ = N for
            every g ∈ G. Normal subgroups are exactly the kernels of group homomorphisms, so they are
            the subgroups we can &quot;divide out&quot; to form a quotient group G/N. A simple group
            is one where this factoring process cannot proceed further — there is no non-trivial way to
            decompose it into smaller pieces via quotients.
          </p>
          <p>
            The analogy to prime numbers runs deep. Just as every positive integer greater than 1 can be
            uniquely factored into primes, every finite group can be broken down into simple groups
            through a process called a <strong>composition series</strong>. The simple groups that
            appear in this decomposition are unique up to order and isomorphism — this is the content
            of the celebrated <strong>Jordan-Holder theorem</strong>. The classification of finite
            simple groups therefore tells us the complete list of &quot;primes&quot; from which all
            finite groups are built.
          </p>
        </DeepDive>
        <DeepDive title="Examples and Non-Examples" accentColor="amber">
          <p>
            The simplest examples of simple groups are the <strong>cyclic groups of prime order</strong>,
            Z/pZ. If p is prime, then Z/pZ has no subgroups other than {'{'}0{'}'} and itself (by
            Lagrange&apos;s theorem, any subgroup&apos;s order must divide p). Since every subgroup of
            an abelian group is automatically normal, Z/pZ is simple. In fact, these are the{' '}
            <em>only</em> abelian simple groups — every abelian simple group is isomorphic to Z/pZ for
            some prime p.
          </p>
          <p>
            The symmetric group S₃ (the group of all permutations of three elements, with 6 elements)
            is <strong>not simple</strong>. It contains the alternating group A₃ ≅ Z/3Z as a normal
            subgroup of index 2. Similarly, Z/6Z is not simple because it contains the normal subgroups
            Z/2Z and Z/3Z. In general, any group of composite order that is abelian fails to be simple.
          </p>
          <p>
            The first non-abelian simple group is the <strong>alternating group A₅</strong>, which
            has 60 elements. It is the group of even permutations of five objects, and proving its
            simplicity — that it has no normal subgroups of order 2, 3, 4, 5, 6, 10, 12, 15, 20,
            or 30 — is a classic exercise in algebra. This group also appears as the rotation symmetry
            group of the regular icosahedron, linking simplicity to geometric beauty.
          </p>
          <p>
            <strong>Key insight:</strong> Abelian groups are simple only when they have prime order,
            since every subgroup of an abelian group is normal. Non-abelian simple groups are far
            rarer and more exotic — the smallest is A₅ with 60 elements. The gap between the
            smallest prime (2) and the smallest non-abelian simple group (60) hints at how special
            these objects are.
          </p>
        </DeepDive>
        <DeepDive title="Why Simple Groups Matter: The Jordan-Holder Theorem" accentColor="amber">
          <p>
            The <strong>Jordan-Holder theorem</strong> states that every finite group G admits a{' '}
            <strong>composition series</strong> — a chain of subgroups G = G₀ ⊵ G₁ ⊵ G₂ ⊵ ··· ⊵ Gₙ
            = {'{'}e{'}'} where each quotient Gᵢ/Gᵢ₊₁ is a simple group. Furthermore, the list
            of these simple quotients (called <strong>composition factors</strong>) is uniquely
            determined by G, up to reordering and isomorphism. This is the precise sense in which
            simple groups are the &quot;primes&quot; of group theory.
          </p>
          <p>
            This theorem transforms the study of finite groups into two complementary programs. First,
            classify all finite simple groups — determine the complete list of &quot;primes.&quot;
            Second, understand how simple groups can be assembled into larger groups — the{' '}
            <strong>extension problem</strong>. The first program was completed (in principle) with the
            classification theorem. The second remains one of the great open challenges of algebra: the
            number of groups of order n grows wildly and unpredictably as n increases.
          </p>
          <p>
            The classification theorem tells us that every finite simple group is isomorphic to one of
            the following: (1) a cyclic group Z/pZ of prime order, (2) an alternating group Aₙ for
            n ≥ 5, (3) a group of Lie type (one of 16 infinite families of matrix-like groups over
            finite fields), or (4) one of exactly 26 <strong>sporadic groups</strong> that fit into
            none of the other families. This four-part answer is one of the most remarkable theorems in
            all of mathematics.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A simple group has no normal subgroups except the trivial group and itself.</li>
          <li>Normal subgroups are unions of conjugacy classes; collapsing one gives a smaller quotient group.</li>
          <li>Every finite group breaks into simple pieces, and the pieces are always the same.</li>
          <li>Every finite simple group is cyclic, alternating, Lie type, or one of 26 sporadics.</li>
        </ul>
      </section>
    </SimpleGroupsPageLayout>
  );
}
