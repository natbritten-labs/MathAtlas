import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { NumbersAndPolynomials } from '@/components/Langlands/Rosetta/NumbersAndPolynomials';
import { ZerosOnTheLine } from '@/components/Langlands/Rosetta/ZerosOnTheLine';
import { ThreeColumns } from '@/components/Langlands/Rosetta/ThreeColumns';

export const metadata: Metadata = {
  title: 'The Rosetta Stone | The Langlands Program | MathAtlas',
  description:
    'André Weil’s three columns: whole numbers, polynomials over finite fields, and Riemann surfaces. Factorise in two worlds at once, check a Riemann hypothesis by counting points, and carry a vector around a loop to see what the geometric Langlands correspondence is about.',
};

export default function TheRosettaStonePage() {
  return (
    <LanglandsPageLayout slug="the-rosetta-stone">
      <PageHeader title="The Rosetta Stone" theme="violet">
        <p>
          In 1940, in a military prison in Rouen, André Weil wrote his sister a letter about a stone with three
          languages on it. One column is number theory. One is the geometry of surfaces. In between is a middle
          language, polynomials over finite fields, in which everything said in the first column can be said again, and
          often proved. The Langlands program has been translated into all three.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Numbers and Polynomials"
          theme="violet"
          description={
            <p>
              Tap a number on the left and a polynomial on the right and watch both break into primes. Then switch to
              the second and third views to count the primes of each world and compare their zeta functions.
            </p>
          }
        />
        <NumbersAndPolynomials />
        <DeepDive title="The Dictionary Between Numbers and Functions" accentColor="violet">
          <p>
            The whole numbers Z and the polynomials F<sub>p</sub>[t] with coefficients modulo a prime behave alike.
            Both have division with remainder, so both have Euclid’s algorithm and unique factorisation into primes,
            which for polynomials are the irreducible ones. The size of a polynomial f of degree n is defined to be
            |f| = q<sup>n</sup>, the number of remainders on division by f, just as |n| is the number of remainders on
            division by n.
          </p>
          <p>
            Gauss found the exact number of irreducible polynomials of degree n with leading coefficient 1 over the
            field with q elements: (1/n) Σ μ(d) q<sup>n/d</sup>, summed over the divisors d of n, where μ is the Möbius
            function. Writing x = q<sup>n</sup>, the main term is x / log<sub>q</sub> x, the shape of the prime number
            theorem, and the error is at most about √x / n. For whole numbers an error of about that size is what the Riemann
            hypothesis gives, a theorem only since November 2026. For polynomials it is an exercise.
          </p>
          <p>
            The zeta function of F<sub>q</sub>[t] is the sum of |f|<sup>−s</sup> over all polynomials f with leading
            coefficient 1. It is a geometric series, equal to 1 / (1 − q<sup>1−s</sup>), and it has no zeros at all.
            Like Riemann’s zeta function it is also an Euler product, one factor for each prime, which is how the third
            view computes it a second time.
          </p>
          <p>
            The analogy between number fields and function fields of curves over finite fields goes back to Dedekind
            and Weber in 1882, and was developed by Emil Artin, F. K. Schmidt and Hasse in the 1920s and 30s. Its
            dictionary: a prime number corresponds to an irreducible polynomial, which is a point of the line over F
            <sub>q</sub>; the “prime at infinity” corresponds to the point at infinity; the field Q corresponds to the
            field F<sub>q</sub>(t) of rational functions; and a finite extension of Q corresponds to the function
            field of another curve covering the line.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Riemann Hypothesis You Can Check"
          theme="violet"
          description={
            <p>
              Pick a curve and a prime: the demo counts the curve’s points, builds its zeta function and plots the
              zeros. Change the coefficients and the prime as much as you like and try to push a zero off the dashed
              line.
            </p>
          }
        />
        <ZerosOnTheLine />
        <DeepDive title="Weil’s Theorem, and Why the Middle Column Is Easier" accentColor="violet">
          <p>
            A curve C over F<sub>p</sub> has a zeta function Z(T) = exp(Σ N<sub>k</sub>T<sup>k</sup>/k), where N
            <sub>k</sub> is its number of points over the field with p<sup>k</sup> elements. It is a rational function,
            P(T) / ((1 − T)(1 − pT)), where P has whole-number coefficients and degree 2g for a curve of genus g. The{' '}
            <em>Riemann hypothesis for curves</em> says that every root of P has absolute value p<sup>−1/2</sup>.
            Putting T = p<sup>−s</sup>, that places every zero of the zeta function on the line Re s = ½.
          </p>
          <p>
            The demo uses curves y² = f(x) with f of degree 3 (genus 1) or degree 5 (genus 2). Such a curve has exactly
            one point at infinity, so its number of points is 1 plus, for each x in the field, the number of square
            roots of f(x). In genus 1, P(T) = 1 − a<sub>p</sub>T + pT² with a<sub>p</sub> = p + 1 − N<sub>1</sub>. In
            genus 2, P(T) = 1 + c<sub>1</sub>T + c<sub>2</sub>T² + pc<sub>1</sub>T³ + p²T⁴, with c<sub>1</sub> = N
            <sub>1</sub> − p − 1 and c<sub>2</sub> = (N<sub>2</sub> − p² − 1 + c<sub>1</sub>²)/2, so two counts
            determine everything. The demo then solves P(T) = 0 numerically without assuming where the roots are.
          </p>
          <p>
            Hasse proved the genus 1 case in the 1930s. Weil proved it for every curve in the 1940s (he announced it in
            1940–41 and published full proofs in 1948), and in 1949 conjectured the analogous statements for varieties
            of every dimension. Deligne proved those in 1974. This is a theorem, so the demo cannot fail; what it
            offers is the experience of trying. See also{' '}
            <Link href="/langlands-program/curves-over-finite-fields" className="underline underline-offset-2">
              Counting Points on Curves
            </Link>
            .
          </p>
          <p>
            What makes the middle column easier is geometry. There is an actual curve, the Frobenius map acts on it,
            and the zeros are eigenvalues of Frobenius on its cohomology: the same Frobenius whose traces are the a
            <sub>p</sub> throughout this module. Number fields have no known analogue of that geometric picture, which
            is one way to say why the Riemann hypothesis itself was hard. For Riemann’s zeta function the statement
            stayed open, supported by extensive computation, until a machine-checked proof in November 2026.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three Columns"
          theme="violet"
          description={
            <p>
              Step through the rows of the stone and read each idea in three languages. At rows 4 to 6, drag a loop
              around the punctures, or tap the loop buttons, and watch a matrix build up.
            </p>
          }
        />
        <ThreeColumns />
        <DeepDive title="Weil’s Letter and the Geometric Langlands Correspondence" accentColor="violet">
          <p>
            Weil’s letter to his sister, the philosopher Simone Weil, is dated 26 March 1940 and was written from
            Bonne-Nouvelle prison in Rouen. The table above is a modern version of his stone, with rows he could not
            have written: the Langlands program began more than a quarter of a century later.
          </p>
          <p>
            In the third column there are no primes to count and no L-functions. Functions are replaced by sheaves,
            and the correspondence becomes an equivalence of categories, formulated by Beilinson and Drinfeld in the
            1990s and made precise by Arinkin and Gaitsgory in 2015. In 2006 Kapustin and Witten related it to
            electric–magnetic duality in a four-dimensional quantum field theory. The matrices in the toy are a
            genuine local system on the sphere with three punctures: up to conjugation and sign conventions, they are
            the monodromy of the Legendre family of elliptic curves y² = x(x − 1)(x − λ) around λ = 0, 1 and ∞.
          </p>
          <p>
            It matters to be exact about the 2024 theorem. Gaitsgory and Raskin, with Arinkin, Beraldo, Campbell, Chen,
            Faergeman, Lin and Rozenblyum, proved the geometric Langlands conjecture in the third column: in the de
            Rham setting over a field of characteristic zero, in the unramified case, where the local systems have no
            punctures at all. It does not prove the Langlands conjectures for number fields. In the middle column the
            correspondence for GL<sub>n</sub> is a theorem of Drinfeld (for GL<sub>2</sub>) and Laurent Lafforgue, and
            Vincent Lafforgue constructed the direction from automorphic to Galois for every reductive group.
          </p>
          <p>
            Ideas now flow back from right to left. In 2021 Fargues and Scholze recast the local Langlands
            correspondence for p-adic fields as geometric Langlands on a curve, the Fargues–Fontaine curve. See also{' '}
            <Link href="/langlands-program/the-frontier" className="underline underline-offset-2">
              The Frontier
            </Link>{' '}
            for what is known and open in the first column.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Polynomials over a finite field factor uniquely into primes, and their primes can be counted exactly.</li>
          <li>For a curve over a finite field the Riemann hypothesis is a theorem, and a computer can watch it hold.</li>
          <li>A prime, a point of a curve and a point of a surface play the same part; Frobenius becomes a loop.</li>
          <li>The geometric Langlands conjecture, proved in 2024, lives in the third column, not the first.</li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
