import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheRaceLiAlwaysWins } from '@/components/Riemann/Evidence/TheRaceLiAlwaysWins';
import { MertensWasWrong } from '@/components/Riemann/Evidence/MertensWasWrong';
import { TheNearMiss } from '@/components/Riemann/Evidence/TheNearMiss';

export const metadata: Metadata = {
  title: 'When Evidence Misleads | Riemann Hypothesis | MathAtlas',
  description:
    'More than ten trillion zeros of the zeta function have been checked and every one is on the critical line. Meet three patterns in number theory that held in every computation and then failed, follow them with zeros your browser finds, and see why that evidence was never a proof of the Riemann hypothesis, which was proved in 2026 by other means.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function EvidenceAndItsLimitsPage() {
  return (
    <RiemannPageLayout slug="evidence-and-its-limits">
      <PageHeader title="When Evidence Misleads" theme="fuchsia">
        <p>
          More than ten trillion zeros have been checked, and every one is on the critical line. In most sciences that
          would settle the matter. In number theory it does not: this is a field full of patterns that held in every
          case anyone could compute and then failed at numbers too large to write down. This lesson meets three of
          them and asks what the evidence for the Riemann hypothesis was ever worth. The hypothesis was proved in
          November 2026, and the proof did not come from computing more zeros.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Race li(x) Always Wins"
          theme="fuchsia"
          description={
            <p>
              The amber band is every x up to ten million: li(x) is ahead throughout. Press the buttons for the
              region near 1.4 × 10<sup>316</sup> and slide K to see what the browser’s zeros say about a place no
              sieve will ever reach.
            </p>
          }
        />
        <TheRaceLiAlwaysWins />
        <DeepDive title="Littlewood’s Theorem and Skewes’s Numbers" accentColor="fuchsia">
          <p>
            In every table of primes ever made, li(x) is larger than π(x). Gauss and Riemann both took this to be a
            permanent feature. The explicit formula shows where the lead comes from. Riemann’s formula counts prime
            powers p<sup>k</sup> with weight 1/k, so to isolate the primes one has to take the squares of primes back
            out, at weight ½, and there are about li(√x) of those. After dividing by √x/ln x, that correction is the
            constant −1 in
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            (π(x) − li(x)) · ln x / √x ≈ −1 − 2 ∑<sub>γ &gt; 0</sub> sin(γ ln x)/γ
          </p>
          <p>
            which is the leading part of what the demo plots (it keeps more terms, listed under the chart). The
            formula in this form uses the fact that the zeros are on the line. The sum over zeros averages to zero, so li(x)
            leads by one unit on this scale, and the waves 2 sin(γu)/γ are individually much smaller than 1: the
            first is 0.14 high. To overcome the −1, many waves have to peak at once.
          </p>
          <p>
            That they sometimes do is a theorem. John Littlewood proved in 1914 that π(x) − li(x) changes sign
            infinitely often, by an argument that gives no idea where. Stanley Skewes, his student, gave the first
            bound in 1933: assuming the Riemann hypothesis, as one then had to, a crossing below e
            <sup>e<sup>e<sup>79</sup></sup></sup>, which is less than 10<sup>10<sup>10<sup>34</sup></sup></sup>; in
            1955, without the hypothesis, a far larger bound. For a time these were the largest numbers to have played a part in a proof. Sherman Lehman
            (1966) found the method still in use: average the formula against a narrow Gaussian, which makes the sum
            over zeros converge quickly, and bound everything left out. With it Carter Bays and Richard Hudson (2000)
            found a crossing near 1.39822 × 10<sup>316</sup> using a million zeros, and Yannick Saouter and Patrick
            Demichel (2010) another slightly lower, below e<sup>727.9513468</sup> ≈ 1.397 × 10<sup>316</sup>.
            Whether that is the first crossing is not proved. It is proved that there is none below 10<sup>19</sup>{' '}
            (Jan Büthe).
          </p>
          <p>
            How often is π(x) ahead? Michael Rubinstein and Peter Sarnak (1994) showed that, if the hypothesis holds
            and the heights γ satisfy no linear relation with rational coefficients, the set of x with π(x) &gt; li(x)
            has a logarithmic density, meaning a proportion measured in ln x, and they computed it: about 0.00000026.
            The demo repeats their computation with the browser’s zeros. The first assumption has been a theorem
            since November 2026. The second, the linear independence of the heights, is still a conjecture, so
            the density is still conditional. The lesson for evidence is the size of the numbers: a
            statement checked for every x up to 10<sup>19</sup> is false, and it is false because the sum that
            governs it has thousands of terms that almost never agree. See also:{' '}
            <Link href="/riemann-hypothesis/the-prime-staircase" className={LINK}>
              The Prime Staircase
            </Link>
            , for li(x) against π(x), and{' '}
            <Link href="/riemann-hypothesis/primes-from-zeros" className={LINK}>
              Primes from Zeros
            </Link>
            , for the explicit formula.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Mertens Was Wrong"
          theme="fuchsia"
          description={
            <p>
              The amber band stays well inside the rose lines at ±√x for every x up to ten million. Raise K, then
              press Search and try to find a place where the waves from the zeros line up and break the bound.
            </p>
          }
        />
        <MertensWasWrong />
        <DeepDive title="A Conjecture Stronger Than the Hypothesis" accentColor="fuchsia">
          <p>
            M(x) adds up the Möbius function μ(n) for n ≤ x: +1 for a product of an even number of distinct primes,
            −1 for an odd number, 0 if a square divides n. The Riemann hypothesis is equivalent to M(x) growing more
            slowly than x<sup>½ + ε</sup> for every ε &gt; 0. In 1885 Thomas Stieltjes announced a proof that M(x)/√x
            stays bounded, which would have settled the hypothesis; no proof ever appeared. In 1897 Franz Mertens
            tabulated M(x) up to 10,000 and proposed |M(x)| &lt; √x. Past the first few dozen x and up to 10<sup>16</sup>,
            the ratio has never been seen outside about ±0.6.
          </p>
          <p>
            The formula in the demo shows why the bound is too much to ask. The hypothesis is now a theorem; if in
            addition the zeros are simple, which is not proved,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            M(x)/√x = 2 ∑<sub>γ &gt; 0</sub> Re[x<sup>iγ</sup> / (ρ ζ′(ρ))] + O(1/√x)
          </p>
          <p>
            and the sizes 2/|ρ ζ′(ρ)| of the waves add up to infinity, though very slowly. Albert Ingham showed in
            1942 that if the heights γ are linearly independent over the rationals then the waves can be brought as
            nearly into step as one likes, so M(x)/√x is unbounded. In 1985 Andrew Odlyzko and Herman te Riele made
            a weaker version of that rigorous. They needed a single u = ln x at which the 70 largest waves nearly
            all peak together, which is a problem of approximating many real numbers at once by fractions with a
            common denominator. The tool was the lattice basis reduction algorithm of Arjen Lenstra, Hendrik Lenstra
            and László Lovász, published three years earlier. The result is that M(x)/√x exceeds 1.06 somewhere and
            falls below −1.009 somewhere. Nobody has exhibited such an x. The first one lies above 10<sup>16</sup>{' '}
            (Greg Hurst) and below about exp(1.96 × 10<sup>19</sup>) (Seungki Kim and Phong Nguyen, 2024), down from
            exp(1.59 × 10<sup>40</sup>) in 2006.
          </p>
          <p>
            What is left? It is widely believed, and not proved, that M(x)/√x is unbounded; Steven Gonek conjectured
            that its largest values grow like (ln ln ln x)<sup>5/4</sup>, and Nathan Ng (2004) gave a heuristic for
            that. Between 10<sup>16</sup> and the bound above, that function rises only from about 1.4 to about 5.
            The weak Mertens conjecture, that the average of (M(x)/x)² against dx grows no faster than ln x, is
            still open; it implies the hypothesis, which is now known, and that every zero is simple, which is
            not. A bound verified over sixteen
            orders of magnitude failed because the function in charge is an iterated logarithm. See also:{' '}
            <Link href="/riemann-hypothesis/disguises" className={LINK}>
              The Hypothesis in Disguise
            </Link>
            , for the Möbius function as a random walk, and{' '}
            <Link href="/p-versus-np/cryptography" className={LINK}>
              Cryptography
            </Link>{' '}
            in P versus NP, where lattice problems reappear.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Near Miss"
          theme="fuchsia"
          description={
            <p>
              Press Play and zoom in on a place where the curve seems to touch the axis without crossing, which the
              hypothesis, now a theorem, forbids. Then lower the threshold to find other close pairs, and look at how little of the
              scale that matters has ever been computed.
            </p>
          }
        />
        <TheNearMiss />
        <DeepDive title="What the Evidence Is Worth" accentColor="fuchsia">
          <p>
            Derrick Lehmer’s computations of 1956, which reached the first 25,000 zeros, met zeros number 6,709 and
            6,710 only 0.038 apart, with Z rising to 0.004 between them. The hypothesis makes Z′/Z monotonic
            between consecutive zeros (for t beyond a small bound), so Z cannot have a positive local minimum or a
            negative local maximum. An arch that stopped short of the axis would therefore have been a
            counterexample, and this one clears it by very little. Was that alarming? If the zeros are spaced like the eigenvalues of
            large random Hermitian matrices, as Montgomery’s conjecture and Odlyzko’s computations suggest, the
            chance that a gap is below a small fraction δ of the mean is about 1.08 δ³. For δ = 0.042 and ten thousand
            zeros that predicts about one such pair, which is what the scan finds. That is a heuristic, and it says
            close pairs are expected. See also:{' '}
            <Link href="/random-matrix/riemannium" className={LINK}>
              Riemannium
            </Link>{' '}
            in Random Matrix Theory.
          </p>
          <p>
            The deeper worry is about scale. The quantities that control rare behaviour of ζ on the line, such as
            S(T) and ln |ζ(½ + iT)|, have typical size √(ln ln T) by a theorem of Atle Selberg. From Gram’s
            calculation in 1903 to the rigorous verification by David Platt and Timothy Trudgian in 2021, which
            covers every zero up to height 3 × 10<sup>12</sup>, ln ln T has gone from about 1.4 to about 3.4. In
            that range |S(T)| has never been found much larger than 3, yet it is known to be unbounded. David Farmer
            argued in 2022 that the zeta function within reach of computers is not representative of the function
            at large heights. The same observation cut both ways: it weakened the numerical case for the hypothesis
            and equally the case that near misses were a sign of trouble.
          </p>
          <p>
            What the computations did establish is specific: the first 1.2 × 10<sup>13</sup> zeros are on the line and
            simple, and the statistics of zeros near the 10<sup>22</sup>-nd, computed by Andrew Odlyzko, match the
            random-matrix prediction closely. What most number theorists found persuasive before the proof was
            structural instead. The analogue of the hypothesis was already a theorem for curves over finite fields
            (André Weil) and for varieties in general (Pierre Deligne, 1974). Many other L-functions show the same
            behaviour in every computation. And consequences of the hypothesis kept being proved by other means.
            See also:{' '}
            <Link href="/riemann-hypothesis/where-it-is-true" className={LINK}>
              Where the Hypothesis Is a Theorem
            </Link>{' '}
            and{' '}
            <Link href="/riemann-hypothesis/the-family" className={LINK}>
              A Family of Zeta Functions
            </Link>
            .
          </p>
          <p>
            There have always been sceptics. Littlewood wrote in 1962 that he believed the hypothesis false and saw
            no reason for it to be true. Aleksandar Ivić set out reasons for doubt in 2003, Lehmer’s phenomenon
            among them. Richard Guy’s “strong law of small numbers” (1988) is the general warning: there aren’t
            enough small numbers to meet the many demands made of them, and in this problem every number that has
            ever been computed is small. No amount of such evidence could settle the hypothesis, and none did. It
            was proved in November 2026 by a machine-checked argument about every zero at once, and not by
            computing more of them. The sceptics were wrong about the answer and right about the evidence. See
            also:{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              What Is Actually Known
            </Link>{' '}
            and{' '}
            <Link href="/riemann-hypothesis/counting-zeros" className={LINK}>
              Proving There Are No Others
            </Link>
            , for S(T) and Turing’s method.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            li(x) &gt; π(x) for every x up to 10<sup>19</sup>, yet the lead changes infinitely often (Littlewood,
            1914), with a crossing located near 1.4 × 10<sup>316</sup>.
          </li>
          <li>
            Mertens’s bound |M(x)| &lt; √x holds up to 10<sup>16</sup> and is false (Odlyzko and te Riele, 1985); no
            counterexample has been exhibited.
          </li>
          <li>
            Zeros 6,709 and 6,710 nearly fail to be on the line: the arch of Z between them is 0.004 high, which
            random-matrix statistics suggest is ordinary.
          </li>
          <li>
            The behaviour of ζ is governed by √(ln ln T), which has barely moved in a century of computing, so the
            numerical evidence was weaker than its size suggests. It could never have settled the hypothesis, and
            the proof of November 2026 did not come from computing more zeros.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
