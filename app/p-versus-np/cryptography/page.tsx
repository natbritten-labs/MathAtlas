import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { OneWayStreet } from '@/components/PvsNP/Cryptography/OneWayStreet';
import { BreakingTheLock } from '@/components/PvsNP/Cryptography/BreakingTheLock';
import { FiveWorlds } from '@/components/PvsNP/Cryptography/FiveWorlds';

export const metadata: Metadata = {
  title: 'Secrets and One-Way Functions | P versus NP | MathAtlas',
  description:
    'Multiply two primes in an instant and watch two algorithms fail to undo it, run textbook RSA end to end and break it with an NP oracle, and visit Impagliazzo’s five worlds to see what cryptography needs beyond P ≠ NP.',
};

export default function CryptographyPage() {
  return (
    <PvsNPPageLayout slug="cryptography">
      <PageHeader title="Secrets and One-Way Functions" theme="indigo">
        <p>
          Every padlock on the internet is a bet that some problem in NP is hard: not just in the worst case, but for
          nearly every instance, for as long as the secret matters. If P = NP, every one of those locks can be picked.
          If P ≠ NP, they still might be.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A One-Way Street"
          theme="indigo"
          description={
            <p>
              Slide the size of the primes up and watch multiplying stay instant while two factoring algorithms fall
              behind, then switch the chart out to 617 digits. Below, do the same with powers modulo a prime.
            </p>
          }
        />
        <OneWayStreet />
        <DeepDive title="One-Way Functions, and What Nobody Has Proved" accentColor="indigo">
          <p>
            A <strong>one-way function</strong> is a function that can be computed in polynomial time but that no
            polynomial-time algorithm, even one that flips coins, can invert on more than a negligible fraction of
            inputs. Inverting means finding <em>any</em> input that gives the right output. Multiplying two primes and
            raising a number to a power modulo a prime are the two classic candidates.
          </p>
          <p>
            Nobody has proved that a one-way function exists. If P = NP, none does, because finding an input that
            produces a given output is a search problem whose answers are easy to check. So a proof that one exists
            would also prove P ≠ NP. The converse is not known: P ≠ NP says only that some instances of some problem
            are hard, and a one-way function needs a problem that is hard on almost every instance that can be
            generated. Hardness in the worst case is not hardness on average.
          </p>
          <p>
            The two factoring algorithms in the demo are far from the best. The general number field sieve is
            sub-exponential: its running time grows faster than any polynomial in the number of digits but much more
            slowly than the square or fourth root of N. The largest RSA challenge number factored in public so far,
            RSA-250, has 829 bits and fell in 2020 after a very large computation. The dashed lines on the chart
            extrapolate two specific algorithms; they are not lower bounds on anything.
          </p>
          <p>
            Factoring is not believed to be NP-complete. Phrased as a yes-or-no question (does N have a factor below
            k?), it lies in both NP and co-NP: a yes is certified by a factor, and a no by the complete prime
            factorisation of N, which can be checked because primality has short proofs. A problem in NP ∩ co-NP
            cannot be NP-complete unless NP = co-NP. See also: Between and Beyond.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Breaking the Lock"
          theme="indigo"
          description={
            <p>
              Type a message and follow it through encryption and decryption with a small RSA key. Then choose an
              attacker: factor N by brute force, or ask an oracle a few dozen yes-or-no questions.
            </p>
          }
        />
        <BreakingTheLock />
        <DeepDive title="Public Keys, RSA, and Why P = NP Would End Them" accentColor="indigo">
          <p>
            Public-key cryptography was proposed by Whitfield Diffie and Martin Hellman in 1976: two people who have
            never met agree on a secret while an eavesdropper hears every word. The RSA system is due to Ron Rivest,
            Adi Shamir and Leonard Adleman (1977). Clifford Cocks had found an equivalent scheme at GCHQ in 1973; his
            work was declassified in 1997.
          </p>
          <p>
            RSA works because (m<sup>e</sup>)<sup>d</sup> leaves remainder m on division by N whenever e·d leaves
            remainder 1 on division by (p − 1)(q − 1). Anyone who can factor N can compute d, so breaking RSA is no
            harder than factoring. Whether it is as hard, that is, whether every way of reading RSA messages yields a
            way of factoring, is unknown.
          </p>
          <p>
            Every cryptographic task asks the adversary to solve a problem in NP. Encryption, signatures, pseudorandom
            generators, commitments, zero-knowledge proofs: in each, the adversary may guess the key and check the
            guess. So all of them fall together if P = NP. The oracle in the demo makes this concrete. Its question
            has short certificates for yes, and binary search turns a decision procedure into the factor itself, the
            same search-from-decision trick that works for every NP-complete problem. See also: The Web of Reductions.
          </p>
          <p>
            One-way functions turn out to be exactly the right assumption for much of cryptography. They are necessary
            and sufficient for private-key encryption, for pseudorandom generators (Johan Håstad, Russell Impagliazzo,
            Leonid Levin and Michael Luby, 1999) and for digital signatures. Public-key encryption seems to need more:
            nobody knows how to build it from an arbitrary one-way function, and every known scheme leans on a problem
            with special algebraic or geometric structure, such as factoring, discrete logarithms or lattices.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Five Worlds"
          theme="indigo"
          description={
            <p>
              Visit each of the five islands and watch the board light up with what exists there. The two panels
              underneath measure the distinctions the worlds turn on.
            </p>
          }
        />
        <FiveWorlds />
        <DeepDive title="Impagliazzo’s Five Worlds" accentColor="indigo">
          <p>
            Russell Impagliazzo described the five worlds in “A Personal View of Average-Case Complexity” (1995). Each
            is a consistent answer to a chain of open questions, and each is compatible with everything proved so far.
            The point of the map is that “P versus NP” is the coarsest question on it. Settling it in the expected
            direction would, roughly speaking, rule out Algorithmica and leave four worlds standing.
          </p>
          <p>
            The second question, worst case against average case, has its own theory. Leonid Levin (1986) defined what
            it means for a problem with a distribution on its instances to be complete for average-case NP. The theory
            is harder to use than NP-completeness, and few natural problems are known to be complete in his sense. The
            third question separates “hard” from “usefully hard”: Pessiland has hard instances everywhere and no way
            to plant a secret in one.
          </p>
          <p>
            Lattice problems are the main candidates for cryptography that would survive large quantum computers, and
            they are notable for another reason. Miklós Ajtai (1996) showed that for certain lattice problems, solving
            random instances is as hard as solving the worst instances of a related problem. That is a
            worst-case-to-average-case reduction, the kind of bridge that is missing for NP as a whole. See also:
            Would a Quantum Computer Help?
          </p>
          <p>
            None of the five worlds has been ruled out. The islands in the demo are definitions and the implications
            between them, and the two measurements are small experiments. Neither is evidence about which world is
            ours.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>
            A one-way function is easy to compute and hard to invert on almost every input; nobody has proved that one
            exists, and if P = NP none does.
          </li>
          <li>
            RSA’s whole secret is the factorisation of a public number, and a polynomial-time answer to one NP
            question would recover it in a few thousand steps.
          </li>
          <li>
            P ≠ NP would not by itself make cryptography secure: that needs problems that are hard on average, and
            whose hard instances can be generated together with their answers.
          </li>
          <li>
            Impagliazzo’s five worlds, from Algorithmica to Cryptomania, are all consistent with what is known; most
            researchers bet on Cryptomania, and it is a bet.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
