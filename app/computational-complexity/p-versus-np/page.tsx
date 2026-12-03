import React from 'react';
import type { Metadata } from 'next';
import { ComplexityPageLayout } from '@/components/Complexity/ComplexityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FindVersusCheck } from '@/components/Complexity/PvsNP/FindVersusCheck';
import { GrowthRates } from '@/components/Complexity/PvsNP/GrowthRates';
import { ComplexityMap } from '@/components/Complexity/PvsNP/ComplexityMap';

export const metadata: Metadata = {
  title: 'P versus NP | Computational Complexity | MathAtlas',
  description:
    'Checking an answer is easy; finding one seems hard. Race brute force against meet in the middle on Subset Sum, watch polynomial and exponential algorithms meet a faster computer, and explore the map of complexity classes.',
};

export default function PVersusNPPage() {
  return (
    <ComplexityPageLayout slug="p-versus-np">
      <PageHeader title="P versus NP" theme="fuchsia">
        <p>
          P is the class of problems a computer can solve in polynomial time. NP is the class whose yes-answers can
          be <em>checked</em> in polynomial time, given the right certificate. Is every problem whose answers are
          quick to check also quick to solve? Nobody knows — it is one of the seven Millennium Prize problems,
          with a million dollars waiting for the answer.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Find versus Check"
          theme="fuchsia"
          description={
            <p>
              Tap tiles to make a subset that hits the target — checking is instant. Then press Search and watch
              brute force grind through 2ⁿ subsets, and compare meet in the middle.
            </p>
          }
        />
        <FindVersusCheck />
        <DeepDive title="Certificates and Subset Sum" accentColor="fuchsia">
          <p>
            A problem is in NP if every yes-instance has a <em>certificate</em> (or witness) — a short piece of
            evidence that a polynomial-time verifier accepts — while no-instances have none. For Subset Sum the
            certificate is the subset itself, and the verifier adds it up: at most n additions. The name NP stands
            for <em>nondeterministic polynomial time</em>: a machine that could guess the certificate would solve
            the problem quickly. P ⊆ NP, since a problem you can solve quickly you can certainly check quickly.
          </p>
          <p>
            Subset Sum is NP-complete — it is on Richard Karp’s 1972 list of 21 NP-complete problems, under the
            name knapsack — so a polynomial-time algorithm for it would give one for every problem in NP. Yet it
            can be solved in time proportional to n·T by dynamic programming, where T is the target: keep a table
            of which sums from 0 to T are reachable. That is <em>pseudo-polynomial</em>: polynomial in the
            magnitude of the numbers, but exponential in the number of digits needed to write them down. The
            hardness lives in numbers with many digits, which is why this demo draws values up to about 2ⁿ.
          </p>
          <p>
            Meet in the middle (Ellis Horowitz and Sartaj Sahni, 1974) splits the numbers into two halves, lists
            the 2<sup>n/2</sup> subset sums of each, sorts both lists and scans them with two pointers. That is roughly
            the square root of brute force, and decades later the worst-case running time for general Subset Sum
            has not been improved to 2<sup>(1/2 − ε)n</sup> for any ε &gt; 0. It is still exponential: each extra number
            multiplies the work by about √2.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Polynomial versus Exponential"
          theme="fuchsia"
          description={
            <p>
              Slide the time budget from a millisecond to the age of the universe, then buy a faster machine. The
              polynomial bars leap ahead; the exponential ones barely move.
            </p>
          }
        />
        <GrowthRates />
        <DeepDive title="Why Polynomial Means Efficient" accentColor="fuchsia">
          <p>
            In 1965 Alan Cobham and Jack Edmonds independently proposed polynomial time as the mathematical meaning
            of “efficiently solvable” — now called the Cobham–Edmonds thesis. Its great virtue is robustness: the
            class P is the same whichever reasonable model of computation you use, and polynomials are closed under
            composition, so an efficient algorithm that calls an efficient subroutine is still efficient. Tables
            like the one above, contrasting n, n², 2ⁿ and their brethren, were made famous by Michael Garey and
            David Johnson’s 1979 book <em>Computers and Intractability</em>.
          </p>
          <p>
            The thesis is a convention, not a theorem. An n¹⁰⁰ algorithm is polynomial and useless; a 1.0001ⁿ
            algorithm is exponential and fine for any input you will ever meet. In practice, though, natural
            problems that turn out to be in P usually end up with algorithms of small exponent after further work,
            while exponential algorithms meet a hard wall: a computer a thousand times faster adds only about ten
            to the input size a 2ⁿ algorithm can handle, but multiplies the n² reach by about 31.6.
          </p>
          <p>
            Some separations are actually proved. The time hierarchy theorem of Juris Hartmanis and Richard
            Stearns (1965) shows that more time lets you solve strictly more problems; in particular P ≠ EXP,
            where EXP is the class of problems solvable in time 2 to a polynomial in n. So some problems provably
            need exponential time. What nobody can prove is that any NP problem does.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Complexity Map"
          theme="fuchsia"
          description={
            <p>
              Tap problems to send them to the class where they live, and read why. Then imagine P = NP, or
              P ≠ NP, and watch the map rearrange.
            </p>
          }
        />
        <ComplexityMap />
        <DeepDive title="Why P versus NP Is So Hard" accentColor="fuchsia">
          <p>
            What is proved: P ⊆ NP ⊆ PSPACE ⊆ EXP, and P ≠ EXP. So at least one of the three inclusions is strict,
            but nobody knows which. P versus NP, NP versus coNP and NP versus PSPACE are all open. The question was
            made one of the seven Millennium Prize problems by the Clay Mathematics Institute in 2000, with a prize
            of one million dollars.
          </p>
          <p>
            Several of the natural ways to attack it are known to fail. Theodore Baker, John Gill and Robert
            Solovay (1975) showed that there are oracles relative to which P = NP and others relative to which
            P ≠ NP, so any proof technique that “relativises” — works unchanged when every machine is given the
            same oracle, as diagonalisation does — cannot settle the question. Alexander Razborov and Steven
            Rudich (1994) showed that “natural proofs”, the style behind the known circuit lower bounds, cannot
            prove strong enough lower bounds if secure pseudorandom functions exist. Scott Aaronson and Avi
            Wigderson (2008) identified a third barrier, <em>algebrization</em>, that also catches the algebraic
            techniques, such as arithmetisation, which get around relativisation.
          </p>
          <p>
            Most researchers believe P ≠ NP. William Gasarch’s polls of theorists in 2002, 2012 and 2019 each found
            a majority expecting P ≠ NP. That is a belief, not evidence of proof: if it is right, Ladner’s theorem
            (1975) guarantees problems in NP that are neither in P nor NP-complete, but proving any particular
            problem — factoring, say, or graph isomorphism — to be one of them would itself prove P ≠ NP.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>NP problems have certificates that can be checked quickly; P problems can be solved quickly.</li>
          <li>Brute force and even meet in the middle take exponential time on Subset Sum, though checking takes n additions.</li>
          <li>Faster hardware multiplies what polynomial algorithms can handle, but only adds a little for exponential ones.</li>
          <li>P ⊆ NP ⊆ PSPACE ⊆ EXP and P ≠ EXP are proved; whether P = NP is the open million-dollar question.</li>
        </ul>
      </SummaryCard>
    </ComplexityPageLayout>
  );
}
