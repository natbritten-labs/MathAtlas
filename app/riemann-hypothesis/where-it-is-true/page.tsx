import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PrimePolynomials } from '@/components/Riemann/FiniteFields/PrimePolynomials';
import { EveryZeroOnItsCircle } from '@/components/Riemann/FiniteFields/EveryZeroOnItsCircle';
import { RandomMatricesProved } from '@/components/Riemann/FiniteFields/RandomMatricesProved';

export const metadata: Metadata = {
  title: 'Where the Hypothesis Is a Theorem | Riemann Hypothesis | MathAtlas',
  description:
    'Replace whole numbers by polynomials over a finite field and you reach the place where the Riemann hypothesis was proved first, about eighty years before the proof for the whole numbers in 2026. Sieve for prime polynomials, count points on thousands of curves and watch every zero of their zeta functions land on its circle, then see the eigenvalues of Frobenius behave like random matrices, as a theorem.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function WhereItIsTruePage() {
  return (
    <RiemannPageLayout slug="where-it-is-true">
      <PageHeader title="Where the Hypothesis Is a Theorem" theme="fuchsia">
        <p>
          Swap the whole numbers for polynomials whose coefficients are counted modulo a prime, and everything in this
          module has a twin: primes, a zeta function, a critical line, a hypothesis. This is where the hypothesis was
          proved first, by André Weil in the 1940s. For three quarters of a century that theorem was the strongest
          reason to believe the original, which was proved in November 2026, and its proof shows exactly which
          ingredients the whole numbers seemed to lack for all that time.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Prime Polynomials"
          theme="fuchsia"
          description={
            <p>
              Watch the sieve strike out every product and leave the prime polynomials standing, then compare the count
              with Gauss’s formula. Change p and the degree, and slide s towards 1 to see the sum and the product chase
              the same value.
            </p>
          }
        />
        <PrimePolynomials />
        <DeepDive title="Gauss’s Count and a Zeta Function with No Zeros" accentColor="fuchsia">
          <p>
            Polynomials with coefficients in F<sub>p</sub>, the whole numbers modulo a prime p, can be added, multiplied
            and divided with remainder, so they factor uniquely into polynomials that factor no further. Those are the
            primes of this world, and the size of a polynomial f of degree n is |f| = p<sup>n</sup>. Gauss counted the
            monic primes of each degree in notes written about 1797 and not published in his lifetime. The polynomial T
            <sup>p<sup>n</sup></sup> − T is the product of every monic prime whose degree divides n, each once. Comparing
            degrees gives p<sup>n</sup> = ∑<sub>d | n</sub> d · π(d), where π(d) is the number of monic primes of degree
            d, and Möbius inversion turns that into
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            π(n) = (1/n) ∑<sub>d | n</sub> μ(d) p<sup>n/d</sup> = p<sup>n</sup>/n − p<sup>n/2</sup>/n − … &nbsp; (the
            second term appears when n is even).
          </p>
          <p>
            Write x = p<sup>n</sup> for the size, so that n is the logarithm of x to base p. The count is x/n with an
            error of at most 2√x/n: the prime number theorem, with an error of the size the Riemann hypothesis gives
            for the whole numbers, and here it is an exact identity that the sieve confirms by brute force.
          </p>
          <p>
            The zeta function explains why. There are p<sup>n</sup> monic polynomials of degree n, each contributing
            p<sup>−ns</sup>, so the sum over all of them is a geometric series:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ζ(s) = ∑<sub>f monic</sub> |f|<sup>−s</sup> = ∑<sub>n ≥ 0</sub> p<sup>n</sup> p<sup>−ns</sup> = 1/(1 −
            p<sup>1 − s</sup>) = ∏<sub>P prime</sub> (1 − |P|<sup>−s</sup>)<sup>−1</sup>.
          </p>
          <p>
            It has a pole at s = 1 (and at the points 1 + 2πik/ln p above and below it) and no zeros at all. There are no
            waves to add to the main term, which is why the error is so small: for the line itself the hypothesis holds
            with nothing to check. In the variable u = p<sup>−s</sup> the function is 1/(1 − pu), a rational function, and
            that is the reason everything on this page is finite and exact where the classical theory needs limits.
          </p>
          <p>
            The analogy between number fields and fields of functions on a curve was set out by Richard Dedekind and
            Heinrich Weber in 1882. Emil Artin, in a thesis written in 1921 and published in 1924, defined zeta functions
            for curves over finite fields of the kind in the next demo, where zeros do appear, and conjectured the Riemann
            hypothesis for them. See also:{' '}
            <Link href="/langlands-program/the-rosetta-stone" className={LINK}>
              The Rosetta Stone
            </Link>{' '}
            in the Langlands Program, and{' '}
            <Link href="/riemann-hypothesis/eulers-product" className={LINK}>
              Euler’s Golden Key
            </Link>{' '}
            for the product over ordinary primes.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Every Zero on Its Circle"
          theme="fuchsia"
          description={
            <p>
              Press “Random curve” a few times and watch the roots land on the green circle every time, while the
              histogram underneath tests thousands of curves against the bound. Then drag the “Break it” slider to give
              the curve points it does not have, and see a zero leave the line.
            </p>
          }
        />
        <EveryZeroOnItsCircle />
        <DeepDive title="The Riemann Hypothesis for Curves" accentColor="fuchsia">
          <p>
            Let C be the curve y² = f(x) over F<sub>p</sub>, with f of degree 2g + 1 or 2g + 2 and no repeated root, and
            let N<sub>k</sub> be the number of its points with coordinates in the field with p<sup>k</sup> elements,
            points at infinity included. Its zeta function packs all these counts into one series, and it turns out to be
            a rational function of u = p<sup>−s</sup>:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            Z(u) = exp( ∑<sub>k ≥ 1</sub> N<sub>k</sub> u<sup>k</sup>/k ) = P(u) / ((1 − u)(1 − pu)), &nbsp; P(u) = ∏
            <sub>i = 1</sub>
            <sup>2g</sup> (1 − α<sub>i</sub>u), &nbsp; N<sub>k</sub> = p<sup>k</sup> + 1 − ∑ α<sub>i</sub>
            <sup>k</sup>.
          </p>
          <p>
            P has integer coefficients and degree 2g, where g is the genus, and a functional equation pairs each α with
            p/α. So the first g counts determine P, and P determines every later count: the tests for this page predict
            N<sub>3</sub> and N<sub>4</sub> from P and then confirm them by counting over fields built explicitly. The
            Riemann hypothesis for C says that every α<sub>i</sub> has absolute value √p. Then every root of P has
            absolute value p<sup>−½</sup>, which in the variable s is real part ½, and
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            |N<sub>k</sub> − (p<sup>k</sup> + 1)| ≤ 2g · p<sup>k/2</sup>.
          </p>
          <p>
            This is the Hasse–Weil bound: the number of points is p<sup>k</sup> + 1 with an error of square-root size, the
            same shape as the error in counting primes that the hypothesis for ζ gives. A zero off the line would be a
            curve with too many or too few points over some field. See also:{' '}
            <Link href="/riemann-hypothesis/what-the-hypothesis-says" className={LINK}>
              What the Hypothesis Says
            </Link>
            .
          </p>
          <p>
            Helmut Hasse proved the case of genus 1 in papers of 1933 to 1936. André Weil announced a proof for every
            curve in 1940, in a note written while he was in prison in Rouen, and published full proofs in 1948. In 1949 he conjectured the same three things for varieties of every dimension: the zeta function is
            rational (proved by Bernard Dwork in 1960), it satisfies a functional equation (Alexander Grothendieck, 1965),
            and its zeros and poles lie on prescribed circles (Pierre Deligne, 1974). Sergei Stepanov found an elementary
            proof for curves in 1969, which Enrico Bombieri simplified and completed in 1973. What the browser does here
            is a check in double precision on particular curves; the theorem covers them all. See also:{' '}
            <Link href="/algebraic-geometry" className={LINK}>
              Algebraic Geometry
            </Link>{' '}
            and{' '}
            <Link href="/langlands-program/curves-over-finite-fields" className={LINK}>
              Curves over Finite Fields
            </Link>{' '}
            in the Langlands Program.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Random Matrices, Proved"
          theme="fuchsia"
          description={
            <p>
              Press Play and watch the amber histogram of eigenangles settle onto the sky-blue curve for random matrices
              as p grows, then switch to genus 2, where the curve has two humps. The table at the bottom lists what the
              proof uses and what was missing over the whole numbers for a century.
            </p>
          }
        />
        <RandomMatricesProved />
        <DeepDive title="The Operator Exists" accentColor="fuchsia">
          <p>
            Hilbert and Pólya are said to have suggested that the zeros of ζ might be the eigenvalues of some operator.
            For a curve over F<sub>p</sub> that is a theorem. The Frobenius map sends a point (x, y) to (x<sup>p</sup>,
            y<sup>p</sup>); the points it fixes are exactly those with coordinates in F<sub>p</sub>, and the points fixed
            by its k-th power are those counted by N<sub>k</sub>. Frobenius acts linearly on a space of dimension 2g
            attached to the curve, its first cohomology, and the numbers α<sub>i</sub> are its eigenvalues. Divided by
            √p, the matrix is unitary and symplectic: an element of the compact group USp(2g), defined up to conjugacy.
          </p>
          <p>
            Weil’s proof, in one paragraph. On the surface C × C draw the graph of Frobenius and the diagonal; they meet
            in the fixed points, so N<sub>1</sub> is an intersection number, and likewise N<sub>k</sub> for the graph of
            the k-th power. The intersection form on curves drawn on a surface obeys a positivity law, the Hodge index
            theorem, known in this setting as Castelnuovo’s inequality, and applied to combinations of these graphs it
            gives |N<sub>k</sub> − (p<sup>k</sup> + 1)| ≤ 2g · p<sup>k/2</sup> for every k, which forces every eigenvalue
            onto the circle. Grothendieck’s standard conjectures were meant to carry the same positivity to higher
            dimensions; they remain conjectures, and Deligne’s proof of 1974 went another way.
          </p>
          <p>
            In “Random Matrices, Frobenius Eigenvalues, and Monodromy” (1999) Nicholas Katz and Peter Sarnak proved that
            as p grows, the Frobenius classes of the curves of genus g over F<sub>p</sub> become equidistributed in
            USp(2g) with respect to its natural measure, a consequence of Deligne’s theorem. Bryan Birch had proved the
            case of the family y² = x³ + ax + b in 1968. So for families of curves the random-matrix statistics of zeros
            are proved, where for ζ they are still an observation (See also:{' '}
            <Link href="/riemann-hypothesis/a-spectrum-without-an-operator" className={LINK}>
              A Spectrum Without an Operator
            </Link>
            ). Katz and Sarnak’s philosophy is that every natural family of L-functions has a symmetry type, unitary,
            symplectic or orthogonal, visible in the zeros nearest the centre. Note the difference from the Sato–Tate
            law, which fixes one curve over the rationals and varies the prime; here the prime is fixed and the curve
            varies. See also:{' '}
            <Link href="/langlands-program/sato-tate" className={LINK}>
              Sato–Tate
            </Link>{' '}
            in the Langlands Program.
          </p>
          <p>
            For a century, every attempt to transplant this proof to the whole numbers was a programme and not a
            proof: Christopher Deninger’s conjectural cohomology theory, Alain Connes’s trace formula on a noncommutative
            space, and the “arithmetic site” of Connes and Caterina Consani each proposed a candidate for the missing
            space or the missing surface. The hypothesis for ζ was proved in November 2026 by a machine-checked proof.
            Its author, Levent Alpöge, describes the argument as a descendant of Stepanov’s elementary proof for
            curves, with chains of theta lifts playing the part that multiplicity plays there. Written accounts by other mathematicians have appeared since, none of them
            refereed, and this lesson does not try to say how the argument supplies what the table in the demo lists as
            missing. See also:{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              What Is Actually Known
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            Polynomials over a finite field have primes, a zeta function and a prime number theorem whose error is exactly
            of square-root size, by a formula of Gauss.
          </li>
          <li>
            For a curve over a finite field the hypothesis says every root of P(u) lies on the circle |u| = 1/√p, which
            bounds the number of points; Hasse proved it for genus 1 and Weil for every curve.
          </li>
          <li>
            The zeros there are eigenvalues of a known operator, Frobenius, and over families of curves they are
            distributed like eigenvalues of random symplectic matrices: a theorem of Katz and Sarnak.
          </li>
          <li>
            The proof needs a curve, a Frobenius map, a space for it to act on and a positivity law; for a century
            none of the four had a known counterpart for the whole numbers. The hypothesis for ζ was proved in
            November 2026, by an argument its author traces to Stepanov’s proof for curves.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
