import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CharactersAndTheirZeros } from '@/components/Riemann/Family/CharactersAndTheirZeros';
import { ThePrimeRace } from '@/components/Riemann/Family/ThePrimeRace';
import { TheImpostor } from '@/components/Riemann/Family/TheImpostor';

export const metadata: Metadata = {
  title: 'A Family of Zeta Functions | Riemann Hypothesis | MathAtlas',
  description:
    'Zeta is the first of a family. Build Dirichlet’s L-functions from their characters and find their zeros in your browser, race the primes ending in 3 against those ending in 1 and predict the race from zeros, then meet a function with the same symmetry whose zeros leave the critical line.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheFamilyPage() {
  return (
    <RiemannPageLayout slug="the-family">
      <PageHeader title="A Family of Zeta Functions" theme="fuchsia">
        <p>
          Zeta is the first member of a large family. Each relative has its own Euler product, its own mirror symmetry
          and its own critical line, and for each one the same hypothesis is asked. For ζ it was proved in November
          2026. For the relatives in this lesson, Dirichlet’s L-functions, it is called the generalised Riemann
          hypothesis, and the same Lean library proves it. For the wider family of automorphic L-functions it is
          open. The family explains things
          zeta alone cannot, such as why primes of the form 4k + 3 keep ahead of primes of the form 4k + 1, and one
          near-relative shows what goes wrong without an Euler product.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Characters and Their Zeros"
          theme="fuchsia"
          description={
            <p>
              Pick a modulus and tap a row of the table to choose a character, then watch its sum and its product over
              primes close in on one value. Try modulus 4 for Leibniz’s series, and compare the zeros of a real and a
              complex character in the strip at the bottom.
            </p>
          }
        />
        <CharactersAndTheirZeros />
        <DeepDive title="Dirichlet’s L-Functions and the Generalised Hypothesis" accentColor="fuchsia">
          <p>
            A Dirichlet character modulo q is a function χ on the whole numbers that repeats with period q, is zero
            exactly at the numbers sharing a factor with q, and respects multiplication: χ(mn) = χ(m)χ(n). There are
            φ(q) of them, and their values are roots of unity. Because χ is multiplicative, its Dirichlet series is also
            a product over primes,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            L(s, χ) = ∑<sub>n ≥ 1</sub> χ(n) n<sup>−s</sup> = ∏<sub>p</sub> (1 − χ(p) p<sup>−s</sup>)<sup>−1</sup>,
            &nbsp; Re s &gt; 1.
          </p>
          <p>
            Peter Gustav Lejeune Dirichlet introduced these functions in 1837 to prove that every arithmetic progression
            a, a + q, a + 2q, … with a coprime to q contains infinitely many primes. Characters pick out one residue
            class from the rest, and the proof comes down to a single fact: L(1, χ) ≠ 0 for every character other than
            the principal one. The counts in the demo show the stronger statement proved later by de la Vallée Poussin:
            the primes are shared equally among the φ(q) classes in the limit.
          </p>
          <p>
            A character is primitive if it is not a character of smaller modulus in disguise. For a primitive χ, with
            a = 0 if χ(−1) = 1 and a = 1 if χ(−1) = −1, the completed function Λ(s, χ) = (q/π)<sup>(s + a)/2</sup>{' '}
            Γ((s + a)/2) L(s, χ) is entire and satisfies
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            Λ(s, χ) = ε(χ) Λ(1 − s, χ̄), &nbsp; ε(χ) = τ(χ) / (i<sup>a</sup> √q), &nbsp; τ(χ) = ∑<sub>n mod q</sub> χ(n)
            e<sup>2πin/q</sup>.
          </p>
          <p>
            The Gauss sum τ(χ) has absolute value √q, so the root number ε(χ) lies on the unit circle. The equation
            relates χ to its conjugate, which is why a complex character’s zeros are not symmetric about the real axis,
            and it makes ε<sup>−½</sup> e<sup>iθ(t)</sup> L(½ + it, χ) a real function of t: the Z(t) of the demo. The{' '}
            <strong>generalised Riemann hypothesis</strong> says that every zero of every L(s, χ) in the strip
            0 &lt; Re s &lt; 1 has real part ½. It was proved in November 2026, for every modulus and every character, in the
            same Lean library as the hypothesis for ζ. The proof is machine-checked, independently re-checked and not
            yet refereed; the joint statement of the Lean FRO and the Mathlib Initiative names only ζ, and the
            re-checks by Andrew Sutherland and Michael Rubinstein cover both (See also:{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              What Is Actually Known
            </Link>
            ). The browser finds the first zero of the character modulo 4 at height 6.0209 and of the real character
            modulo 3 at 8.0397, and every zero it finds below height 40 is on the line, as the theorem says; the search itself is a computation in
            double precision, not a proof.
          </p>
          <p>
            Two further facts. Multiply ζ(s) by the L-functions of the primitive characters behind the other characters
            modulo q and you get the zeta function of the field generated by the q-th roots of unity: these functions are
            the factors of something that counts ideals. The functions that count ideals in this way, the Dedekind
            zeta functions, have a hypothesis of their own, and since December 2026 it has Lean proofs for every
            number field. And for a real character, older methods could not rule out a real zero very close to s = 1,
            a “Siegel zero”. For nearly a century that was the main obstacle in the theory of primes in progressions.
            The generalised hypothesis excludes it, so the proof of November 2026 does too. See also:{' '}
            <Link href="/langlands-program/l-functions" className={LINK}>
              L-Functions
            </Link>{' '}
            in the Langlands Program, which goes on to elliptic curves and modular forms, and{' '}
            <Link href="/galois-theory" className={LINK}>
              Galois Theory
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Prime Race"
          theme="fuchsia"
          description={
            <p>
              Press Play to race the primes of the form 4k + 3 against those of the form 4k + 1 up to ten million, and
              watch the fuchsia prediction, built from zeros, follow the amber count. Then slide the lower window far
              beyond the sieve, and try the other races.
            </p>
          }
        />
        <ThePrimeRace />
        <DeepDive title="Chebyshev’s Bias" accentColor="fuchsia">
          <p>
            In a letter of 1853 Pafnuty Chebyshev remarked that there seem to be more primes of the form 4k + 3 than of
            the form 4k + 1. In the long run the two classes get equal shares, so the excess must be small compared with
            either count, and it is: about √x/ln x. It is invisible as a percentage and decisive in a race. John Leech
            found the first change of leader, at 26,861, in 1957. J. E. Littlewood had proved in 1914 that the lead
            changes infinitely often, so the 3s do not win for ever.
          </p>
          <p>
            The referee is the L-function of the character χ modulo 4. Counting prime powers p<sup>k</sup> with weight
            1/k is governed by an explicit formula, like the one for ζ but with no main term. By the generalised
            hypothesis every zero is ½ + iγ, so
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            (π(x; 4, 3) − π(x; 4, 1)) · ln x / √x = m(x) + ∑<sub>γ &gt; 0</sub> 2 Re( x<sup>iγ</sup> / (½ + iγ) ) + O(1/ln x)
          </p>
          <p>
            and the sum is close to 2 ∑ sin(γ ln x)/γ. The term m(x) is where the bias comes from. The square of every odd
            prime is 1 more than a multiple of 4, so the prime powers put about ½π(√x) extra into the class of 1 and
            nothing into the class of 3. With the prime powers the race is fair; primes alone, the 1s are short by that
            amount, and m(x) = ½π(√x) · ln x/√x tends to 1 (slowly: it is about 1 + 2/ln x). The demo counts those
            squares exactly as far as its sieve goes, and includes the small constant ln 2 = −ln L(0, χ) that the formula
            also contains. The general rule is the same: classes that contain squares trail classes that do not.
          </p>
          <p>
            The bias exists only because the zeros are on the line. Every wave then has the same
            size as the constant, and the constant tips the balance. A zero with real part β &gt; ½ would give a wave of
            relative size x<sup>β − ½</sup> that swamps it. In “Chebyshev’s Bias” (1994) Michael Rubinstein and Peter
            Sarnak assumed the generalised hypothesis and also that the heights γ are linearly independent over the
            rationals, and showed that the set of x where the 3s lead then has a logarithmic density, which they computed
            to be 0.9959…; for 2 against 1 modulo 3 it is 0.9990…, and there the first change of leader is at
            608,981,813,029 (Bays and Hudson, 1978). The browser’s estimate samples the same limiting formula and agrees
            to within its sampling error. The first assumption has been a theorem since November 2026. The second,
            the linear independence, is still a conjecture, so these percentages are still conditional on it. See also:{' '}
            <Link href="/riemann-hypothesis/primes-from-zeros" className={LINK}>
              Primes from Zeros
            </Link>
            , for the explicit formula for ζ, and{' '}
            <Link href="/number-theory/quadratic-residues" className={LINK}>
              Quadratic Residues
            </Link>{' '}
            in Number Theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Impostor"
          theme="fuchsia"
          description={
            <p>
              Two functions with the same mirror symmetry, side by side. Press “Zoom to the first exception” and compare
              the left picture, where a pair of zeros has left the critical line, with the right, where none has.
            </p>
          }
        />
        <TheImpostor />
        <DeepDive title="A Functional Equation Is Not Enough" accentColor="fuchsia">
          <p>
            Could the hypothesis have followed from the functional equation alone? No. Take the character χ modulo 5 with
            χ(2) = i, put κ = (√(10 − 2√5) − 2)/(√5 − 1) ≈ 0.284079, and set
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            f(s) = ½(1 − iκ) L(s, χ) + ½(1 + iκ) L(s, χ̄) = 1 + κ/2<sup>s</sup> − κ/3<sup>s</sup> − 1/4<sup>s</sup> + 1/6
            <sup>s</sup> + …
          </p>
          <p>
            The two L-functions have root numbers that are conjugates of one another, and κ is chosen so that the
            combination is sent to itself:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            f(s) = 5<sup>½ − s</sup> · 2(2π)<sup>s − 1</sup> Γ(1 − s) cos(πs/2) · f(1 − s).
          </p>
          <p>
            This is exactly the kind of equation an odd character modulo 5 satisfies, and the tests for this page check
            it numerically to nine figures. The function goes back to Harold Davenport and Hans Heilbronn (1936) and is
            also known as the Titchmarsh counterexample. It has infinitely many zeros on the critical line, but not all:
            Robert Spira (1994) listed zeros near 0.808517 + 85.699348i, 0.650830 + 114.163343i, 0.574356 + 166.479306i
            and 0.724258 + 176.702461i, and the browser finds the same four, agreeing in all six places, with no others
            off the line below height 200. It is also a theorem that f has zeros with real part greater than 1, where a
            convergent Euler product can never vanish; the same search, widened, finds none of those below height 200.
          </p>
          <p>
            What f lacks is an Euler product. Each of its two halves is a product over primes, but a sum of two products
            is not a product, and its coefficients are not multiplicative (the coefficient of 6<sup>−s</sup> is 1, not
            −κ²). Epstein zeta functions of quadratic forms with class number greater than one are further examples of
            the same failure. Atle Selberg’s class (1989) is an attempt to say axiomatically what an L-function is: a
            Dirichlet series with an analytic continuation, a functional equation of the standard shape, an Euler product
            and coefficients that do not grow too fast. The hypothesis is conjectured for every member, and in its “grand” form for the
            L-functions of automorphic forms. It is proved for ζ and for Dirichlet’s L-functions, and since December
            2026 it has Lean proofs for the Dedekind, finite-order Hecke and Artin L-functions and for elliptic curves
            over ℚ. In general it is open. See also:{' '}
            <Link href="/langlands-program" className={LINK}>
              the Langlands Program
            </Link>
            .
          </p>
          <p>
            Checking finitely many zeros can still prove theorems. Harald Helfgott’s proof (2013) that every odd number
            greater than 5 is a sum of three primes used a rigorous verification by David Platt, done with interval
            arithmetic, of the generalised hypothesis for every primitive character of modulus q up to 300,000, for zeros
            up to height 10<sup>8</sup>/q. That is a statement about finitely many zeros, each enclosed with proved error
            bounds, which is what the double-precision search on this page is not.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            Every Dirichlet character has an L-function with an Euler product, a functional equation and a critical line;
            the generalised Riemann hypothesis, proved for these functions in November 2026, puts all its zeros there.
            For automorphic L-functions in general it is open.
          </li>
          <li>
            L(1, χ) ≠ 0 is why every residue class coprime to the modulus gets its share of primes (Dirichlet, 1837).
          </li>
          <li>
            Classes without squares lead classes with them by about √x/ln x, and the zeros of the L-functions predict the
            race: the 3s lead the 1s modulo 4 about 99.6% of the time, if the heights of the zeros are
            linearly independent, which is still a conjecture.
          </li>
          <li>
            The Davenport–Heilbronn function has the symmetry but no Euler product, and has zeros off the line: any
            proof of the hypothesis had to use the primes.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
