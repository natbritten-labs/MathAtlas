import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { StaircaseAtEveryScale } from '@/components/Riemann/Staircase/StaircaseAtEveryScale';
import { CountingWithoutListing } from '@/components/Riemann/Staircase/CountingWithoutListing';
import { TheSizeOfTheError } from '@/components/Riemann/Staircase/TheSizeOfTheError';

export const metadata: Metadata = {
  title: 'The Prime Staircase | Riemann Hypothesis | MathAtlas',
  description:
    'Primes look random one at a time and lawful in bulk. Zoom the prime-counting staircase from forty numbers to ten million, count the primes up to ten trillion without listing them, and measure the error in the smooth law: the error that the Riemann hypothesis, proved in 2026, pins down.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function ThePrimeStaircasePage() {
  return (
    <RiemannPageLayout slug="the-prime-staircase">
      <PageHeader title="The Prime Staircase" theme="fuchsia">
        <p>
          One at a time, the primes look scattered at random. Counted in bulk, they follow a law so smooth that Gauss
          guessed it as a teenager. This whole module is about the gap between that smooth law and the true count: how
          big it is, and what controls it. The answer is the Riemann hypothesis, which was proved in November 2026.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Staircase at Every Scale"
          theme="fuchsia"
          description={
            <p>
              Press Play to zoom out from a few hundred numbers to ten million and watch the steps melt into a curve.
              Then drag the picture or move the sliders, and compare how many primes the window holds with Gauss’s
              rule of one in ln x.
            </p>
          }
        />
        <StaircaseAtEveryScale />
        <DeepDive title="Gauss’s Guess and the Prime Number Theorem" accentColor="fuchsia">
          <p>
            Write π(x) for the number of primes up to x. In a letter to the astronomer Encke in 1849, Gauss recalled
            that as a boy, in 1792 or 1793, he had studied tables of primes and noticed that near x about one number in
            ln x is prime. Adding up that density gives the logarithmic integral, li(x) = ∫<sub>0</sub>
            <sup>x</sup> dt/ln t (taken as a principal value across t = 1). Legendre published a different guess in
            1808, x/(ln x − 1.08366), with the constant fitted to the tables he had. For large x both are close to
            x/ln x, but li(x) is far the better of the two, because it adds up the density at every t instead of using
            the density at x for the whole range. The demo’s table shows the difference: at ten million, x/ln x has
            one digit right and li(x) has three.
          </p>
          <p>
            The first proofs came from Chebyshev, around 1850. He showed that for all sufficiently large x the ratio
            of π(x) to x/ln x lies between 0.92129 and 1.10555, and that if the ratio tends to a limit, the limit is
            1. “Sufficiently large” matters: at x = 10,000 the ratio is still 1.13, and the sieve on this page finds
            it inside Chebyshev’s two constants only from x = 96,098 onwards.
          </p>
          <p>
            That the ratio does tend to 1 is the prime number theorem, π(x) ~ li(x), proved independently by Jacques
            Hadamard and Charles-Jean de la Vallée Poussin in 1896. Both proofs go through the zeta function of a
            complex variable, following the plan Riemann had laid out in 1859: the theorem is equivalent to the
            statement that zeta has no zeros on the line Re s = 1. A proof that avoids complex analysis was found by
            Atle Selberg and Paul Erdős in 1948–49. It is called elementary, which does not mean easy.
          </p>
          <p>
            Riemann’s own approximation, R(x) = li(x) − ½ li(x<sup>1/2</sup>) − ⅓ li(x<sup>1/3</sup>) − ⅕ li(x
            <sup>1/5</sup>) + ⅙ li(x<sup>1/6</sup>) − …, is usually closer still, as the table shows. Why those
            corrections belong there is the subject of the next demo, and what R(x) still leaves out is the subject of{' '}
            <Link href="/riemann-hypothesis/primes-from-zeros" className={LINK}>
              Primes from Zeros
            </Link>
            . See also the Number Theory module’s{' '}
            <Link href="/number-theory/prime-distribution" className={LINK}>
              Prime Distribution
            </Link>{' '}
            lesson for prime gaps and the Ulam spiral.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Counting Without Listing"
          theme="fuchsia"
          description={
            <p>
              Move over the first chart to see Chebyshev’s weighted count hug the line y = x. Switch the sieving
              primes off and on in the grid, then choose a power of ten up to 10<sup>13</sup> and press Run to count
              its primes without ever listing them.
            </p>
          }
        />
        <CountingWithoutListing />
        <DeepDive title="Chebyshev’s ψ, Legendre’s Formula and Its Descendants" accentColor="fuchsia">
          <p>
            Chebyshev’s two functions weigh the primes instead of counting them. θ(x) adds ln p for each prime p ≤ x,
            and ψ(x) adds ln p for each power p<sup>k</sup> ≤ x as well, so that ψ(x) = θ(x) + θ(x<sup>1/2</sup>) + θ(x
            <sup>1/3</sup>) + …. The weight ln p exactly cancels the thinning of the primes, and the prime number
            theorem becomes the plain statement ψ(x) ~ x. That is the form in which it is proved, and the form in
            which the zeros of zeta enter. Because ψ(n) is the logarithm of the least common multiple of 1, …, n, the
            same theorem says that this lcm grows like e<sup>n</sup>.
          </p>
          <p>
            Legendre’s formula of 1808 counts the numbers up to x that survive sieving by the primes up to √x, using
            inclusion and exclusion: subtract the multiples of each prime, add back the multiples of each product of
            two, and so on. What survives is 1 and the primes between √x and x, so π(x) = φ(x, a) + a − 1, where a =
            π(√x) and φ(x, a) counts the survivors. Only the primes up to √x are needed, but the number of terms is 2
            <sup>a</sup>. The astronomer Ernst Meissel reorganised the sum so that most terms never have to be
            written down, and in the 1870s and 1880s computed π(x) by hand as far as x = 10<sup>9</sup>. His last
            value was slightly wrong. D. H. Lehmer simplified the method for a computer in 1959 and corrected it.
          </p>
          <p>
            The demo uses the recursion at the heart of all these methods, φ(v, p) = φ(v, p − 1) − φ(v/p, p − 1),
            arranged as a table over the values ⌊x/k⌋, of which there are only about 2√x. It takes roughly x
            <sup>3/4</sup> steps. Programmers know this arrangement as the <code>Lucy_Hedgehog</code> algorithm, after the
            pseudonym of the person who popularised it. In 1985 Jeffrey Lagarias, Victor Miller and Andrew Odlyzko
            brought the cost of the combinatorial method down to about x<sup>2/3</sup>, and in 1987 Lagarias and
            Odlyzko described an analytic method that computes π(x) from the zeta function itself.
          </p>
          <p>
            The largest value reported so far is π(10<sup>29</sup>), about 1.52 × 10<sup>27</sup>, computed in 2022 by
            Kim Walisch and David Baugh with a descendant of the combinatorial method. No list of those primes exists
            or could: there are far more of them than could ever be stored.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Size of the Error"
          theme="fuchsia"
          description={
            <p>
              Switch between the raw error and the same error divided by √x/ln x, and watch a growing wander become a
              bounded one. Then turn on the random model and press New sample to compare the primes with chance.
            </p>
          }
        />
        <TheSizeOfTheError />
        <DeepDive title="Square-Root Errors, Random Models and Littlewood’s Warning" accentColor="fuchsia">
          <p>
            Flip a fair coin N times and the number of heads misses N/2 by about √N. An error of square-root size is
            the signature of independent random choices. In 1936 Harald Cramér proposed modelling the primes the same way: call each n prime with
            probability 1/ln n, independently. The model’s count misses li(x) by about √(x/ln x), and the demo shows
            the true primes doing at least as well up to ten million. The model is a heuristic, and it is wrong in
            ways that matter. It knows nothing about divisibility: it happily makes n and n + 1 both prime. In 1985
            Helmut Maier proved that in short intervals the real primes are distributed less evenly than the model
            predicts.
          </p>
          <p>
            What had been proved about the error before 2026 was much weaker than a square root. De la Vallée Poussin showed in 1899 that
            π(x) − li(x) is at most a constant times x·e<sup>−c√(ln x)</sup> for some c &gt; 0, which is smaller than
            x/(ln x)<sup>k</sup> for every k but larger than x<sup>0.999</sup>. Improvements since have only raised the
            power of ln x inside the exponential, from ½ to about ⅗: no bound of the form x<sup>θ</sup> with θ &lt; 1 had ever
            been proved. In 1901 Helge von Koch showed that the Riemann hypothesis holds if and only if π(x) − li(x)
            is at most a constant times √x·ln x. That is the precise sense in which the question in the demo is the
            hypothesis, and since the hypothesis was proved in November 2026 the square-root bound is a theorem.
          </p>
          <p>
            The −1 in the normalised chart is explained by Riemann’s R(x). The quantity that li(x) approximates
            without bias is not π(x) but π(x) + ½ π(x<sup>1/2</sup>) + ⅓ π(x<sup>1/3</sup>) + …, which counts a prime
            square as half a prime and a cube as a third. Solving for π(x) gives R(x), whose leading correction, −½
            li(√x), is about −√x/ln x. Chebyshev’s ψ(x) counts the prime powers already, which is why its error is
            centred on zero.
          </p>
          <p>
            Throughout the demo’s range, and for every x at which anyone has computed both, π(x) is less than li(x).
            Yet J. E. Littlewood proved in 1914 that the difference changes sign infinitely often. The fluctuations
            around −1 are sums of waves, and very occasionally enough of them reinforce one another to outweigh the
            bias. Evidence up to ten million, or ten trillion, says nothing about that. See also{' '}
            <Link href="/riemann-hypothesis/evidence-and-its-limits" className={LINK}>
              When Evidence Misleads
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Near x about one number in ln x is prime, and adding that density up gives li(x), Gauss’s smooth law for π(x).</li>
          <li>The prime number theorem (1896) says the law is right in proportion; in Chebyshev’s weighting it reads ψ(x) ~ x.</li>
          <li>π(x) can be computed far beyond any list of primes, using only about 2√x stored numbers.</li>
          <li>
            Up to ten million the error behaves like √x; that it always does, up to a factor ln x, is the Riemann
            hypothesis, open for 167 years and proved in November 2026 (See also:{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              What Is Actually Known
            </Link>
            ).
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
