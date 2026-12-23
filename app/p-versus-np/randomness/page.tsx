import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { OneRandomPoint } from '@/components/PvsNP/Randomness/OneRandomPoint';
import { WitnessesEverywhere } from '@/components/PvsNP/Randomness/WitnessesEverywhere';
import { FakeCoins } from '@/components/PvsNP/Randomness/FakeCoins';

export const metadata: Metadata = {
  title: 'Does Randomness Help? | P versus NP | MathAtlas',
  description:
    'Test whether two expressions are the same polynomial with one random point, watch Miller–Rabin find witnesses where the Fermat test is fooled, shrink an error to nothing by majority vote, and replace the coins with a generator that can be caught out.',
};

export default function RandomnessPage() {
  return (
    <PvsNPPageLayout slug="randomness">
      <PageHeader title="Does Randomness Help?" theme="indigo">
        <p>
          Between finding an answer by cleverness and finding it by exhaustive search there is a third option: flip
          coins. For a few problems randomness looks like magic. The strange conclusion of forty years of research is
          that the magic is probably an illusion, and that proving so is tied to proving that hard problems exist.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="One Random Point"
          theme="indigo"
          description={
            <p>
              Pick a pair of expressions and a field size, then press Test to evaluate both sides at one random point.
              Shrink the field to 5 to see the test fooled, and tap the matrix below to ask the same question about a
              graph.
            </p>
          }
        />
        <OneRandomPoint />
        <DeepDive title="The Schwartz–Zippel Lemma and Identity Testing" accentColor="indigo">
          <p>
            Are two expressions the same polynomial? The obvious method multiplies both out and compares coefficients,
            and that can take exponential time: the product (x<sub>1</sub> + y<sub>1</sub>)(x<sub>2</sub> + y
            <sub>2</sub>)⋯(x<sub>k</sub> + y<sub>k</sub>) has 2<sup>k</sup> terms. Evaluating an expression at a point,
            by contrast, costs one arithmetic operation per node of its tree.
          </p>
          <p>
            The <strong>Schwartz–Zippel lemma</strong> (Jacob Schwartz, 1980; Richard Zippel, 1979; Richard DeMillo and
            Richard Lipton, 1978) says that a polynomial which is not identically zero, of total degree d, vanishes at
            a uniformly random point of S<sup>n</sup> with probability at most d/|S|. Apply it to the difference of the
            two sides. If they differ, a random point exposes the difference except with probability d/|S|; if they are
            the same, every point agrees. So the test has one-sided error: “different” is always right, and
            “identical” is wrong with small probability. The demo works in the field of integers modulo a prime p, and
            S is the whole field.
          </p>
          <p>
            The matching test is the same idea in disguise. The determinant of the Edmonds matrix is a polynomial with
            one term per perfect matching, so it is non-zero exactly when a matching exists, and a single numeric
            determinant at random values decides which. The demo is a small case, and the exhaustive search beside it
            is only there to check the answer.
          </p>
          <p>
            Polynomial identity testing is the outstanding natural problem with a fast randomised algorithm and no known
            deterministic polynomial-time one. Valentine Kabanets and Russell Impagliazzo showed in 2003 that this is
            no accident of neglect: a deterministic polynomial-time identity test would imply circuit lower bounds that
            nobody knows how to prove. Removing the coins and proving that hard functions exist turn out to be linked,
            which is the theme of the third demo.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Witnesses Everywhere"
          theme="indigo"
          description={
            <p>
              Choose a number and see what every base says about it under two tests. Try 561, then tap a cell to follow
              its chain of squares, and slide k to see how fast the error shrinks.
            </p>
          }
        />
        <WitnessesEverywhere />
        <DeepDive title="Primality, Twenty-Five Years of Coins, and the Class BPP" accentColor="indigo">
          <p>
            Fermat’s little theorem says that if N is prime then a<sup>N−1</sup> leaves remainder 1 on division by N,
            for every a not divisible by N. A base a that breaks this rule proves N composite without revealing any
            factor. The trouble is the Carmichael numbers, such as 561 = 3 × 11 × 17: composites for which every base
            coprime to N obeys the rule. The Miller–Rabin test repairs this by looking inside the computation. Write
            N − 1 = 2<sup>s</sup>d with d odd and square a<sup>d</sup> repeatedly. Modulo a prime the only square roots
            of 1 are 1 and −1, so a chain that arrives at 1 from anything else exposes a composite.
          </p>
          <p>
            Gary Miller gave a deterministic polynomial-time test in 1976, correct if the generalised Riemann hypothesis
            is true (it was proved, for the L-functions the test needs, in November 2026). Robert Solovay and Volker Strassen (1977) and Michael Rabin (1980) removed the hypothesis by
            choosing bases at random; Rabin proved that for every odd composite N at least three quarters of the bases
            are witnesses, so k random bases all miss with probability at most 4<sup>−k</sup>. These fast tests made
            the RSA cryptosystem practical, since it needs large primes on demand.
          </p>
          <p>
            In 2002 Manindra Agrawal, Neeraj Kayal and Nitin Saxena proved that primality can be decided in polynomial
            time with no randomness and no unproved hypothesis: PRIMES is in P. The coins were not needed after all.
            Miller–Rabin is still what software actually runs, because it is far faster in practice.
          </p>
          <p>
            <strong>BPP</strong> is the class of problems solvable in polynomial time by an algorithm that flips coins
            and, on every input, errs with probability at most 1/3. The randomised primality tests put primality in
            BPP, in fact in co-RP, where the error is one-sided: a prime is never rejected. Every problem in P is in
            BPP, since an algorithm may ignore its coins. Whether BPP is larger than P is open, and how BPP relates to
            NP is unknown.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Fake Coins"
          theme="indigo"
          description={
            <p>
              Slide k to watch a majority vote crush the error of an unreliable algorithm. Then choose inputs for the
              identity test, compare real coins with two small generators, and build an input that defeats the better
              one.
            </p>
          }
        />
        <FakeCoins />
        <DeepDive title="Hardness versus Randomness" accentColor="indigo">
          <p>
            A randomised algorithm that reads r random bits can always be made deterministic: run it on all 2
            <sup>r</sup> coin sequences and take the majority answer. That costs exponential time in r. A{' '}
            <strong>pseudorandom generator</strong> stretches a short seed of s bits into r bits that the algorithm
            cannot tell from random ones, in the sense that its probability of accepting barely changes. Then trying
            all 2<sup>s</sup> seeds is enough, and if s is about log r that is only polynomially many runs.
          </p>
          <p>
            The demo is a toy version. Its test reads 16 random bits, its generators have 8-bit seeds, and both
            generators can be defeated; with so few seeds any generator can. A real construction must fool every
            efficient algorithm at once, on every input, and nobody can prove unconditionally that such a generator
            exists.
          </p>
          <p>
            What is known is conditional. Noam Nisan and Avi Wigderson (1994) and Russell Impagliazzo and Wigderson
            (1997) proved that if some problem solvable in time 2<sup>O(n)</sup> requires circuits of size 2
            <sup>Ω(n)</sup>, then pseudorandom generators exist that are good enough to give P = BPP. A strong enough{' '}
            <em>lower bound</em> would remove the need for randomness. In the other direction, the theorem of Kabanets
            and Impagliazzo says that derandomising identity testing would imply lower bounds. Hardness and
            pseudorandomness are two faces of one question.
          </p>
          <p>
            Most researchers therefore believe that P = BPP. It is a belief, not a theorem, and it rests on the same
            kind of unproved hardness as the belief that P ≠ NP. Randomness remains provably essential in other
            settings: in cryptography, where a key must be unpredictable, and in interactive proofs, where a verifier
            without coins can check nothing beyond NP. See also: Proofs as Conversations. For circuit lower
            bounds, see also: Circuits and Lower Bounds.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>
            A non-zero polynomial of degree d vanishes at a random point of a field of size p with probability at most
            d/p, so one evaluation tests an identity that would take exponentially long to expand.
          </li>
          <li>
            Miller–Rabin finds a witness among at least three quarters of the bases of any odd composite, even the
            Carmichael numbers that fool the Fermat test.
          </li>
          <li>
            A majority vote drives the error down exponentially, so the 1/3 in the definition of BPP could be any
            constant below 1/2.
          </li>
          <li>
            If sufficiently hard problems exist then P = BPP (Impagliazzo and Wigderson, 1997), which is why most
            researchers believe randomness adds no real power, without being able to prove it.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
