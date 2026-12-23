import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WieferichSearch } from '@/components/AbcConjecture/Wieferich/WieferichSearch';
import { SilvermanSplit } from '@/components/AbcConjecture/Wieferich/SilvermanSplit';
import { SquarefreeValues } from '@/components/AbcConjecture/Wieferich/SquarefreeValues';

export const metadata: Metadata = {
  title: 'Wieferich and Other Consequences | abc Conjecture | MathAtlas',
  description:
    'Search for the Wieferich primes 1093 and 3511 live, split 2ⁿ − 1 into its squarefree and powerful parts to follow Silverman’s proof that abc gives infinitely many non-Wieferich primes, and count squarefree values of polynomials against Granville’s prediction.',
};

const LINK = 'text-module hover:underline';

export default function WieferichPage() {
  return (
    <AbcConjecturePageLayout slug="wieferich-and-other-consequences">
      <PageHeader title="Wieferich and Other Consequences" theme="violet">
        <p>
          Fermat’s little theorem says 2<sup>p−1</sup> leaves remainder 1 on division by any odd prime p. Sometimes it leaves remainder 1 on division by p² as well.
          Arthur Wieferich showed in 1909 that such primes are tied to Fermat’s Last Theorem, and only two are known: 1093 and 3511. Without abc, nobody can prove that the rest,
          the primes that are not Wieferich primes, are infinite in number. Joseph Silverman proved in 1988 that the abc conjecture settles it, and this lesson
          follows his argument along with two other consequences: squarefree values of polynomials and, in a deep dive, Mordell’s conjecture.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Wieferich Search"
          theme="violet"
          description={<p>Test every prime up to a limit, in base 2, 3 or 5, and watch the Fermat quotients pile up evenly while the Wieferich primes appear one at a time.</p>}
        />
        <WieferichSearch />
        <DeepDive title="Where Wieferich primes came from" accentColor="violet">
          <p>
            <strong>Wieferich’s criterion.</strong> In 1909 Arthur Wieferich proved that if x<sup>p</sup> + y<sup>p</sup> = z<sup>p</sup> had a solution with p dividing
            none of x, y, z (the “first case” of Fermat’s Last Theorem), then 2<sup>p−1</sup> ≡ 1 mod p². Dmitry Mirimanoff added base 3 in 1910. So the first case
            held for every prime except possibly Wieferich primes, which at the time looked like a strong result: none was known.
          </p>
          <p>
            <strong>The two known ones.</strong> Waldemar Meissner found 1093 in 1913 and N. G. W. H. Beeger found 3511 in 1922. Computer searches since have pushed
            far beyond and found no third. If the Fermat quotient behaves like a random number modulo p, each prime is a Wieferich prime with chance about 1/p, and
            the sum of 1/p over primes grows like log log N: that predicts infinitely many Wieferich primes, but so few that a third may lie beyond any search.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Silverman’s Argument"
          theme="violet"
          description={
            <p>
              Factor 2ⁿ − 1, split it into the primes that divide it once and the rest, and check that every prime dividing it once fails the Wieferich test. Slide n
              to see the squarefree part take most of the digits.
            </p>
          }
        />
        <SilvermanSplit />
        <DeepDive title="The proof, assuming abc" accentColor="violet">
          <p>
            <strong>The lemma.</strong> Write 2ⁿ − 1 = u·v, where u is the product of the primes dividing 2ⁿ − 1 exactly once and v is the powerful rest. If p divides u
            and the order of 2 modulo p is d, then d divides both n and p − 1. If p were a Wieferich prime, 2<sup>p−1</sup> ≡ 1 mod p² would force the order of 2
            modulo p² to be d as well, so p² would divide 2<sup>d</sup> − 1 and hence 2ⁿ − 1, contradicting that p divides it once. So every prime of u is a
            non-Wieferich prime.
          </p>
          <p>
            <strong>Where abc enters.</strong> Apply abc to 1 + (2ⁿ − 1) = 2ⁿ. The radical is 2·rad(u)·rad(v) ≤ 2u√v, because every prime of the powerful number v
            appears at least squared. abc gives 2u√v ≫ 2<sup>n(1−ε)</sup>, and with v = (2ⁿ − 1)/u this becomes u ≫ 2<sup>n(1−2ε)</sup>: almost all of 2ⁿ − 1 is
            squarefree. Silverman (Journal of Number Theory, 1988) turned this into a count: abc implies that there are at least a constant times log x
            non-Wieferich primes up to x, in every base a ≥ 2. Unconditionally, nothing like this is known.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Squarefree Values of Polynomials"
          theme="violet"
          description={
            <p>
              How often is f(n) squarefree? Count exactly for each n up to N and compare with the prediction from counting the roots of f modulo p² for every prime p.
            </p>
          }
        />
        <SquarefreeValues />
        <DeepDive title="Granville, Erdős–Woods and Mordell" accentColor="violet">
          <p>
            <strong>Squarefree values.</strong> A value f(n) fails to be squarefree when some p² divides it. Small primes are handled by sieving; the trouble is a
            large prime p whose square divides f(n). Andrew Granville showed in 1998 that abc rules this out often enough: f(n) is then divisible by a large square,
            so its radical is small, and abc, through its consequence for the values of binary forms, says that cannot happen much. Assuming abc, every polynomial without a fixed
            square factor takes squarefree values with the predicted frequency. Unconditionally this is known for degree up to 3.
          </p>
          <p>
            <strong>Erdős–Woods.</strong> Paul Erdős and Alan Woods asked whether there is a fixed k such that every whole number x is determined by the sets of
            primes dividing x, x + 1, …, x + k. Michel Langevin showed in 1993 that abc would give such a k, apart from finitely many exceptions.
          </p>
          <p>
            <strong>Mordell from abc.</strong> Noam Elkies proved in 1991 that abc implies Mordell’s conjecture, that a curve of genus at least 2 has finitely many
            rational points, which Gerd Faltings had proved in 1983. Elkies used a Belyi map, a rational function on the curve branched only over 0, 1 and ∞: it
            sends each rational point to a rational number t, and t and 1 − t form an abc-type pair whose radical is controlled by the branching. abc then bounds
            the height of t, and so of the point. Unlike Faltings’s proof, this one would be effective given an effective abc: it would bound how large the points
            can be, not just how many there are.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Only two base-2 Wieferich primes are known, 1093 and 3511; a random-model heuristic predicts infinitely many, growing like log log N.</li>
          <li>Every prime dividing 2ⁿ − 1 exactly once is not a Wieferich prime, and abc forces such primes to make up almost all of 2ⁿ − 1.</li>
          <li>So abc implies infinitely many non-Wieferich primes in every base (Silverman, 1988), which has no other proof.</li>
          <li>abc also gives squarefree values of polynomials in every degree (Granville, 1998), Erdős–Woods with finitely many exceptions (Langevin, 1993), and Mordell’s conjecture, effectively if abc is effective (Elkies, 1991).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/the-radical" className={LINK}>
            The Radical
          </Link>{' '}
          for powerful numbers,{' '}
          <Link href="/abc-conjecture/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for the full map of consequences, and the{' '}
          <Link href="/number-theory" className={LINK}>
            Number Theory
          </Link>{' '}
          module for Fermat’s little theorem.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
