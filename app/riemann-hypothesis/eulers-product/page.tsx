import React from 'react';
import type { Metadata } from 'next';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SumEqualsProduct } from '@/components/Riemann/Euler/SumEqualsProduct';
import { WhatTheProductKnows } from '@/components/Riemann/Euler/WhatTheProductKnows';
import { TheDirichletSeriesMachine } from '@/components/Riemann/Euler/TheDirichletSeriesMachine';

export const metadata: Metadata = {
  title: 'Euler’s Golden Key | Riemann Hypothesis | MathAtlas',
  description:
    'A sum over every whole number equals a product over every prime. Build both sides, run Euler’s proof as a sieve on a series, compute what the product implies about primes, and see why a series that mentions only primes knows where the zeros of zeta are.',
};

export default function EulersProductPage() {
  return (
    <RiemannPageLayout slug="eulers-product">
      <PageHeader title="Euler’s Golden Key" theme="fuchsia">
        <p>
          In 1737 Euler noticed that a sum over every whole number equals a product over every prime. That identity
          is a door between two worlds, adding and multiplying, analysis and arithmetic, and everything else in this
          module walks through it. Here you build both sides, run the proof, and work out what the product knows.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Sum Equals Product"
          theme="fuchsia"
          description={
            <p>
              Press Play and watch a sum over whole numbers and a product over primes close in on the same value.
              Then switch to Euler’s sieve and multiply in one factor at a time until a single term is left.
            </p>
          }
        />
        <SumEqualsProduct />
        <DeepDive title="Euler’s Identity and Why It Is Unique Factorisation" accentColor="fuchsia">
          <p>
            The identity is ∑ n<sup>−s</sup> = ∏ (1 − p<sup>−s</sup>)<sup>−1</sup>, the sum over all whole numbers n ≥
            1 and the product over all primes p. Euler stated it in <em>Variae observationes circa series
            infinitas</em>, presented to the St Petersburg Academy in 1737, and his proof is the one the sieve view
            performs. Multiplying the sum by 2<sup>−s</sup> gives the sum over even numbers; subtract, and only the
            odd terms remain. Do the same with 3, then 5, and after every prime the only number with no prime factor
            is 1.
          </p>
          <p>
            Read the other way, each factor is a geometric series, (1 − p<sup>−s</sup>)<sup>−1</sup> = 1 + p
            <sup>−s</sup> + p<sup>−2s</sup> + …, and multiplying them all out produces one term for each way of
            choosing a power of every prime. That every n appears means every whole number is a product of primes;
            that it appears once means the factorisation is unique. So the identity is the fundamental theorem of
            arithmetic, rewritten as a statement about functions.
          </p>
          <p>
            Shortly before, in 1734–35, Euler had solved the Basel problem: the sum of the reciprocals of the
            squares is π<sup>2</sup>/6. With the product, that becomes a statement about primes: ∏ (1 − p
            <sup>−2</sup>) = 6/π<sup>2</sup>, which the next demo turns into a probability.
          </p>
          <p>
            Both sides make sense only for s &gt; 1. At s = 1 the sum is the harmonic series and the product
            diverges with it. Euler worked with real s. Riemann’s step in 1859 was to let s be a complex number, s =
            σ + it, where the identity holds for σ &gt; 1 by the same argument, and then to ask what the function
            does beyond that edge. See also: Continuing Past the Edge.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What the Product Knows"
          theme="fuchsia"
          description={
            <p>
              Step through the three views. Watch the sum of the reciprocals of the primes creep upwards, tap the
              lattice to see which points are visible from the origin, then see where treating primes as independent
              coins goes wrong.
            </p>
          }
        />
        <WhatTheProductKnows />
        <DeepDive title="Mertens, 6/π² and the Limits of Independence" accentColor="fuchsia">
          <p>
            As s falls to 1 the sum grows without limit, like 1/(s − 1). A product of finitely many factors would
            stay finite, so there are infinitely many primes. Euler went further in the same paper: taking
            logarithms, ln ζ(s) is ∑ p<sup>−s</sup> plus something that stays bounded, so the sum of the reciprocals
            of the primes diverges too. The primes are therefore more numerous than the squares, whose reciprocals
            add up to a finite number. Euler described the divergence as the logarithm of the logarithm of infinity.
          </p>
          <p>
            Franz Mertens made that exact in 1874, with three theorems. For primes p ≤ x: ∑ (ln p)/p = ln x + O(1);
            ∑ 1/p = ln ln x + M + O(1/ln x), with M = 0.2614972128… now called the Meissel–Mertens constant; and ∏
            (1 − 1/p) is asymptotic to e<sup>−γ</sup>/ln x, where γ = 0.5772… is Euler’s constant. These are
            theorems, proved by elementary means 22 years before the prime number theorem. The demo checks them
            against primes it sieves.
          </p>
          <p>
            The chance that a prime p divides each of two random whole numbers is 1/p<sup>2</sup>. If different
            primes behave independently, the chance that no prime divides both is ∏ (1 − p<sup>−2</sup>) = 1/ζ(2) =
            6/π<sup>2</sup>. Here the argument can be made rigorous, as a statement about the proportion of pairs up
            to N as N grows: Dirichlet proved it in 1849, and Cesàro gave it again in 1881–83. The
            same reasoning gives 1/ζ(k) for k numbers, and 6/π<sup>2</sup> again for the density of squarefree
            numbers.
          </p>
          <p>
            Applied to primes themselves, the same heuristic fails. A number near x is prime exactly when no prime up
            to √x divides it, and independent coins give that the probability ∏ (1 − 1/p), which by Mertens’ third
            theorem is about 2e<sup>−γ</sup>/ln x. The true density is 1/ln x, and 2e<sup>−γ</sup> ≈ 1.1229. The
            reason is that divisibility by a set of primes is exactly independent only over a stretch as long as
            their product, and the product of the primes up to √x is vastly larger than x. Primes behave randomly
            enough for some questions and not for others. How far they depart from random is what the zeros of zeta
            measure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Dirichlet Series Machine"
          theme="fuchsia"
          description={
            <p>
              Choose a row of the dictionary and drag the point s around the half-plane to compare both sides. Then
              multiply two series, and slide the line at the bottom towards 1.2 to watch bumps grow at the heights of
              the zeros.
            </p>
          }
        />
        <TheDirichletSeriesMachine />
        <DeepDive title="Dirichlet Series, Möbius Inversion and −ζ′/ζ" accentColor="fuchsia">
          <p>
            A Dirichlet series is a sum ∑ a(n) n<sup>−s</sup>. Where a power series converges inside a disc, a
            Dirichlet series converges in a half-plane Re s &gt; σ<sub>c</sub>, and absolutely in a possibly smaller
            half-plane Re s &gt; σ<sub>a</sub>, with σ<sub>a</sub> − σ<sub>c</sub> at most 1. Dirichlet introduced them
            in 1837 to prove that every arithmetic progression a, a + q, a + 2q, … with a and q coprime contains
            infinitely many primes. Since m<sup>−s</sup> k<sup>−s</sup> = (mk)<sup>−s</sup>, the product of two such
            series has coefficients (a ∗ b)(n) = ∑ a(d) b(n/d), summed over the divisors d of n: multiplication of
            functions is convolution of sequences.
          </p>
          <p>
            That one rule generates the table. ζ(s)<sup>2</sup> has coefficients 1 ∗ 1 = d(n), the number of
            divisors. ζ(s)ζ(s − 1) has coefficients 1 ∗ n = σ(n). The inverse of ζ comes from expanding the Euler
            product, ∏ (1 − p<sup>−s</sup>) = ∑ μ(n) n<sup>−s</sup>, where μ(n) is (−1)<sup>k</sup> for a product of
            k distinct primes and 0 if a square divides n. So μ ∗ 1 is the sequence 1, 0, 0, …, and Möbius
            inversion, which recovers g from f = g ∗ 1 as g = f ∗ μ, is nothing more than division by ζ.
          </p>
          <p>
            The last row matters most. The logarithm of the Euler product is ln ζ(s) = ∑ p<sup>−ks</sup>/k, summed
            over primes p and k ≥ 1, and differentiating gives −ζ′(s)/ζ(s) = ∑ Λ(n) n<sup>−s</sup>, where the von
            Mangoldt function Λ(n) is ln p when n is a power of p and 0 otherwise. The left side of that equation is
            a function of a complex variable, with a pole at every zero ρ of ζ and another at s = 1, where it behaves
            like 1/(s − 1). The right side is a list of primes. Every later lesson exploits this: the primes on one side are
            tied to the zeros and the pole on the other (See also: Primes from Zeros).
          </p>
          <p>
            The dictionary also shows how the Riemann hypothesis can be restated. The series ∑ μ(n) n<sup>−s</sup>{' '}
            is proved to converge for Re s &gt; 1. It converges for every Re s &gt; ½ if and only if the Riemann
            hypothesis holds: 1/ζ has a pole at each zero of ζ, so a zero off the critical line would block the
            convergence, and the converse is a theorem too. Until the hypothesis was proved in November 2026,
            nobody could show that the series converges anywhere to the left of the line Re s = 1; now it is a
            theorem that it converges all the way to Re s = ½ (See also: The Hypothesis in Disguise, and What Is Actually Known). See also: Number Theory,
            for multiplicative functions and a first look at the zeta function.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            For Re s &gt; 1 the sum of n<sup>−s</sup> over whole numbers equals the product of (1 − p<sup>−s</sup>)
            <sup>−1</sup> over primes, and that identity is unique factorisation.
          </li>
          <li>
            Euler’s proof is a sieve: each factor (1 − p<sup>−s</sup>) cancels the terms divisible by p, until only 1
            remains.
          </li>
          <li>
            The product implies that the reciprocals of the primes diverge like ln ln x and that k random numbers
            share no factor with probability 1/ζ(k).
          </li>
          <li>
            −ζ′/ζ is a series over prime powers alone, and its poles are the zeros and the pole of ζ, so primes and
            zeros are tied together.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
