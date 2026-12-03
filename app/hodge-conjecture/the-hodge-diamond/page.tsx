import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HodgePageLayout } from '@/components/Hodge/HodgePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BuildADiamond } from '@/components/Hodge/Diamond/BuildADiamond';
import { WhereHodgeClassesLive } from '@/components/Hodge/Diamond/WhereHodgeClassesLive';
import { DiamondsOfProducts } from '@/components/Hodge/Diamond/DiamondsOfProducts';

export const metadata: Metadata = {
  title: 'The Hodge Diamond | Hodge Conjecture | MathAtlas',
  description:
    'In higher dimensions the holes split by type (p, q), and the numbers of each fill a diamond with built-in symmetries. Build the diamonds of curves, hypersurfaces, K3 surfaces, the quintic threefold and products, check them two ways, and see the middle column where Hodge classes live.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheHodgeDiamondPage() {
  return (
    <HodgePageLayout slug="the-hodge-diamond">
      <PageHeader title="The Hodge Diamond" theme="cyan">
        <p>
          In higher dimensions holes come in every even and odd dimension, and the complex structure splits each kind by type (p, q).
          The numbers h<sup>p,q</sup> of each type fill a diamond with built-in symmetries. The Hodge classes the conjecture is about
          can only live down the middle column, where p = q.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Build a Diamond"
          theme="cyan"
          description={
            <p>
              Choose a variety and hover over or tap a cell to see what it counts and light up its mirror images. Check the Euler
              characteristic and, for surfaces, Noether’s formula: each is computed two independent ways.
            </p>
          }
        />
        <BuildADiamond />
        <DeepDive title="The Hodge decomposition, Serre duality and Griffiths’ count" accentColor="cyan">
          <p>
            <strong>The decomposition.</strong> On a compact Kähler manifold X of complex dimension n (every smooth projective variety
            is one), each cohomology group splits as H<sup>k</sup>(X, ℂ) = ⊕<sub>p+q=k</sub> H<sup>p,q</sup>, where H<sup>p,q</sup> is
            represented by harmonic forms with p holomorphic differentials dz and q antiholomorphic ones dz̄. Complex conjugation swaps
            H<sup>p,q</sup> and H<sup>q,p</sup>, so h<sup>p,q</sup> = h<sup>q,p</sup>, the left–right symmetry of the diamond. One
            consequence is that every odd Betti number of a Kähler manifold is even. Curves were the case of the previous lesson:
            H<sup>1</sup> = H<sup>1,0</sup> ⊕ H<sup>0,1</sup>, with g on each side.
          </p>
          <p>
            <strong>Serre duality.</strong> Wedging a (p, q)-form with an (n − p, n − q)-form and integrating over X gives a perfect
            pairing, so h<sup>p,q</sup> = h<sup>n−p,n−q</sup>, the top–bottom symmetry. Together the two symmetries are the symmetries
            of a diamond. The Euler characteristic is the alternating sum of the rows; for a surface, the alternating sum of the top
            row, χ(𝒪) = 1 − h<sup>0,1</sup> + h<sup>0,2</sup>, is tied to the topology by Noether’s formula χ(𝒪) = (K² + e)/12, where
            e is the topological Euler characteristic and K² the self-intersection of the canonical class: d(d − 4)² for a surface of
            degree d in ℙ³, 9 for ℙ², 0 for abelian and K3 surfaces, and 8(1 − g<sub>1</sub>)(1 − g<sub>2</sub>) for a product of
            curves. The Euler characteristic of a hypersurface of degree d in ℙ<sup>n+1</sup> has the closed form ((1 − d)
            <sup>n+2</sup> − 1)/d + n + 2, which comes from its Chern classes and never looks at the diamond.
          </p>
          <p>
            <strong>Counting by monomials.</strong> For a smooth hypersurface the Lefschetz hyperplane theorem makes every row except
            the middle one look like projective space. Phillip Griffiths showed in 1969, with his residue calculus, that the middle row
            is counted by polynomials: the primitive part of h<sup>n−q,q</sup> is the number of monomials of degree (q + 1)d − (n + 2)
            in n + 2 variables with every exponent at most d − 2 (for the Fermat hypersurface, where the Jacobian ring is easy). That is
            the formula behind every hypersurface diamond above.
          </p>
          <p>
            <strong>Two famous diamonds.</strong> K3 surfaces were named by André Weil in 1958, after Kummer, Kähler and Kodaira, and
            the mountain K2; the quartic surface is the classic example, with middle row 1, 20, 1. The quintic threefold has
            h<sup>2,1</sup> = 101 and h<sup>1,1</sup> = 1; in 1991 Candelas, de la Ossa, Green and Parkes used a mirror partner, whose
            diamond is the quintic’s turned through a right angle, to predict the numbers of rational curves of every degree on it. See
            also{' '}
            <Link href="/algebraic-geometry" className={LINK}>
              Algebraic Geometry
            </Link>{' '}
            for varieties and projective space, and{' '}
            <Link href="/algebraic-geometry/27-lines" className={LINK}>
              the 27 lines
            </Link>{' '}
            on the cubic surface.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Where Hodge Classes Can Live"
          theme="cyan"
          description={
            <p>
              Slide the even degree 2p and watch which slots of H<sup>2p</sup> could ever hold a Hodge class. On the K3 panel, set the
              Picard number and fill the 20 middle slots; on the quintic, see a variety whose only classes are the forced ones.
            </p>
          }
        />
        <WhereHodgeClassesLive />
        <DeepDive title="Hodge classes, the Picard number and Noether–Lefschetz" accentColor="cyan">
          <p>
            <strong>What a Hodge class is.</strong> A Hodge class of degree 2p is a class in H<sup>2p</sup>(X, ℚ) that, viewed in
            H<sup>2p</sup>(X, ℂ), lies entirely in H<sup>p,p</sup>. The rational classes form a ℚ-vector space of dimension
            b<sub>2p</sub>, and the Hodge classes are its intersection with a complex subspace of dimension h<sup>p,p</sup>. Since the
            Hodge classes span a subspace of H<sup>p,p</sup> that is defined over ℚ, their number is at most h<sup>p,p</sup>. For p = 1
            it is the Picard number ρ, so ρ ≤ h<sup>1,1</sup>. The class of a subvariety of codimension p is always a Hodge class; the
            Hodge conjecture predicts that, with rational coefficients, these are all of them.
          </p>
          <p>
            <strong>Forced classes.</strong> On a projective variety the hyperplane class h is the class of a hyperplane section, and
            h<sup>p</sup> is the class of p hyperplane sections meeting, a subvariety of codimension p. So the middle column always
            contains at least one Hodge class in every even degree. On the quintic threefold b<sub>2</sub> = b<sub>4</sub> = 1, so h and
            h<sup>2</sup> are, up to multiples, the only classes there are.
          </p>
          <p>
            <strong>The Noether–Lefschetz theorem.</strong> Max Noether stated, and Lefschetz proved, that a very general surface of
            degree d ≥ 4 in ℙ³ has Picard number 1: the only curve classes are multiples of the hyperplane section. “Very general”
            means outside a countable union of proper subfamilies, and on those special surfaces ρ jumps. For a quartic surface the
            middle row 1, 20, 1 leaves room for up to 20 independent curve classes, and the Fermat quartic x⁴ + y⁴ + z⁴ + w⁴ = 0
            reaches that maximum, ρ = 20. Every Hodge class in H<sup>2</sup> is a combination of curve classes by Lefschetz’s (1, 1)
            theorem, so for surfaces the question the conjecture asks has a complete answer; the open cases are in higher codimension.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Diamonds of Products"
          theme="cyan"
          description={
            <p>
              Choose two factors and press Play: each pair of cells multiplies and slides into place in the product diamond. Compare the
              product’s Betti numbers with the Künneth sum of the factors’ Betti numbers, and χ with χ(X)·χ(Y).
            </p>
          }
        />
        <DiamondsOfProducts />
        <DeepDive title="The Künneth formula and the first interesting Hodge classes" accentColor="cyan">
          <p>
            <strong>Künneth.</strong> The cohomology of a product is the tensor product of the cohomologies:
            H<sup>k</sup>(X × Y) = ⊕<sub>i+j=k</sub> H<sup>i</sup>(X) ⊗ H<sup>j</sup>(Y), so b<sub>k</sub>(X × Y) = Σ b<sub>i</sub>(X)
            b<sub>k−i</sub>(Y), and χ(X × Y) = χ(X)·χ(Y). Pulling forms back from the two factors and wedging them adds types, a
            (a, b)-form times a (c, d)-form being an (a + c, b + d)-form, so the decomposition is compatible:
            H<sup>p,q</sup>(X × Y) = ⊕ H<sup>a,b</sup>(X) ⊗ H<sup>c,d</sup>(Y) over a + c = p and b + d = q. That is exactly the
            convolution the animation performs.
          </p>
          <p>
            <strong>Products of curves.</strong> For curves C and C′ of genus g and g′, the middle entry of the product is
            h<sup>1,1</sup> = 2 + 2gg′: the classes of C × point and point × C′, plus the part H<sup>1,0</sup> ⊗ H<sup>0,1</sup> ⊕
            H<sup>0,1</sup> ⊗ H<sup>1,0</sup> made from the 1-forms of both curves. Classes in that second part are Hodge classes
            only when the two curves are related: the graph of a map between them is a curve in C × C′ whose class has a component
            there. Products of curves are the first place where Hodge classes beyond the obvious ones appear, and for E × E′, with
            h<sup>1,1</sup> = 4, the lesson on{' '}
            <Link href="/hodge-conjecture/the-lefschetz-theorem" className={LINK}>
              the case Lefschetz proved
            </Link>{' '}
            counts them as two lattices move.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Each cohomology group splits by type (p, q), and the dimensions h<sup>p,q</sup> fill the Hodge diamond.</li>
          <li>Conjugation and Serre duality give its symmetries: h<sup>p,q</sup> = h<sup>q,p</sup> = h<sup>n−p,n−q</sup>.</li>
          <li>Hodge classes live only in the middle column, so their rank in degree 2p is at most h<sup>p,p</sup>, and usually far less.</li>
          <li>Diamonds of products are convolutions (Künneth), and products of curves are where interesting Hodge classes first appear.</li>
        </ul>
      </SummaryCard>
    </HodgePageLayout>
  );
}
