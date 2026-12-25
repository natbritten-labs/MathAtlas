import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { PowerNearMisses } from '@/components/DiophantineApproximation/Baker/PowerNearMisses';
import { BakerDavenport } from '@/components/DiophantineApproximation/Baker/BakerDavenport';
import { ClassNumberOne } from '@/components/DiophantineApproximation/Baker/ClassNumberOne';
import { FibonacciPowers } from '@/components/DiophantineApproximation/Baker/FibonacciPowers';

export const metadata: Metadata = {
  title: 'Linear Forms in Logarithms | Diophantine Approximation | MathAtlas',
  description:
    'How close can 2ᵃ come to 3ᵇ? Baker’s lower bounds for linear forms in logarithms, cut down by a continued fraction to a short search, the nine imaginary quadratic fields of class number one, Catalan’s equation, and the perfect powers in the Fibonacci sequence.',
};

export default function LinearFormsPage() {
  return (
    <DiophantineApproximationPageLayout slug="linear-forms-in-logarithms">
      <PageHeader title="Linear Forms in Logarithms" theme="teal">
        <p>
          A linear form in logarithms is Λ = b₁·log α₁ + … + bₙ·log αₙ, with integers bᵢ and algebraic numbers αᵢ. Alan Baker proved in 1966 that when Λ is not zero
          it cannot be very small: |Λ| &gt; B<sup>−C</sup>, where B is the largest |bᵢ| and C is a constant that can be written down. That one inequality made a whole
          class of Diophantine problems effective, from Thue equations to the class number one problem, and won him the Fields Medal in 1970.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Powers of 2 and 3"
          theme="teal"
          description={
            <p>
              The simplest linear form: a·log 2 − b·log 3, which is small exactly when 2ᵃ is close to 3ᵇ. For every b up to a hundred thousand, the nearest power of 2
              and how close it comes.
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <PowerNearMisses />
        </ClientOnly>
        <DeepDive title="Baker’s theorem" accentColor="teal">
          <p>
            Gelfond and Schneider proved in 1934 that log α₁ / log α₂ is transcendental when it is irrational, which says a linear form in two logarithms with
            algebraic coefficients cannot vanish. Gelfond went on to give a lower bound for |b₁ log α₁ + b₂ log α₂|. Baker’s 1966–67 papers handled any number of
            logarithms, with fully explicit constants. The modern form, after work by Baker and Wüstholz (1993) and Matveev (2000), is roughly
            |Λ| &gt; exp(−c(n, D)·log A₁···log Aₙ·log B), where the Aᵢ measure the heights of the αᵢ, D is the degree of the field and c(n, D) grows exponentially
            in n.
          </p>
          <p>
            For two logarithms, as here, the bound says |a·log 2 − b·log 3| &gt; b<sup>−C</sup> for an explicit C, so 2ᵃ and 3ᵇ can be close only to within a power of
            b. Dirichlet’s theorem gives the other side: infinitely many b bring it below log 2 / b, the dashed line, and those b are the denominators of the
            convergents of log 3 / log 2; see{' '}
            <ModuleLink href="/diophantine-approximation/continued-fractions">
              Continued Fractions and Best Approximations
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="From Baker’s Bound to a Short Search"
          theme="teal"
          description={
            <p>
              Solve 3ᵇ − 2ᵃ = c. Baker’s theorem bounds a, but by something like 10⁶⁰. One convergent of log 3 / log 2 cuts that to a few hundred, and exact
              arithmetic finishes it.
            </p>
          }
        />
        <ClientOnly minHeight={480}>
          <BakerDavenport />
        </ClientOnly>
        <DeepDive title="The Baker–Davenport reduction" accentColor="teal">
          <p>
            Alan Baker and Harold Davenport (1969) introduced this idea to show that the only d for which every product of two of 1, 3, 8 and d, plus 1, is a
            perfect square is d = 120. Their reduction works whenever the problem comes down to a linear form in two logarithms: Baker’s
            theorem gives a huge bound, and the best approximation property of a single convergent with a denominator just beyond that bound gives a new bound of
            roughly its logarithm. Repeating the step usually reaches a fixed point within two or three rounds.
          </p>
          <p>
            Catalan’s conjecture, that 3² − 2³ = 1 is the only case of two consecutive perfect powers, is the general version of the c = 1 case here. Robert
            Tijdeman (1976) used Baker’s theory to bound any solution of xᵖ − yᵠ = 1, an effective bound but far too large to search. Preda Mihăilescu proved the
            conjecture in 2002 by a different route, through cyclotomic fields. See{' '}
            <ModuleLink href="/abc-conjecture/what-is-proved">
              What Is Proved
            </ModuleLink>{' '}
            in the abc Conjecture module for more on Catalan.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Class Number One"
          theme="teal"
          description={
            <p>
              The class number h(D) measures how far unique factorisation fails in ℚ(√D). Count it live for every imaginary quadratic field up to |D| = 50,000 and find
              the nine with h = 1.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <ClassNumberOne />
        </ClientOnly>
        <DeepDive title="Gauss, Heegner, Baker and Stark" accentColor="teal">
          <p>
            Gauss listed the discriminants of class number one in 1801 and conjectured the list was complete. Hans Heilbronn showed in 1934 that h(D) → ∞, and Siegel
            in 1935 that h(D) &gt; c(ε)·|D|^(1/2−ε), but c(ε) is not computable: the proof assumes a possible exceptional zero of an L-function and gets a contradiction
            either way, so it leaves room for one unknown tenth field. Kurt Heegner, a schoolteacher, published a proof in 1952 using modular functions that was
            dismissed as incomplete. In 1966–67 Baker, through a linear form in three logarithms, and Harold Stark, by a method close to Heegner’s, independently proved
            the list complete, and Heegner’s proof was then recognised as essentially correct.
          </p>
          <p>
            The near-integers e<sup>π√d</sup> are a side effect. When h(−d) = 1, the modular j-function at τ = (1 + √−d)/2 is an integer, in fact a perfect cube, and its
            expansion j(τ) = −e<sup>π√d</sup> + 744 − 196884·e<sup>−π√d</sup> + … makes e<sup>π√d</sup> − 744 almost exactly that cube: for d = 163 it is 640320³ to within 10⁻¹².
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Perfect Powers in the Fibonacci Sequence"
          theme="teal"
          description={
            <p>
              1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, … Which terms are perfect powers? Sieve the first fifteen hundred with residue tests and exact roots.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <FibonacciPowers />
        </ClientOnly>
        <DeepDive title="How the Fibonacci problem was solved" accentColor="teal">
          <p>
            Whether 0, 1, 8 and 144 are the only perfect powers in the Fibonacci sequence was a well-known open problem by the 1960s. J. H. E. Cohn (1964) settled the
            squares. Linear forms in logarithms bound the exponent of any perfect power, since Fₙ = (φⁿ − (−φ)⁻ⁿ)/√5 = yᵖ makes n·log φ − p·log y − log √5 tiny, but
            the bound is far too large for a search over all exponents below it.
          </p>
          <p>
            Yann Bugeaud, Maurice Mignotte and Samir Siksek (Annals of Mathematics 163, 2006) finished it by combining that bound with the modular method behind
            Wiles’s proof of Fermat’s Last Theorem: for each prime exponent below the bound, Frey curves attached to a hypothetical solution, level-lowering and
            sieving with many auxiliary primes rule out anything new. They also found every perfect power in the Lucas sequence.
            The demo’s sieve is a toy version of the last step.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Baker (1966): a non-zero linear form in logarithms of algebraic numbers is bounded below by an explicit negative power of its coefficients.</li>
          <li>The bound turns exponential equations into problems with an explicit, though enormous, search range.</li>
          <li>Continued fractions (Baker–Davenport) and lattice reduction cut those ranges down to something a computer can finish.</li>
          <li>Class number one, Catalan’s equation and perfect powers in the Fibonacci sequence all went through Baker’s theory.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/diophantine-approximation/thue-equations">
            Thue Equations
          </ModuleLink>{' '}
          for the equations Baker made effective first,{' '}
          <ModuleLink href="/diophantine-approximation/ineffectivity">
            Ineffectivity
          </ModuleLink>{' '}
          for what effective means and why Roth’s theorem is not,{' '}
          <ModuleLink href="/schanuels-conjecture/logarithms-of-algebraic-numbers">Logarithms of Algebraic Numbers</ModuleLink> for which logarithms are
          independent of each other, and the abc Conjecture module for a conjecture that would bound these equations far more sharply.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
