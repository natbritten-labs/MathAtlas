import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PatternBreaker } from '@/components/ProofTechniques/WhatIsAProof/PatternBreaker';
import { CircleRegions } from '@/components/ProofTechniques/WhatIsAProof/CircleRegions';
import { PolyaRace } from '@/components/ProofTechniques/WhatIsAProof/PolyaRace';

export const metadata: Metadata = {
  title: 'What Is a Proof? | Proof Techniques | MathAtlas',
  description:
    'Patterns that hold for thousands of cases and then fail: Euler’s prime-generating polynomial, points on a circle, the Pólya conjecture computed live to its first counterexample, and what a proof adds that examples cannot.',
};

const LINK = 'text-module hover:underline';

export default function WhatIsAProofPage() {
  return (
    <ProofTechniquesPageLayout slug="what-is-a-proof">
      <PageHeader title="What Is a Proof?" theme="teal">
        <p>
          A pattern that holds in every case you try is evidence, and sometimes very strong evidence. It is not a proof. The demos on this page test claims that hold for
          40 cases, for nearly a billion cases, and for more cases than any computer could ever check, and then fail. A <strong>proof</strong> is an argument that leaves no
          case unchecked: a chain of steps, each following from the hypotheses, from definitions, or from results already proved, that ends at the claim.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Claims That Hold Until They Don’t"
          theme="teal"
          description={
            <p>
              Pick a claim and check more and more cases. Each square is one case, computed now: emerald where the claim holds, rose where it fails. Find the first
              failure, then click its square to see why.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PatternBreaker />
        </ClientOnly>
        <DeepDive title="Why these patterns fail, and why they looked so good" accentColor="teal">
          <p>
            Euler wrote about n² + n + 41 in 1772. Its run of 40 primes is no accident: in 1913 Georg Rabinowitsch showed that n² + n + p is prime for every n from 0 to
            p − 2 exactly when a certain number system built from √(1 − 4p) has unique factorisation, and by the work of Kurt Heegner (1952), Alan Baker and Harold
            Stark (1966–67) the largest prime for which that happens is 41. So the pattern is explained by deep theory, and the same theory says where it stops.
          </p>
          <p>
            No polynomial can be prime for every n, and the proof is short enough to give below. Fermat’s claim about 2<sup>2ⁿ</sup> + 1 fell to Euler in 1732. Théophile Pépin
            gave his test in 1877, and Fermat numbers from F₅ up to F₃₂ are now known to be composite. For 2ᵖ − 1, Édouard Lucas found the test in the 1870s and Derrick
            Lehmer completed it in 1930; it is how the largest known primes are found today.
          </p>
          <p>
            The gcd claim is the most extreme: the first failure is at a 52-digit n (OEIS A010034, from Ilan Vardi and Stan Wagon). Péter Frenkel and József Pelikán
            explain the mechanism in “On the greatest common divisor of the value of two polynomials” (American Mathematical Monthly, 2017): the gcd of f(n) and f(n + 1)
            must divide a fixed number, the resultant, so it can only be greater than 1 at n in a few residue classes, and here the only prime that can occur has 52
            digits. Theory found the counterexample; no search could have.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">A proof, start to finish</h2>
        <p className="text-sm text-foreground/80">
          Checking more values of n² + n + 41 can never show that some polynomial is prime for every n. A proof can settle it for all polynomials at once.
        </p>
        <TheoremProof
          statement={
            <>
              Let f be a polynomial with integer coefficients that is not constant. Then f(n) is not prime for infinitely many whole numbers n.
            </>
          }
        >
          <p>
            A non-constant polynomial takes each value at most as many times as its degree, so there is a whole number n₀ with |f(n₀)| &gt; 1. Write m = |f(n₀)|.
          </p>
          <p>
            For every whole number k, the number n₀ + km leaves the same remainder as n₀ when divided by m. Powers and sums keep remainders, so f(n₀ + km) leaves the
            same remainder as f(n₀), which is 0:
          </p>
          <Formula>
            m divides f(n<sub>0</sub> + km) for every k = 0, 1, 2, …
          </Formula>
          <p>
            Again because f takes each value only finitely often, f(n₀ + km) equals 0, m or −m for only finitely many k. For every other k it is a multiple of m other than
            0 and ±m, so m is a proper factor of it and it is not prime. That leaves infinitely many n = n₀ + km where f(n) is not prime.
          </p>
        </TheoremProof>
        <p className="text-sm text-foreground/80">
          For Euler’s polynomial take n₀ = 0 and m = 41: every n that is a multiple of 41 gives a multiple of 41, starting with f(41) = 41 × 43. The proof did not check
          a single case, yet it covers infinitely many, and it explains where the pattern had to break.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Regions of a Circle"
          theme="teal"
          description={
            <p>
              Put points on a circle (teal) and join every pair with a chord (sky). Count the regions inside. The page counts them from the drawing itself, using the
              crossing points (amber). Go from one point to six, then try evenly spaced points.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <CircleRegions />
        </ClientOnly>
        <DeepDive title="Counting the regions properly" accentColor="teal">
          <p>
            This is often called Moser’s circle problem. Assume no three chords meet inside the circle. Treat the drawing as a planar graph. Its vertices are the n
            points and the crossings; each crossing is fixed by the four endpoints of its two chords, and four points give exactly one crossing, so there are C(n, 4)
            crossings. Each chord is cut into one more piece than the crossings on it, and each crossing lies on two chords, so the chords give C(n, 2) + 2 C(n, 4)
            edges; the circle adds n arcs. Euler’s formula V − E + F = 2 gives F = 2 + C(n, 2) + C(n, 4), and removing the outside face leaves
          </p>
          <Formula>regions = 1 + C(n, 2) + C(n, 4) = 1, 2, 4, 8, 16, 31, 57, 99, …</Formula>
          <p>
            (OEIS A000127). The doubling was a coincidence of small numbers. Pascal’s rule turns 1 + C(n, 2) + C(n, 4) into C(n − 1, 0) + C(n − 1, 1) + … + C(n − 1, 4),
            the first five terms of the sum C(n − 1, 0) + … + C(n − 1, n − 1) = 2ⁿ⁻¹. While n ≤ 5 those five terms are the whole sum; from n = 6 on, terms are
            missing. Richard Guy collected examples like this in “The Strong Law of Small Numbers”
            (American Mathematical Monthly, 1988): there are not enough small numbers to meet the many demands made of them.
          </p>
          <p>
            The proof used a hypothesis, that no three chords meet at a point. With evenly spaced points the hypothesis fails, and so does the formula: six points on a
            regular hexagon give 30. A proof tells you what it needs; a pattern does not.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Nearly a Billion Cases"
          theme="teal"
          description={
            <p>
              Some conjectures survive far longer. Here your browser factors every whole number in turn and keeps a running score, L(n), drawn in teal; the Pólya
              conjecture says it never rises above zero. Run it to 906,600,000 and watch the zoom panel. Then switch to the Mertens conjecture, where no counterexample
              is known at all.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <PolyaRace />
        </ClientOnly>
        <DeepDive title="Pólya, Mertens and evidence that runs out" accentColor="teal">
          <p>
            λ(n) = (−1)<sup>Ω(n)</sup>, where Ω(n) counts the prime factors of n with repetition, and L(n) = λ(1) + … + λ(n) (OEIS A002819). George Pólya noted in 1919
            that L(n) ≤ 0 for all n ≥ 2 would imply the Riemann hypothesis. C. B. Haselgrove proved in 1958 (“A disproof of a conjecture of Pólya”, Mathematika 5)
            that it fails somewhere, without saying where. R. Sherman Lehman found the counterexample 906,180,359 in 1960, and Minoru Tanaka found the smallest,
            906,150,257, in 1980 (Tokyo Journal of Mathematics 3). The demo finds the same number by brute force.
          </p>
          <p>
            The Mertens function M(n) adds μ(n), which is λ(n) when n has no repeated prime factor and 0 otherwise. Thomas Stieltjes (in an 1885 letter to Charles
            Hermite) and Franz Mertens (1897) conjectured |M(n)| &lt; √n for every n &gt; 1, which would also imply the Riemann hypothesis. Andrew Odlyzko and Herman te
            Riele disproved it in 1985 (“Disproof of the Mertens conjecture”, Journal für die reine und angewandte Mathematik 357) by showing that M(n)/√n must
            somewhere exceed 1.06, without finding where. Greg Hurst checked every n up to 10¹⁶ (Mathematics of Computation, 2018) and found no counterexample; the first
            one is believed to be far beyond anything computable.
          </p>
          <p>
            The primes themselves had taught the same lesson. The number of primes up to x, π(x), is smaller than the logarithmic integral li(x) for every x
            anyone has computed, yet J. E. Littlewood proved in 1914 that the order switches infinitely often. See <ModuleLink href="/riemann-hypothesis/evidence-and-its-limits">Riemann Hypothesis: Evidence and Its Limits</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-foreground">What a proof is, and whom it convinces</h2>
        <p className="text-sm text-foreground/80">
          A proof starts from things already accepted: the hypotheses of the statement, the definitions of the words in it, axioms, and theorems proved before. Each step
          follows from earlier ones by a rule of logic, and the last step is the statement. Nothing in it depends on which cases someone happened to check. The model
          is Euclid’s <em>Elements</em>, written around 300 BC, where every proposition rests on definitions, postulates and earlier propositions.
        </p>
        <p className="text-sm text-foreground/80">
          In practice a proof is written for a reader, and its job is to convince that reader, which is why proofs skip steps that the reader can fill in. A proof is
          correct when every gap could be filled; it is good when the reader can see how. The demos in this module ask you to fill the gaps yourself: in{' '}
          <Link href="/proof-techniques/direct-proof" className={LINK}>
            Direct Proof
          </Link>{' '}
          a computer checks each line of algebra you write. When nobody can follow a proof, or it is too long to read, mathematicians now turn to computers that
          check every step against the rules of logic; see{' '}
          <Link href="/proof-techniques/proofs-and-computers" className={LINK}>
            Proofs and Computers
          </Link>
          . And proofs can be wrong, sometimes for years; see{' '}
          <Link href="/proof-techniques/when-proofs-go-wrong" className={LINK}>
            When Proofs Go Wrong
          </Link>
          .
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>n² + n + 41 is prime for n = 0 to 39 and not at 40; 2<sup>2ⁿ</sup> + 1 is prime for n = 0 to 4 and not at 5; circle regions double five times and then do not.</li>
          <li>The Pólya conjecture holds for every n below 906,150,257; the Mertens conjecture is false although no counterexample is known.</li>
          <li>A proof is a chain of justified steps from hypotheses and definitions to the statement. It covers every case at once and often explains where a pattern ends.</li>
          <li>Every proof rests on its hypotheses: the circle formula needs “no three chords meet at a point”, and fails without it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/statements-and-quantifiers" className={LINK}>
            Statements and Quantifiers
          </Link>{' '}
          for what exactly a claim like “for every n” says, <ModuleLink href="/number-theory/prime-distribution">Number Theory: Prime Distribution</ModuleLink> for
          the primes behind these patterns, and <ModuleLink href="/logic">Logic</ModuleLink> for proofs as formal objects.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
