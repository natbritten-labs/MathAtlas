import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HodgePageLayout } from '@/components/Hodge/HodgePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CurvesOnASurface } from '@/components/Hodge/Cycles/CurvesOnASurface';
import { WhyBalanced } from '@/components/Hodge/Cycles/WhyBalanced';
import { TheConjectureStated } from '@/components/Hodge/Cycles/TheConjectureStated';

export const metadata: Metadata = {
  title: 'Cycles Cut Out by Equations | Hodge Conjecture | MathAtlas',
  description:
    'Curves inside a surface trace classes of their own, and those classes are always of the balanced type (p, p). Count where curves on E × E meet, integrate a holomorphic form over complex curves and real tori, and see exactly where the Hodge conjecture is known and where it is open.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function AlgebraicCyclesPage() {
  return (
    <HodgePageLayout slug="algebraic-cycles">
      <PageHeader title="Cycles Cut Out by Equations" theme="cyan">
        <p>
          A curve drawn by equations inside a surface, or any subvariety inside a variety, is itself a cycle and traces a class. Such
          classes are always of the balanced type (p, p): this direction is a theorem. The Hodge conjecture is the converse.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Curves on a Surface"
          theme="cyan"
          description={
            <p>
              Choose two curves on E × E and count the points where they meet against the formula, then drag τ and watch the points
              move while their number stays put. Build the intersection matrix of up to four curves and read off its signs.
            </p>
          }
        />
        <CurvesOnASurface />
        <DeepDive title="Intersection numbers, the Néron–Severi lattice and the Hodge index theorem" accentColor="cyan">
          <p>
            <strong>Curves meet in points, and the count is a class invariant.</strong> Two different curves on a smooth projective
            surface meet in finitely many points. Counted with multiplicity, their number C·D depends only on the classes of C and D in
            H<sup>2</sup>: it is the cup product of the two classes evaluated on the surface, the same number as the wedge of the
            classes in the first demo’s table. That is why it can be defined for a curve and itself: move C to a curve with the same
            class and count. On E × E a translate of an elliptic curve misses it, so every curve in the demo has C² = 0, as the
            adjunction formula C² = 2g − 2 predicts for a curve of genus 1 on a surface whose canonical class is zero.
          </p>
          <p>
            <strong>Graphs of multiplication maps.</strong> Γ<sub>m</sub> and Γ<sub>n</sub> meet where mz = nz, that is where (m − n)z
            lies in the lattice. Those are the points (j + kτ)/(m − n) for j, k = 0, …, |m − n| − 1, so Γ<sub>m</sub>·Γ<sub>n</sub> = (m
            − n)². In the same way F<sub>1</sub>·Γ<sub>n</sub> = n² (the solutions of nz = 0) and F<sub>2</sub>·Γ<sub>n</sub> = 1. Every
            curve here is the kernel of a map (z, w) ↦ pz + qw, and the demo computes the general rule |p<sub>1</sub>q<sub>2</sub> −
            p<sub>2</sub>q<sub>1</sub>|², the degree of the map whose kernel the two curves share, beside its own point count. Bézout’s
            theorem is the same idea for curves in the plane; see also{' '}
            <Link href="/algebraic-geometry/bezouts-theorem" className={LINK}>
              Bézout’s Theorem
            </Link>{' '}
            in Algebraic Geometry.
          </p>
          <p>
            <strong>The lattice of curve classes.</strong> The classes of F<sub>1</sub>, F<sub>2</sub> and the diagonal Δ are
            independent, and for a general τ they span all the curve classes up to rational multiples: for example [Γ<sub>n</sub>] =
            (1 − n)[F<sub>1</sub>] + (n² − n)[F<sub>2</sub>] + n[Δ]. These classes form the Néron–Severi lattice. When E has complex
            multiplication, as at τ = i where z ↦ iz maps the lattice to itself, the graph Γ<sub>i</sub> adds a fourth independent
            class, and the rank jumps from 3 to 4. The next lesson,{' '}
            <Link href="/hodge-conjecture/the-lefschetz-theorem" className={LINK}>
              The Case Lefschetz Proved
            </Link>
            , counts these classes as the lattice moves. For another surface whose curves account for all of H<sup>1,1</sup>: the 27
            lines on a smooth cubic surface span its whole H<sup>2</sup>, of rank 7, all of type (1, 1), so the cubic surface satisfies
            the conjecture in plain sight (see{' '}
            <Link href="/algebraic-geometry/27-lines" className={LINK}>
              The 27 Lines
            </Link>
            ).
          </p>
          <p>
            <strong>The Hodge index theorem.</strong> Hodge proved in 1937 that on a smooth projective surface the intersection form on
            curve classes has exactly one positive direction: for an ample class h, h² &gt; 0, and every class orthogonal to h has
            negative square or is numerically zero. That is the “one plus sign” in the demo, whichever curves are chosen (as long as two
            of them meet). For F<sub>1</sub>, F<sub>2</sub>, Δ the matrix has eigenvalues 2, −1, −1.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why Algebraic Classes Are Balanced"
          theme="cyan"
          description={
            <p>
              Integrate dz₁ ∧ dz₂ over a complex curve, then over a real torus spanned by two lattice vectors, and compare the
              quadrature with the exact determinant. Bend the surface, or sum the triangles one by one, and watch what the total does.
            </p>
          }
        />
        <WhyBalanced />
        <DeepDive title="Forms of the wrong type restrict to zero" accentColor="cyan">
          <p>
            <strong>The computation.</strong> On E × E with coordinates z<sub>1</sub>, z<sub>2</sub>, take lattice vectors U = (U
            <sub>1</sub>, U<sub>2</sub>) and V = (V<sub>1</sub>, V<sub>2</sub>) in Λ² ⊂ ℂ². The map (s, t) ↦ sU + tV from the unit square
            closes up into a torus in E × E. Pulling back, dz<sub>1</sub> = U<sub>1</sub> ds + V<sub>1</sub> dt and dz<sub>2</sub> = U
            <sub>2</sub> ds + V<sub>2</sub> dt, so dz<sub>1</sub> ∧ dz<sub>2</sub> = (U<sub>1</sub>V<sub>2</sub> − U<sub>2</sub>V
            <sub>1</sub>) ds ∧ dt, and the integral over the torus is the determinant U<sub>1</sub>V<sub>2</sub> − U<sub>2</sub>V
            <sub>1</sub>. Writing U and V in lattice coordinates (x<sub>1</sub>, y<sub>1</sub>, x<sub>2</sub>, y<sub>2</sub>), the same
            number is p<sub>13</sub> + τ(p<sub>14</sub> + p<sub>23</sub>) + τ²p<sub>24</sub>, where p<sub>ij</sub> are the coordinates
            of the class U ∧ V. For the real parts U = (1, 0), V = (0, 1) it is 1, for every τ.
          </p>
          <p>
            <strong>Why a complex curve gives zero.</strong> On a complex curve C the two vectors are complex multiples of each other (V
            = τU for the graph of z ↦ nz), so the determinant vanishes. More intrinsically, the restriction of dz<sub>1</sub> ∧ dz
            <sub>2</sub> to C is a form of type (2, 0) on a space of complex dimension 1, and there are no nonzero (2, 0)-forms in
            dimension 1: at each point it eats two tangent vectors that are complex multiples of one vector. So the integral is zero
            point by point, which is what the demo’s uniformly faint triangles show. The integral depends only on the class, because
            the form is closed: bending the surface makes single triangles nonzero, but their sum stays put.
          </p>
          <p>
            <strong>The easy direction, in general.</strong> On a smooth projective variety X of dimension n, a subvariety Z of
            codimension p has complex dimension n − p. A form of type (a, b) with a + b = 2(n − p) restricts to zero on Z unless a = b
            = n − p, because Z has only n − p holomorphic directions. So the class [Z] in H<sup>2p</sup> pairs to zero with every form
            except those of type (n − p, n − p), and that says exactly that [Z] is of type (p, p). It is rational (even integral)
            because Z is a genuine cycle. Extending by linearity gives the cycle class map from rational combinations of subvarieties to
            rational classes of type (p, p). Its image is the algebraic classes, and the Hodge conjecture asks whether it is onto.
          </p>
          <p>
            <strong>What the demo shows, and what it does not.</strong> On E × E, an integral class is of type (1, 1) exactly when dz
            <sub>1</sub> ∧ dz<sub>2</sub> integrates to 0 over it (the (0, 2) condition is its complex conjugate). A real torus with a
            nonzero integral can therefore never be a combination of curves. The converse, that every class with integral 0 comes from
            curves, is the Lefschetz (1,1) theorem for this surface, the subject of the next lesson; the demo computes the ingredient,
            not the theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Conjecture, Stated"
          theme="cyan"
          description={
            <p>
              Click a cell to see the statement for varieties of that dimension and codimension, and why it is known or open. Click the
              pieces of the one-line statement, and switch on the special families to see what is known inside the open cells.
            </p>
          }
        />
        <TheConjectureStated />
        <DeepDive title="The precise statement and the cycle class map" accentColor="cyan">
          <p>
            <strong>Cycles and their classes.</strong> Let X be a smooth projective complex variety of dimension n. An algebraic cycle
            of codimension p is a finite formal sum Σ q<sub>i</sub>Z<sub>i</sub> of irreducible closed subvarieties Z<sub>i</sub> of
            codimension p, here with rational coefficients q<sub>i</sub>. Each Z<sub>i</sub> has a fundamental class in H<sup>2p</sup>(X,
            ℚ), even when it is singular, and these combine to the cycle class map cl: CH<sup>p</sup>(X)<sub>ℚ</sub> → H<sup>2p</sup>(X,
            ℚ), where CH<sup>p</sup>(X) is the group of cycles up to rational equivalence (the Chow group). By the second demo’s argument
            its image lies in Hdg<sup>p</sup>(X) = H<sup>2p</sup>(X, ℚ) ∩ H<sup>p,p</sup>, the rational classes of type (p, p), called
            Hodge classes.
          </p>
          <p>
            <strong>The conjecture.</strong> The map cl: CH<sup>p</sup>(X)<sub>ℚ</sub> → Hdg<sup>p</sup>(X) is onto for every p: every
            Hodge class is a rational combination of classes of subvarieties. Rational coefficients matter twice over. Negative
            coefficients are allowed, so a class need not be traced by one shape; and only rational multiples are asked for, because
            the version with integer coefficients that Hodge first stated is false (Atiyah and Hirzebruch, 1962). Both points are taken
            up in{' '}
            <Link href="/hodge-conjecture/why-integers-fail" className={LINK}>
              Why Integers Are Not Enough
            </Link>
            .
          </p>
          <p>
            <strong>What is known for every variety.</strong> p = 0 and p = n are trivial. p = 1 is the Lefschetz (1,1) theorem (1924;
            Kodaira and Spencer gave the sheaf-theoretic proof in 1953). For p = n − 1, the hard Lefschetz theorem gives an isomorphism
            H<sup>2</sup> → H<sup>2n−2</sup>, cup product with the (n − 2)-th power of a hyperplane class, which preserves rational
            classes and types and sends divisors to curves; so curves follow from divisors. For n ≤ 3 every p is one of 0, 1, n − 1, n,
            so the conjecture holds for every variety of dimension at most 3. The first open case is p = 2 on fourfolds.
          </p>
          <p>
            <strong>History.</strong> Hodge stated the problem in his address to the International Congress of Mathematicians in
            Cambridge, Massachusetts, in 1950, the culmination of his theory of harmonic integrals. In 2000 the Clay Mathematics
            Institute made it one of its seven Millennium Prize problems. It remains open; the last lesson,{' '}
            <Link href="/hodge-conjecture/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            , sorts recent progress from recent claims.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Curves on a surface meet in a number of points that depends only on their classes: Γ<sub>m</sub>·Γ<sub>n</sub> = (m − n)².</li>
          <li>The intersection form on curve classes has exactly one positive direction, the Hodge index theorem.</li>
          <li>Holomorphic forms of the wrong type vanish on complex subvarieties, so every algebraic class is of type (p, p).</li>
          <li>The Hodge conjecture is the converse; it is known for p = 0, 1, n − 1, n and open from fourfolds on.</li>
        </ul>
      </SummaryCard>
    </HodgePageLayout>
  );
}
