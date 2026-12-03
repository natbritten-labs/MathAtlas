import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheMobiusWalk } from '@/components/Riemann/Disguises/TheMobiusWalk';
import { FareyFractions } from '@/components/Riemann/Disguises/FareyFractions';
import { OneNumberAtATime } from '@/components/Riemann/Disguises/OneNumberAtATime';

export const metadata: Metadata = {
  title: 'The Hypothesis in Disguise | Riemann Hypothesis | MathAtlas',
  description:
    'The Riemann hypothesis restated without zeros or complex numbers: as a bound on a walk that steps left and right, on how evenly fractions are spaced, and on the divisors of each whole number. Since the hypothesis was proved in 2026, every one of these statements is a theorem. Your browser sieves, counts and tests each form.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function DisguisesPage() {
  return (
    <RiemannPageLayout slug="disguises">
      <PageHeader title="The Hypothesis in Disguise" theme="fuchsia">
        <p>
          The Riemann hypothesis can be restated without mentioning zeros, complex numbers or even primes. It is a
          statement about a walk that steps left and right, about how evenly fractions are spread, and about the
          divisors of each whole number. Every one of these disguises can be tested on a laptop, and each was exactly
          as hard to prove as the original. Since the hypothesis was proved in November 2026, every statement in this
          lesson that is equivalent to it is a theorem.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Möbius Walk"
          theme="fuchsia"
          description={
            <p>
              Watch the amber walk stay inside the dashed curves all the way to ten million, then press New sample a
              few times and compare it with honest coin flips. Zoom in, drag the chart sideways, and slide the matrix
              size to see the same numbers appear as determinants.
            </p>
          }
        />
        <TheMobiusWalk />
        <DeepDive title="Why a Walk Knows About the Zeros" accentColor="fuchsia">
          <p>
            The Möbius function μ(n) is what you get by turning Euler’s product upside down: multiplying out ∏ (1 − p
            <sup>−s</sup>) gives one term ±n<sup>−s</sup> for each squarefree n, so
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            1/ζ(s) = ∑ μ(n) n<sup>−s</sup> = s ∫<sub>1</sub>
            <sup>∞</sup> M(x) x<sup>−s−1</sup> dx.
          </p>
          <p>
            The integral on the right converges wherever M(x) is smaller than x<sup>Re s</sup> by some fixed power. If M(x) grows no faster
            than x<sup>½ + ε</sup> for every ε &gt; 0, it converges for every s with real part above ½, so 1/ζ(s) is
            finite there, and ζ has no zero there. The converse is harder and is due to John Littlewood (1912): if ζ
            has no zeros to the right of the critical line, then M(x) does obey that bound. So the bound on the walk
            and the Riemann hypothesis are the same statement, and since November 2026 the bound is a theorem. The
            much weaker statement M(x)/x → 0 is equivalent to the prime number theorem, proved in 1896.
          </p>
          <p>
            A walk of fair coin flips with N steps wanders about √N from where it started, and almost never further
            than √N times a slowly growing factor. Arnaud Denjoy pointed out in 1931 that the hypothesis says μ behaves
            in this one respect like a coin: whether a squarefree number has an even or an odd number of prime factors
            is as unbiased as chance. That was a heuristic for believing the hypothesis, not an argument for it.
            Nothing about μ is random, and nobody expects M to match a coin in every detail.
          </p>
          <p>
            Ray Redheffer’s matrix (1977) packages the same sum in linear algebra: expanding its determinant leaves
            exactly ∑ μ(k) for k ≤ n. See also:{' '}
            <Link href="/riemann-hypothesis/eulers-product" className={LINK}>
              Euler’s Golden Key
            </Link>
            , for the product that μ inverts.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Farey Fractions"
          theme="fuchsia"
          description={
            <p>
              Step n upwards and watch each new fraction arrive between two neighbours as their mediant. Then switch on
              the random points to see how much more evenly the fractions are spread, and find the readout where a sum
              of cosines over the fractions lands on M(n) + 1, the walk from the first demo.
            </p>
          }
        />
        <FareyFractions />
        <DeepDive title="Franel, Landau and the Evenness of Fractions" accentColor="fuchsia">
          <p>
            The Farey sequence F<sub>n</sub> lists, in order, every fraction from 0 to 1 whose denominator is at most
            n, in lowest terms. Each denominator k contributes φ(k) fractions, where φ is Euler’s totient, so the
            sequence has 1 + φ(1) + … + φ(n) terms, which is close to 3n²/π². The 6/π² in that count is 1/ζ(2), the
            chance that two whole numbers share no factor. Neighbours a/b &lt; c/d always satisfy bc − ad = 1, and the
            first fraction to come between them is the mediant (a + c)/(b + d). See also:{' '}
            <Link href="/number-theory/continued-fractions" className={LINK}>
              Continued Fractions
            </Link>{' '}
            in Number Theory, for Ford circles, which draw the same structure.
          </p>
          <p>
            Write A for the number of fractions in (0, 1] and δ<sub>k</sub> = f<sub>k</sub> − k/A for the displacement
            of the k-th one from its evenly spaced partner. Jérôme Franel proved in 1924 an exact formula for the sum
            of the squares,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ∑ δ<sub>k</sub>² = (1/12A) · ( ∑<sub>a, b ≤ n</sub> M(n/a) M(n/b) gcd(a, b)² / ab − 1 ),
          </p>
          <p>
            where M(n/a) means M of the whole part of n/a. Mertens’ function is sitting inside the Farey fractions, and
            the formula shows that the Riemann hypothesis is equivalent to ∑ δ<sub>k</sub>² being at most n
            <sup>−1 + ε</sup>. Edmund Landau added, in the same year, the version in the demo: equivalent to ∑ |δ
            <sub>k</sub>| being at most n<sup>½ + ε</sup>. Both bounds now hold as theorems. The identity checked in the readouts is the simplest piece
            of this: adding up e<sup>2πif</sup> over the fractions with one fixed denominator k gives μ(k), so over the
            whole sequence the cosines add up to M(n) + 1.
          </p>
          <p>
            The sequence carries the name of John Farey, a geologist who described the mediant property in a letter of
            1816 without proof. Charles Haros had found and proved it in 1802, and Augustin-Louis Cauchy, reading
            Farey’s letter, supplied a proof and attached Farey’s name.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One Number at a Time"
          theme="fuchsia"
          description={
            <p>
              Type a number, or tap one of the suggestions, and see its divisors weighed against two bounds. Then raise
              the count of colossally abundant numbers and watch the lime points climb towards the rose line without
              touching it.
            </p>
          }
        />
        <OneNumberAtATime />
        <DeepDive title="Robin, Lagarias and Other Disguises" accentColor="fuchsia">
          <p>
            Thomas Grönwall proved in 1913 that the largest values of σ(n)/(n ln ln n) approach e<sup>γ</sup> = 1.781…,
            where γ is Euler’s constant: the limit superior is exactly e<sup>γ</sup>. That is a theorem and needs no
            hypothesis. The Riemann hypothesis is about which side the limit is approached from. Srinivasa Ramanujan
            studied numbers with many divisors in his paper on highly composite numbers of 1915, and in a part of that
            work that stayed unpublished until 1997 he showed that the hypothesis makes σ(n)/n stay below e
            <sup>γ</sup> ln ln n for all large n, by a margin of at least about 1.39/√(ln n). Guy Robin made it an equivalence in
            1984: the inequality for every n &gt; 5,040 is the hypothesis, and had the hypothesis failed the
            inequality would have failed infinitely often. Since November 2026 Robin’s inequality and Ramanujan’s
            margin are theorems.
          </p>
          <p>
            The numbers that test the inequality hardest are the ones with the largest σ(n)/n for their size. Leonidas
            Alaoglu and Paul Erdős studied them in 1944, as the superabundant and colossally abundant numbers;
            their prime exponents never increase from one prime to the next, which is why they can be written down
            without a search. Jeffrey Lagarias’s form (2002) replaces ln ln n by the harmonic number H<sub>n</sub>,
            which removes the exceptions: his inequality holds for every n ≥ 1.
          </p>
          <p>
            There are many more, each proved equivalent to the hypothesis and so each now true. Xian-Jin Li (1997): every λ<sub>n</sub> is non-negative. Bertil Nyman and Arne
            Beurling (1950 and 1955): the constant function 1 on the interval from 0 to 1 can be approximated
            arbitrarily well, in mean square, by combinations of the fractional parts of θ/x; Luis Báez-Duarte (2003)
            showed that the dilations θ = 1/k for whole numbers k are enough. Andreas Speiser (1934): the derivative ζ′
            has no zeros in the left half of the critical strip. André Weil: a certain sum over zeros, which his
            explicit formula rewrites as a sum over primes, is never negative for any test function of a suitable form.
          </p>
          <p>
            Every one of these was exactly as hard as the original. A disguise is a proof that two statements stand
            or fall together, and in November 2026 they all stood: the machine-checked proof of the hypothesis made
            each of them a theorem at once. None of them had given a way in during the 167 years the hypothesis was
            open (See also:{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              What Is Actually Known
            </Link>
            ). Their value is in showing how much of mathematics the question touches: random walks, determinants,
            the spacing of fractions, divisors, approximation in function spaces.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            The Riemann hypothesis is equivalent to Mertens’ function M(x) growing no faster than x<sup>½ + ε</sup>,
            much as a walk of coin flips does.
          </li>
          <li>
            It is equivalent to the Farey fractions being almost evenly spaced: the total displacement D(n) grows no
            faster than n<sup>½ + ε</sup>.
          </li>
          <li>
            It is equivalent to σ(n) &lt; e<sup>γ</sup> n ln ln n for every n &gt; 5,040, so a single whole number
            could have disproved it.
          </li>
          <li>
            Each form stood or fell with the original. The hypothesis was proved in November 2026, so every one of
            them is now a theorem.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
