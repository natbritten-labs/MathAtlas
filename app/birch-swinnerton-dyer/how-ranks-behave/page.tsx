import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HalfAndHalf } from '@/components/BSD/Ranks/HalfAndHalf';
import { SelmerStatistics } from '@/components/BSD/Ranks/SelmerStatistics';
import { RecordRanks } from '@/components/BSD/Ranks/RecordRanks';

export const metadata: Metadata = {
  title: 'How Ranks Behave | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'Compute 122 quadratic twists of an elliptic curve live and watch about half land on root number −1 and rank 1, the rest mostly on rank 0. Sample the Poonen–Rains model of Selmer groups, follow the Bhargava–Shankar averages to a bound on the average rank, and meet the record curves of rank at least 28 and 29.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function HowRanksBehavePage() {
  return (
    <BsdPageLayout slug="how-ranks-behave">
      <PageHeader title="How Ranks Behave" theme="amber">
        <p>
          Most elliptic curves should have rank 0 or 1, half each, and curves of higher rank should be rare. That prediction, and the Birch
          and Swinnerton-Dyer conjecture itself, are now known to hold for a positive proportion of curves, thanks to counting arguments that
          average over all curves at once.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Half and Half"
          theme="amber"
          description={
            <p>
              Watch the twists of a curve arrive one by one, each with its conductor, sign and analytic rank computed from point counts. About
              half land in the lower row, with root number −1 and nearly all of rank 1; the upper row is mostly rank 0, with a few of rank 2.
            </p>
          }
        />
        <HalfAndHalf />
        <DeepDive title="Twists, root numbers and Goldfeld’s conjecture" accentColor="amber">
          <p>
            <strong>A family of curves.</strong> For a curve y² = f(x) and a fundamental discriminant d, the twist E<sub>d</sub> is dy² = f(x),
            written in the demo as y² = x³ − 27c<sub>4</sub>d²x − 54c<sub>6</sub>d³. Modulo a good prime p its surplus a<sub>p</sub> is the
            original one times the sign (d/p), so its L-series is Σ a(n)χ<sub>d</sub>(n)n<sup>−s</sup>. The demo finds each twist’s conductor
            and root number w by testing the functional equation Λ(s) = w·Λ(2 − s) at the candidate conductors N·d², N·d²/gcd(N, d) and N·|d|:
            the right pair satisfies it to 10<sup>−11</sup> or better, the others fail by more than 10<sup>−4</sup>. When d shares no factor with N,
            the sign obeys the rule w(E<sub>d</sub>) = w(E)·χ<sub>d</sub>(−N), and the tests check that every computed sign agrees.
          </p>
          <p>
            <strong>Parity.</strong> The root number is the sign of the functional equation, so when w = −1 the L-function is forced to vanish
            at s = 1, to odd order, and when w = +1 the order is even: w = (−1)<sup>analytic rank</sup> always. The parity conjecture says the
            same for the rank itself, w = (−1)<sup>rank</sup>; it follows from the rank part of the Birch and Swinnerton-Dyer conjecture, so the
            Lean proof of December 2026 covers it, but no published theorem does in general. As d varies, χ<sub>d</sub>(−N) is +1 and −1 about equally often, so half the twists have odd analytic rank.
          </p>
          <p>
            <strong>Goldfeld’s conjecture.</strong> In 1979 Dorian Goldfeld conjectured that in a family of quadratic twists the average
            analytic rank is ½: half the twists rank 0, half rank 1, and those of rank 2 or more a vanishing proportion as |d| grows. This
            “minimalist” picture, that a curve has the smallest rank its root number allows unless something forces more, is supported by the
            random-matrix philosophy of Katz and Sarnak, which models the zeros of L-functions near s = 1 by eigenvalues of random matrices
            (see also the{' '}
            <Link href="/random-matrix" className={LINK}>
              Random Matrix Theory
            </Link>{' '}
            module). The rank-2 twists in the demo are real, but their share should shrink as the family grows. Ranks 0 and 1 shown here are
            proved (Gross–Zagier and Kolyvagin); the rank-2 entries are orders of vanishing seen numerically, and no published theorem gives
            their ranks.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Selmer Statistics"
          theme="amber"
          description={
            <p>
              Press Play to sample random matrices and watch their histogram settle onto the predicted bars, and the running average of the size
              onto p + 1. Then switch to what is proved and choose n to see how an average size turns into a bound on the average rank.
            </p>
          }
        />
        <SelmerStatistics />
        <DeepDive title="Selmer groups, Bhargava and Shankar, and the 66.48%" accentColor="amber">
          <p>
            <strong>A computable upper bound.</strong> For a whole number n, the n-Selmer group Sel<sub>n</sub>(E) is a finite group that can be
            computed from local information at finitely many primes. It contains E(ℚ)/nE(ℚ), which has at least n<sup>r</sup> elements for a
            curve of rank r, and the rest of it is accounted for by the n-torsion of the Tate–Shafarevich group (see{' '}
            <Link href="/birch-swinnerton-dyer/the-missing-points" className={LINK}>
              The Missing Points
            </Link>
            ). So the rank is at most log<sub>n</sub>|Sel<sub>n</sub>|, and for a prime p the rank is at most the dimension of Sel<sub>p</sub>{' '}
            over 𝔽<sub>p</sub>.
          </p>
          <p>
            <strong>The Poonen–Rains model (2012).</strong> Bjorn Poonen and Eric Rains modelled Sel<sub>p</sub> as the intersection of two random
            maximal isotropic subspaces of a large quadratic space over 𝔽<sub>p</sub>, and derived the distribution in the demo:
            Prob(dim = n) = ∏<sub>j≥0</sub>(1 + p<sup>−j</sup>)<sup>−1</sup> ∏<sub>j=1…n</sub> p/(p<sup>j</sup> − 1). By Euler’s identity
            Σ q<sup>n(n−1)/2</sup>z<sup>n</sup>/((1 − q)⋯(1 − q<sup>n</sup>)) = ∏<sub>j≥0</sub>(1 + zq<sup>j</sup>) with q = 1/p, the
            probabilities add up to 1 (z = 1) and the mean size is p + 1 (z = p). The simulation uses a simpler random object with the same
            limiting law: adding a random row and column to an alternating matrix over 𝔽<sub>p</sub> with kernel of dimension k lowers it to
            k − 1 with probability 1 − p<sup>−k</sup> and raises it to k + 1 with probability p<sup>−k</sup>, and the balance of this walk gives
            exactly the ratios p/(p<sup>k+1</sup> − 1) between neighbouring bars. The tests check the walk against every alternating matrix over
            𝔽<sub>2</sub> up to size 6.
          </p>
          <p>
            <strong>What is proved.</strong> Ordering all curves by the size of their coefficients, Manjul Bhargava and Arul Shankar proved that
            the average size of Sel<sub>n</sub> is σ(n), the sum of the divisors of n, for n = 2, 3, 4 and 5: averages 3, 4, 7 and 6. Their
            method counts integral points in regions of spaces of forms, binary quartic forms for n = 2 and ternary cubic forms for n = 3, by
            the geometry of numbers. Since n<sup>r</sup> ≤ |Sel<sub>n</sub>|, an average size bounds the average rank; the chord in the demo
            gives 1.05 from Sel<sub>5</sub>, and their sharper argument gives at most 0.885, so the average rank is finite. Combining such
            counts with Skinner–Urban’s work on the main conjecture of Iwasawa theory and with Gross–Zagier–Kolyvagin, positive proportions of
            curves were shown to have rank 0 and rank 1, with analytic rank equal to rank; Bhargava, Skinner and Zhang (2014) pushed the share
            known to satisfy the rank part of the conjecture to at least 66.48%. The rest, up to a third of all curves, has only the Lean proof of December 2026,
            which is not yet refereed (see{' '}
            <Link href="/birch-swinnerton-dyer/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Record Ranks"
          theme="amber"
          description={
            <p>
              Click each of the five curves to compute its L-function and see the order of vanishing match its number of independent points;
              notice how fast the conductor climbs with the rank. Then open the record ranks, far above anything the computer can check this way.
            </p>
          }
        />
        <RecordRanks />
        <DeepDive title="Why high rank is rare, and whether ranks are bounded" accentColor="amber">
          <p>
            <strong>Finding high rank.</strong> Curves of large rank are not found by searching at random: Jean-François Mestre and later Noam
            Elkies built families of curves forced to carry many rational points, then searched those families for a member where the points
            stay independent. Elkies found a curve of rank at least 28 in 2006; in 2024 Elkies and Zev Klagsbrun found one of rank at least
            29. Among the curves of small conductor, rank 4 first appears at conductor 234446, and nobody knows the smallest conductor of rank 5
            or higher.
          </p>
          <p>
            <strong>Bounded or not?</strong> For a long time most experts expected ranks to be unbounded, partly because the records kept rising.
            In 2019 Jennifer Park, Bjorn Poonen, John Voight and Melanie Matchett Wood proposed a probabilistic heuristic that predicts the
            opposite: ranks are bounded, and only finitely many curves have rank above 21. It is a prediction, not a theorem. It does not
            contradict the records of 28 and 29, since it predicts finitely many curves above rank 21, not none.
          </p>
          <p>
            <strong>What the conjecture says about them.</strong> For a record curve, the conjecture predicts that L(E, s) vanishes at s = 1 to
            order equal to its rank, at least 28 or 29. The demo’s method, seeing the lower Taylor coefficients vanish numerically, needs about
            √N terms of the series, and the conductors of these curves are far too large for that. Even for 389a1 and its rank 2, nothing is
            proved; the conjecture’s link between rank and analytic rank is known only when the order of vanishing is 0 or 1 (see{' '}
            <Link href="/birch-swinnerton-dyer/the-full-formula" className={LINK}>
              The Full Formula
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>In a family of twists about half the curves have root number −1, and most have the smallest rank their sign allows.</li>
          <li>Poonen and Rains predict the distribution of Selmer groups; its average size is p + 1, and the chord turns averages into rank bounds.</li>
          <li>Bhargava and Shankar proved average Selmer sizes 3, 4, 7, 6, so the average rank is at most 0.885.</li>
          <li>At least 66.48% of curves satisfy the rank part of the conjecture; records reach rank at least 29, and ranks may be bounded.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
