import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HodgePageLayout } from '@/components/Hodge/HodgePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EquationsMakeShapes } from '@/components/Hodge/Question/EquationsMakeShapes';
import { ClosedLinesOnATorus } from '@/components/Hodge/Question/ClosedLinesOnATorus';
import { TheStatement } from '@/components/Hodge/Question/TheStatement';

export const metadata: Metadata = {
  title: 'Shapes Made of Equations | Hodge Conjecture | MathAtlas',
  description:
    'Polynomial equations cut out curves and surfaces with holes. Watch a curve’s real picture change while its complex shape stays fixed, find which classes on a torus are traced by straight closed lines, and take the Hodge conjecture apart piece by piece.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheQuestionPage() {
  return (
    <HodgePageLayout slug="the-question">
      <PageHeader title="Shapes Made of Equations" theme="cyan">
        <p>
          Polynomial equations cut out shapes: curves, surfaces and their higher-dimensional cousins, which mathematicians call
          varieties. These shapes have holes, and some holes are traced out by smaller shapes cut out by equations. The Hodge
          conjecture predicts exactly which ones. This lesson lays out the question; the rest of the module builds each piece.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Equations Make Shapes"
          theme="cyan"
          description={
            <p>
              Pick a degree and move the sliders: the real curve grows and loses ovals, splits into branches or vanishes, while the
              complex surface beside it keeps the same number of holes. Try the singular values to see where that fails.
            </p>
          }
        />
        <EquationsMakeShapes />
        <DeepDive title="Why a curve is a surface, and how many holes it has" accentColor="cyan">
          <p>
            <strong>One complex dimension is two real ones.</strong> A polynomial f(x, y) with x and y allowed to be complex
            numbers cuts out a set in ℂ², which has four real dimensions. One equation removes one complex dimension, so the
            solutions form something of complex dimension 1: near each smooth point it looks like a piece of ℂ, which is a piece
            of a real plane. A complex curve is a real surface. The real points, the ones with x and y both real, are a thin slice
            of it, and that slice can change completely while the surface does not.
          </p>
          <p>
            <strong>Points at infinity.</strong> A line or a hyperbola runs off to infinity. Projective space ℙ² adds a point at
            infinity for each direction, so that any two lines meet and every curve becomes closed and bounded (compact). Write
            the curve with three coordinates [x : y : z], making every term have degree d, and the points with z = 0 are the
            points at infinity. A hyperbola picks up two of them, which join its two branches into one loop; the complex conic is
            then a sphere, the same as an ellipse’s.
          </p>
          <p>
            <strong>The genus formula.</strong> A smooth curve of degree d in ℙ² is a surface with g = (d − 1)(d − 2)/2 holes,
            a formula going back to Plücker. One way to see it: project the curve to a line, which covers the line d times with
            d(d − 1) branch points, and Riemann–Hurwitz gives 2 − 2g = 2d − d(d − 1). Another is the adjunction formula. So lines
            and conics are spheres, cubics are doughnuts (genus 1), quartics have 3 holes and quintics 6. A singular curve (with a
            crossing, a cusp or an isolated point) is pinched, and the formula overcounts.
          </p>
          <p>
            <strong>Riemann surfaces and varieties.</strong> Bernhard Riemann introduced these surfaces in his thesis of 1851 and
            his work on abelian functions of 1857, which is why a complex curve seen as a surface is called a Riemann surface. In
            general a variety is the set of common zeros of some polynomials; a smooth projective one of complex dimension n is a
            closed real shape of dimension 2n. See also{' '}
            <Link href="/beautiful-varieties/curves-are-doughnuts" className={LINK}>
              Curves Are Doughnuts
            </Link>{' '}
            for a cubic curve becoming a torus, and the{' '}
            <Link href="/algebraic-geometry" className={LINK}>
              Algebraic Geometry
            </Link>{' '}
            module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Closed Lines on a Torus"
          theme="cyan"
          description={
            <p>
              Drag the arrow’s tip to choose a direction (p, q) and watch the straight line close up into a loop on the doughnut.
              Then switch to an irrational slope and play: the line never closes, and fills the square instead.
            </p>
          }
        />
        <ClosedLinesOnATorus />
        <DeepDive title="Classes of loops, straight lines and Kronecker’s theorem" accentColor="cyan">
          <p>
            <strong>Classes of loops.</strong> Two loops on a surface are in the same class (homologous) when one can be moved or
            reassembled into the other. On a torus a loop’s class is recorded by two whole numbers: how many times it goes round
            one way, p, and how many round the other, q. The classes form the lattice ℤ², the first homology group. Every pair
            (p, q) occurs, and the class (2, 4) is twice the class (1, 2).
          </p>
          <p>
            <strong>Straight lines.</strong> On the flat square torus the straightest curves are straight lines, folded back into
            the square. A line in direction (p, q) with p and q whole numbers with no common factor reaches a copy of its start
            after length √(p² + q²), crossing the vertical side p times and the horizontal side q times; it is a closed loop in
            the class (p, q), and the shortest one in that class. So here every class has a best representative of a very
            particular kind.
          </p>
          <p>
            <strong>Kronecker’s theorem.</strong> If the slope is irrational the line never returns to its start, and Leopold
            Kronecker proved (1884) that it comes arbitrarily close to every point of the square: it is dense. How close it comes
            to closing within a given length is controlled by the continued fraction of the slope. Its convergents p/q are the
            best rational approximations, and the near-returns happen at the copies (q, p). The golden ratio, whose continued
            fraction is all ones, is the slope that stays furthest from closing; π − 3 nearly closes at 16/113, because the next
            term of its continued fraction is 292.
          </p>
          <p>
            <strong>Only an analogy.</strong> This torus is a flat surface glued from a square, not a shape cut out by equations,
            and straight lines are not algebraic curves. The demo is a first taste of the kind of question the Hodge conjecture
            asks, which classes have representatives of a special kind, and not a case of it. See also the{' '}
            <Link href="/algebraic-topology" className={LINK}>
              Algebraic Topology
            </Link>{' '}
            module for homology.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Statement, Piece by Piece"
          theme="cyan"
          description={
            <p>
              Click each box for what it means and where the module builds it, then switch the variety and the value of p to
              watch the numbers change. The question is whether the gold region equals the fuchsia one.
            </p>
          }
        />
        <TheStatement />
        <DeepDive title="The precise statement, and its history" accentColor="cyan">
          <p>
            <strong>The statement.</strong> Let X be a smooth complex projective variety. For each p, every class in
            H<sup>2p</sup>(X, ℚ) ∩ H<sup>p,p</sup> (a rational cohomology class whose harmonic representative is of type (p, p))
            is a rational linear combination of the classes of algebraic subvarieties of X of codimension p. The reverse inclusion
            is a theorem: the class of a subvariety is always of type (p, p), because along a complex subvariety of dimension
            n − p a form of any other type integrates to zero. The conjecture is that nothing else is.
          </p>
          <p>
            <strong>Why each word is there.</strong> Projective (cut out inside projective space, so closed and bounded) matters:
            for general compact complex shapes that are not projective the analogous statement fails. Rational matters too: with
            integer coefficients the statement is false, as Atiyah and Hirzebruch found. Both are the subject of{' '}
            <Link href="/hodge-conjecture/why-integers-fail" className={LINK}>
              Why Integers Are Not Enough
            </Link>
            . The case p = 1 was proved by Solomon Lefschetz in 1924, before the conjecture was stated; the hard Lefschetz theorem
            then gives p = n − 1, so the conjecture holds for every variety of dimension at most 3.
          </p>
          <p>
            <strong>History.</strong> W. V. D. Hodge (1903–1975) built the theory of harmonic forms the conjecture is stated in,
            in his 1941 book <em>The Theory and Applications of Harmonic Integrals</em>, and posed the question in his address to
            the International Congress of Mathematicians in Cambridge, Massachusetts, in 1950. The Clay Mathematics Institute
            announced its seven Millennium Prize problems in Paris on 24 May 2000, with a prize of one million US dollars for
            each; the official description of the Hodge conjecture was written by Pierre Deligne. It remains open. See also{' '}
            <Link href="/riemann-hypothesis" className={LINK}>
              Riemann Hypothesis
            </Link>
            , another of the seven.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>A complex curve is a real surface, and a smooth plane curve of degree d has (d − 1)(d − 2)/2 holes.</li>
          <li>The real picture of a curve changes with its coefficients; the complex shape and its holes do not.</li>
          <li>Every class on a flat torus has a straight closed line, but most directions give no closed line at all.</li>
          <li>The conjecture: on a smooth projective variety every rational class of type (p, p) is algebraic. It is open.</li>
        </ul>
      </SummaryCard>
    </HodgePageLayout>
  );
}
