import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WhatIsProved } from '@/components/BSD/Status/WhatIsProved';
import { SixtyYearsOfEvidence } from '@/components/BSD/Status/SixtyYearsOfEvidence';
import { WhatAProofWouldBring } from '@/components/BSD/Status/WhatAProofWouldBring';

export const metadata: Metadata = {
  title: 'Where It Stands | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'When L(E, s) vanishes at most once at s = 1 the rank is known to be what the conjecture predicts and Sha is finite; the rank statement holds for most curves; the full formula is proved for thousands of curves. In December 2026 a Lean proof of the rank part for every curve passed an independent check; it is not yet refereed, and the full formula is still open. Drag through sixty years of theorems, computations and claims.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function WhereItStandsPage() {
  return (
    <BsdPageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="amber">
        <p>
          For decades the conjecture was proved only where L(E, s) vanishes at most once at s = 1. On 19 December 2026 OpenAI posted a proof, written in Lean, that for
          every elliptic curve over ℚ the rank is the order of vanishing and Sha is finite. An independent check confirmed that the computer accepts it; mathematicians have
          not yet refereed it. The full formula, which predicts the leading coefficient and the order of Sha, is still open in general. This is the state as of 23
          December 2026.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="What Is Proved"
          theme="amber"
          description={
            <p>
              Drag the date from 1963 to December 2026, or press Play, and watch the map fill in as theorems arrive. Violet cells rest on the new Lean proof. Select a cell for the theorems behind it, and a curve
              to see what is proved about it beside its L-function computed live.
            </p>
          }
        />
        <WhatIsProved />
        <DeepDive title="Ranks 0 and 1, the wall at rank 2, and the Lean proof" accentColor="amber">
          <p>
            <strong>The proved cases.</strong> Modularity (Wiles, Taylor–Wiles 1995; Breuil, Conrad, Diamond and Taylor 2001) makes every elliptic curve over ℚ the
            image of a modular curve, so L(E, s) has an analytic continuation and Heegner points exist. Gross and Zagier (1986) showed that the derivative of an
            L-function at the centre is a non-zero multiple of the height of a Heegner point; so when L vanishes to order exactly 1, that point has infinite order and
            the rank is at least 1. Kolyvagin (1988–89) then used a whole system of Heegner points over larger fields, an Euler system, to bound the Selmer group from
            above: the rank is at most 1 and Sha is finite. For analytic rank 0 the same argument runs through an auxiliary twist whose L-function vanishes once.
            Together: analytic rank 0 or 1 implies rank = analytic rank and Sha finite, for every curve over ℚ. See also{' '}
            <Link href="/birch-swinnerton-dyer/heegner-points" className={LINK}>
              Heegner Points
            </Link>
            .
          </p>
          <p>
            <strong>The full formula, prime by prime.</strong> Finiteness of Sha is not its order. The formula is proved one prime at a time: the p-part of both
            sides agree. Iwasawa theory supplies this, through the main conjectures proved by Skinner and Urban (2014) for good ordinary primes and extended since
            (Jetchev, Skinner and Wan in rank 1; Burungale, Skinner, Tian and Wan at supersingular primes, in a 2024 preprint). For a particular curve the finitely many remaining primes
            can be checked by computer, which is how Miller, Creutz and Miller proved the whole formula for every curve of rank 0 or 1 and conductor below 5000.
          </p>
          <p>
            <strong>Why rank 2 was out of reach.</strong> A Heegner point is one point. When L vanishes to order 2 or more, the Gross–Zagier formula says the Heegner
            point has height zero, so it is a point of finite order and the argument has nothing to start from. Euler systems bound Selmer groups, but only when fed
            a non-vanishing input: a point of infinite order, or a non-zero L-value. Nobody knew how to produce two independent points from analytic data, so for
            analytic rank 2 or more there was no theorem. For particular curves both sides could still be computed: 389a1 has two independent points and a descent shows
            its rank is 2, and its L-function has an exact zero at s = 1 with a non-zero second derivative; Buhler, Gross and Zagier proved that the L-function of
            5077a1 vanishes to order exactly 3. But no curve had been proved to have analytic rank 4 or more, and no curve of analytic rank 2 or more was known to have
            a finite Sha.
          </p>
          <p>
            <strong>The Lean proof of December 2026.</strong> On 19 December 2026 OpenAI posted{' '}
            <a href="https://github.com/openai/math/blob/main/history.md#december-19-2026" target="_blank" rel="noreferrer" className={LINK}>
              four manuscripts and a proof in Lean
            </a>
            , nearly three million lines long. In Lean a computer checks every step, so what is left for people to judge is whether the statements say what they should, and
            what the argument means. Andrew Sutherland of MIT{' '}
            <a href="https://math.mit.edu/~drew/openai-bsd/" target="_blank" rel="noreferrer" className={LINK}>
              ran it independently
            </a>
            , and all 48 of his checks passed. For every elliptic curve over ℚ it proves that the rank equals the order of vanishing and that Sha is finite; along
            the way it proves the Riemann hypothesis for these L-functions. It also covers the finiteness of Sha for abelian varieties over number fields, and the full
            formula over global function fields.
          </p>
          <p>
            <strong>What it leaves open.</strong> The Lean proof does not give the leading coefficient for curves over ℚ, so the order of Sha is still a prediction for
            most curves, and the last two rows of the map stay as they were. OpenAI’s papers claim more than the Lean proof covers. None of it has been refereed yet.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sixty Years of Evidence"
          theme="amber"
          description={
            <p>
              Drag along the timeline, or press Play, and read each event as it arrives. Switch kinds of event on and off, and watch the count of curves with the
              full formula proved.
            </p>
          }
        />
        <SixtyYearsOfEvidence />
        <DeepDive title="A conjecture found by computer" accentColor="amber">
          <p>
            <strong>Discovered by machine.</strong> Among the Millennium Prize problems this one is unusual: it was found in data. Birch and Swinnerton-Dyer counted
            points modulo primes on the EDSAC 2 computer in Cambridge and saw the products of N<sub>p</sub>/p grow like a power of log X equal to the rank (Notes on
            elliptic curves I and II, 1963 and 1965). The precise formula, with the period, regulator, Tamagawa numbers, torsion and Sha, was refined to fit the
            numbers. See also{' '}
            <Link href="/birch-swinnerton-dyer/the-experiment" className={LINK}>
              The Experiment
            </Link>
            .
          </p>
          <p>
            <strong>Tables.</strong> Cremona’s tables now list every elliptic curve over ℚ of conductor up to 500,000, with its rank, generators, and the order of
            Sha the formula predicts; the LMFDB holds them and more. Up to conductor 500,000, 243,527 curves have a predicted Sha larger than 1, and the largest
            found up to conductor 410,000 is 5625 = 75², a perfect square, as Cassels’s pairing requires of a finite Sha. These are checks, not proofs: for a curve of
            rank 2 or more the order of Sha in the tables is a prediction, even now that a Lean proof says Sha is finite.
          </p>
          <p>
            <strong>Proofs by computer.</strong> Grigorov, Jorza, Patrikis, Stein and Tarniţă (2009) verified the formula for the curves of conductor at most 1000 and
            rank at most 1, apart from a few small primes; Miller (2011) and Creutz and Miller (2012) finished every curve of rank 0 or 1 and conductor below 5000.
            Banwait and Huang (2026, preprint) turned the hypotheses of the newest theorems into an algorithm and found every curve of conductor up to 500,000 with
            infinitely many quadratic twists satisfying the full conjecture.
          </p>
          <p>
            <strong>Claims.</strong> Claimed proofs appear regularly. One posted to Cambridge Open Engage on 1 December 2025, not peer reviewed, is now marked
            retracted there, its notice citing a dispute over authorship. The proof of 19 December 2026 is of a different kind, because anyone can have a computer check it.
          </p>
          <p>
            <strong>The prize.</strong> In a{' '}
            <a href="https://www.claymath.org/news/millennium-prize-problems-update-2/" target="_blank" rel="noreferrer" className={LINK}>
              statement of 23 December 2026
            </a>{' '}
            the Clay Mathematics Institute called the release “an event of comparable importance” to the Lean proof of the Riemann hypothesis a month before, and said
            that the journey “to the required state of rigorous human understanding will undoubtedly be arduous”. It now marks the problem as active. No prize has been awarded:
            the rules ask for publication, at least two years, and general acceptance by mathematicians.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What a Proof Brings"
          theme="amber"
          description={
            <p>
              Choose an n and see what Tunnell’s counts prove on their own and what the rank part of the conjecture adds, then run every n up to 1000. The other tabs show
              what it settles for each curve, and where a counterexample would have had to sit: drag the hypothetical curve.
            </p>
          }
        />
        <WhatAProofWouldBring />
        <DeepDive title="The problem, and its relatives" accentColor="amber">
          <p>
            <strong>The official problem.</strong> The Clay Mathematics Institute announced the seven Millennium Prize problems in Paris on 24 May 2000, with US $1
            million for each. The problem description for this one is by Andrew Wiles: it asks for a proof that the rank of E(ℚ) equals the order of vanishing of
            L(E, s) at s = 1, and describes the refined formula for the leading coefficient, Sha included. See also{' '}
            <Link href="/birch-swinnerton-dyer/the-question" className={LINK}>
              Triangles, Curves and a Prize
            </Link>{' '}
            for the congruent number problem.
          </p>
          <p>
            <strong>Consequences.</strong> Tunnell (1983) showed that if n is congruent then his counts satisfy A = 2B; the converse is a consequence of the
            rank part of the conjecture for the single curve y² = x³ − n²x, so a proof decides every n by a finite count. Finiteness of Sha makes the rank computable by
            searching for points and running descents until the bounds meet. The Lean proof of December 2026 covers both.
          </p>
          <p>
            <strong>Parity.</strong> T. and V. Dokchitser (2010) proved the p-parity conjecture for every curve over ℚ and every prime p: the parity of the
            p<sup>∞</sup>-Selmer rank equals the parity of the analytic rank. If Sha is finite, the rank and the order of vanishing are therefore even or odd
            together, which is why published theorems rule out odd gaps on the board in the last tab unless Sha is infinite. Converse theorems of Skinner and of Zhang (2014) go the
            other way in rank 1, and Burungale and Tian (2026) proved a rank-zero converse for curves with complex multiplication.
          </p>
          <p>
            <strong>Generalisations.</strong> Bloch and Kato’s Tamagawa number conjecture extends the formula to L-functions of motives, and Goldfeld conjectured that
            in a family of quadratic twists half the curves have analytic rank 0 and half rank 1; Burungale and Tian’s theorem, with Smith’s work, gives the
            rank-zero half for the congruent number family. See also{' '}
            <Link href="/birch-swinnerton-dyer/how-ranks-behave" className={LINK}>
              How Ranks Behave
            </Link>{' '}
            and, for the closest neighbouring problem,{' '}
            <Link href="/hodge-conjecture/where-it-stands" className={LINK}>
              where the Hodge conjecture stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>If L(E, s) vanishes at most once at s = 1, the rank equals that order and Sha is finite, for every curve over ℚ.</li>
          <li>The full formula is proved for every curve of rank 0 or 1 and conductor below 5000, and (in a 2024 preprint) for infinite families; not in general.</li>
          <li>A Lean proof posted on 19 December 2026, and checked independently, extends this to every curve whatever the order of vanishing. It is not yet refereed.</li>
          <li>That is enough to decide congruent numbers by Tunnell’s counts and to make every rank computable. The full formula over ℚ is still open.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
