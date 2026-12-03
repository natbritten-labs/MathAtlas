import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { VerifierBench } from '@/components/PvsNP/Certificates/VerifierBench';
import { GuessingMachine } from '@/components/PvsNP/Certificates/GuessingMachine';
import { ProvingNo } from '@/components/PvsNP/Certificates/ProvingNo';

export const metadata: Metadata = {
  title: 'Problems with Checkable Answers | P versus NP | MathAtlas',
  description:
    'What NP means. Hand a verifier a tour, a colouring, a clique or a factor and watch it check your certificate in a few steps; walk the computation tree of a machine that guesses; and see why proving that no solution exists is a different matter, with pigeonhole formulas and Pratt certificates of primality.',
};

export default function CheckableAnswersPage() {
  return (
    <PvsNPPageLayout slug="checkable-answers">
      <PageHeader title="Problems with Checkable Answers" theme="indigo">
        <p>
          NP is the class of problems where, if the answer is yes, there is a short piece of evidence that makes it easy
          to be sure: a route, a colouring, a factor. It says nothing about how to find that evidence. And it says
          nothing at all about how to be sure when the answer is no.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Verifier’s Bench"
          theme="indigo"
          description={
            <p>
              You are the prover: press Clear, tap vertices to build a tour of your own, and press Check to watch the
              verifier test it. Then try a new instance or another problem, and compare the sky bar (its checks) with
              the rose bar (the candidates you were choosing from).
            </p>
          }
        />
        <VerifierBench />
        <DeepDive title="What NP Means" accentColor="indigo">
          <p>
            A decision problem is in NP if there is a verifier V, a deterministic algorithm running in polynomial time,
            with this property: the answer for an input x is yes exactly when some certificate c, of length polynomial in
            the length of x, makes V(x, c) accept. The bench runs four such verifiers. A tour through n vertices is
            checked in at most 2n + 1 look-ups, a colouring in one look-up per vertex and per edge, a clique of size k
            in one per pair, and a factor in a single division. A wrong certificate is always rejected, and when the
            answer is no, every certificate is wrong.
          </p>
          <p>
            P is the class of problems that can be <em>solved</em> in polynomial time, with no certificate at all. P is
            contained in NP, since a verifier is free to ignore what it is handed and work the answer out. The question
            P = NP? asks whether the reverse holds: whenever a solution can be checked quickly, can one also be found
            quickly? Most researchers believe not, but nobody has proved it. The bars on the bench show how much room
            there is between the two (a few dozen checks against millions of candidates), but a count of candidates is
            not a lower bound: the bench’s own search already skips most of them, and a proof that P ≠ NP would have to
            rule out every cleverer method as well.
          </p>
          <p>
            Stephen Cook framed the question in 1971, and Leonid Levin did so independently in the Soviet Union at about
            the same time. Richard Karp’s 1972 paper, which showed that a long list of familiar problems are all equally
            hard, gave the class its name. Kurt Gödel had asked essentially the same thing in a 1956 letter to John von
            Neumann: how many steps does a machine need to find a proof of a given length, if one exists?
          </p>
          <p>
            NP stands for <em>nondeterministic polynomial time</em>, a name explained by the next demo. It does not
            stand for “non-polynomial”, and problems in NP are not unsolvable: each of the four here is solved outright
            by trying every certificate, which takes exponential time but always finishes. See also: P versus NP in the
            Computational Complexity module, which compares finding with checking on Subset Sum.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Guessing Machine"
          theme="indigo"
          description={
            <p>
              This is the computation tree of a machine that is allowed to guess. Walk it three ways (Lucky guesser, All
              at once, Deterministic simulation), then switch to the exact-cover machine and add pieces to watch the
              number of branches double.
            </p>
          }
        />
        <GuessingMachine />
        <DeepDive title="Nondeterminism Is a Definition, Not a Device" accentColor="indigo">
          <p>
            A nondeterministic Turing machine is an ordinary one whose rule table may list more than one option for the
            same state and symbol. Its possible runs on an input form a tree, and the machine is said to accept if at
            least one branch ends in the accept state. NP was first defined as the class of problems decided by such a
            machine with every branch at most polynomially long. No physical device works this way. Nondeterminism is a
            way of describing a class of problems, not a proposal for a computer.
          </p>
          <p>
            The two definitions of NP agree, and the tree shows why. If some branch accepts, the list of choices made
            along it is a certificate: it is no longer than the branch, and a deterministic machine can check it by
            following the listed choices one at a time, which is what the lucky-guesser view does. In the other
            direction, a nondeterministic machine can guess a certificate symbol by symbol and then run the verifier on
            it. So “some branch accepts within polynomial time” and “some polynomial-length certificate passes a
            polynomial-time check” describe the same problems.
          </p>
          <p>
            A deterministic machine can always simulate a nondeterministic one by exploring the tree branch after
            branch. A tree of depth t in which each step offers two options can have 2<sup>t</sup> leaves, so in general
            the simulation takes exponential time. Whether that cost can always be avoided, by some method other than
            walking the tree, is exactly the P versus NP question. The two machines here are toys with trees of at most
            a few hundred configurations, and both of their languages happen to be easy; the doubling you see is a
            property of the tree, not a proof that anything is hard.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Proving No"
          theme="indigo"
          description={
            <p>
              Three cases of a “no” answer. Delete a vertex of the Petersen graph and compare the evidence for yes with
              the evidence for no; seat the pigeons by hand while a solver’s proof that it cannot be done explodes; then
              enter a prime and watch a short certificate of primality being verified.
            </p>
          }
        />
        <ProvingNo />
        <DeepDive title="co-NP, Proof Systems and Certificates of Primality" accentColor="indigo">
          <p>
            The problems whose <em>no</em> answers have short, quickly checkable certificates form the class co-NP. “This
            graph has no Hamiltonian cycle” and “this formula has no satisfying assignment” are in co-NP, and nobody
            knows how to give short certificates for them in general. Whether NP = co-NP is open. If P = NP then the two
            are equal, since a fast solver settles both answers, so proving NP ≠ co-NP would also prove P ≠ NP; most
            researchers believe both inequalities, and neither is proved.
          </p>
          <p>
            A problem in both NP and co-NP has short evidence either way. Jack Edmonds drew attention to such problems
            in 1965, calling this a <em>good characterisation</em>. Primality is the classic example. A factor certifies
            that a number is composite, and in 1975 Vaughan Pratt showed that primes have short certificates too: a
            number g whose powers take N − 1 different values modulo N, which is possible only when N is prime,
            together with the prime factorisation of N − 1 and, recursively, certificates for the primes in it. The
            tree has fewer nodes than N has binary digits. That placed primality in NP ∩ co-NP long before Manindra
            Agrawal, Neeraj Kayal and Nitin Saxena proved in 2002 that it is in P. Factoring, phrased as a yes-or-no
            question (does N have a factor below k?), is also in NP ∩ co-NP, which is one reason it is not expected to
            be NP-complete: if it were, NP would equal co-NP.
          </p>
          <p>
            The pigeonhole panel is about a specific proof system. The failed search tree of a DPLL solver is a proof in
            a system called resolution, and Armin Haken proved in 1985 that every resolution proof of the pigeonhole
            formulas has exponential size. That is a theorem about one way of writing proofs. Stronger proof systems
            have short proofs of the pigeonhole principle, which is, after all, obvious. The curve in the demo is this
            module’s DPLL solver on a handful of small cases: it is consistent with Haken’s theorem and is not a proof of it.
          </p>
          <p>
            Stephen Cook and Robert Reckhow showed in 1979 how the two ideas meet: NP = co-NP exactly when there is a
            proof system in which every unsatisfiable formula has a short refutation. So proving NP ≠ co-NP means
            showing that <em>every</em> proof system, however ingenious, has some family of statements it cannot prove
            briefly. Haken’s theorem does that for resolution. For the strongest systems in common use, no such family
            is known.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>A problem is in NP when every yes answer has a short certificate that a fast verifier accepts.</li>
          <li>
            A machine that guesses and a verifier that checks define the same class: the guesses are the certificate.
          </li>
          <li>
            NP promises nothing about no answers; whether they too always have short certificates (NP = co-NP) is open.
          </li>
          <li>
            Checking can be vastly cheaper than any search we know, but nobody has proved that searching is necessary.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
