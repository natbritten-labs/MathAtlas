import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { OracleWorlds } from '@/components/PvsNP/Barriers/OracleWorlds';
import { NaturalProofs } from '@/components/PvsNP/Barriers/NaturalProofs';
import { ArithmetizationAndTheMap } from '@/components/PvsNP/Barriers/ArithmetizationAndTheMap';

export const metadata: Metadata = {
  title: 'The Barriers | P versus NP | MathAtlas',
  description:
    'Three theorems about why P versus NP resists proof. Lose a game to an oracle adversary, build a world where P ≠ NP and one where P = NP, hunt for a property that tells pseudorandom functions from random ones, and turn a formula into a polynomial that an oracle cannot see.',
};

export default function TheBarriersPage() {
  return (
    <PvsNPPageLayout slug="the-barriers">
      <PageHeader title="The Barriers" theme="indigo">
        <p>
          Most open problems are open because nobody has had the right idea. P versus NP is different. There are
          theorems saying that whole families of ideas, including nearly every technique that has ever proved a
          complexity lower bound, cannot settle it. This lesson builds the evidence.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Oracle Worlds"
          theme="indigo"
          description={
            <p>
              Open strings, then say whether the oracle’s set B contains any string of that length, and watch the
              adversary make you wrong. Then play the construction in part 2, and the opposite world in part 3.
            </p>
          }
        />
        <OracleWorlds />
        <DeepDive title="Baker, Gill and Solovay: Two Worlds, Two Answers" accentColor="indigo">
          <p>
            An oracle is a set of strings that a machine may ask about, one membership question per step, with the
            answer arriving at once. Write P<sup>A</sup> and NP<sup>A</sup> for what deterministic and guessing
            machines can do in polynomial time with oracle A. In 1975 Theodore Baker, John Gill and Robert Solovay
            proved, in “Relativizations of the P =? NP Question”, that there are oracles A and B with P<sup>A</sup> =
            NP<sup>A</sup> and P<sup>B</sup> ≠ NP<sup>B</sup>.
          </p>
          <p>
            For B, the problem is the one in the demo: given n, is any string of length n in B? A guessing machine
            guesses the string and asks one question. A deterministic machine with a polynomial budget cannot look at
            all 2<sup>n</sup> strings, so an adversary can always keep one out of sight. The construction lists the
            machines and defeats them one at a time, each on a fresh length. The demo’s list is five hand-picked
            strategies; the real proof enumerates every polynomial-time oracle machine, and the stages are the same.
            For A, any PSPACE-complete problem will do, as in part 3.
          </p>
          <p>
            A proof <em>relativises</em> if it stays valid when every machine in it is handed the same oracle.
            Diagonalisation and simulation, the tools behind the hierarchy theorems, relativise: one machine can
            simulate another just as well when both hold the same box. A relativising proof of P = NP would
            contradict world B, and a relativising proof of P ≠ NP would contradict world A. So the tools that built
            the foundations of the field cannot answer its central question. This is a theorem about methods of
            proof. It says nothing about which answer is true.
          </p>
          <p>
            In 1981 Charles Bennett and John Gill showed that relative to a <em>random</em> oracle, P ≠ NP with
            probability 1. It is tempting to read that as evidence about the real world, and for a while the “random
            oracle hypothesis” proposed exactly that. It was refuted: IP = PSPACE is true in the real world, yet it
            fails relative to a random oracle with probability 1. Oracle results tell us what proofs cannot do, not
            what is true.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Natural Proofs"
          theme="indigo"
          description={
            <p>
              Pick a property and compare the three histograms. Several properties split small formulas from random
              functions; hunt for one that also splits the violet family from the random one.
            </p>
          }
        />
        <NaturalProofs />
        <DeepDive title="Razborov and Rudich: A Lower Bound Is a Distinguisher" accentColor="indigo">
          <p>
            A typical circuit lower bound finds a property of Boolean functions with three features. It can be
            checked efficiently given the truth table (it is <em>constructive</em>). It holds for a large share of all
            functions (it is <em>large</em>). And it fails for every function with a small circuit of the kind under
            attack (it is <em>useful</em>). The proof that parity is not in AC⁰ fits the pattern: “a random
            restriction does not flatten this function” is easy to test, true of most functions, and false of every
            function with a small shallow circuit. See also: Circuits and Lower Bounds.
          </p>
          <p>
            Alexander Razborov and Steven Rudich pointed out, in “Natural Proofs” (announced in 1994, journal version
            1997, Gödel Prize 2007), that such a property is a statistical test. It accepts most truly random
            functions and rejects everything with a small circuit. A pseudorandom function family is a family of
            functions with small circuits that no efficient test can tell from random. So if pseudorandom functions
            computable by polynomial-size circuits exist, as follows from standard cryptographic assumptions such as
            the hardness of factoring, then no natural property can be useful against P/poly. Every circuit lower
            bound known at the time, including the AC⁰ and monotone results, was natural.
          </p>
          <p>
            The barrier is conditional, and the condition is ironic: the more firmly we believe that some problems
            are hard, the harder it becomes to prove that anything is hard. The demo is a toy at n = 8. Its violet
            family fools the simple properties and is cracked by the low-degree test, because it was built from
            linear mixing. A secure family would fool every efficient test, including ones nobody has thought of;
            whether such families exist is itself unproved.
          </p>
          <p>
            A way round must drop largeness or constructivity. Diagonalisation drops largeness: it attacks one
            specially built function, not most functions. But diagonalisation relativises. This is why more recent
            lower bounds combine the two kinds of argument.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Arithmetisation, and the Map of Barriers"
          theme="indigo"
          description={
            <p>
              Edit the formula and drag the sliders past 1 to evaluate its polynomial where no truth table has a row.
              Then select each technique in the table below to see which barriers stop it.
            </p>
          }
        />
        <ArithmetizationAndTheMap />
        <DeepDive title="Past One Barrier, into the Next" accentColor="indigo">
          <p>
            Arithmetisation replaces a Boolean formula by a polynomial that agrees with it on 0 and 1 and can also be
            evaluated at every other element of a finite field. A low-degree polynomial is rigid: two different ones
            agree at few points, so a random evaluation point exposes a false claim. That is the engine of
            interactive proofs, and of the theorem IP = PSPACE (Adi Shamir, 1990, building on Carsten Lund, Lance
            Fortnow, Howard Karloff and Noam Nisan). The theorem does not relativise: there are oracles relative to
            which it fails. An oracle is only a table of yes-or-no answers, and the proof reaches inside the formula
            in a way a table does not allow.
          </p>
          <p>
            In 2008 Scott Aaronson and Avi Wigderson, in “Algebrization: A New Barrier in Complexity Theory”, asked
            what happens if machines get an oracle together with its low-degree extension, a polynomial that agrees
            with the oracle on Boolean points. Arithmetisation-based proofs survive that change: they
            <em> algebrise</em>. And there are such worlds in which P = NP and others in which P ≠ NP. So
            arithmetisation, even combined with diagonalisation, cannot settle the question either.
          </p>
          <p>
            Geometric complexity theory, begun by Ketan Mulmuley and Milind Sohoni in 2001, recasts lower bounds as
            questions in algebraic geometry and representation theory, in the hope of avoiding the barriers. It has
            produced deep mathematics but no separation of complexity classes. Its first target, showing that the
            permanent is harder than the determinant for circuits that add and multiply, was reached by other means in
            Lean proofs of November 2026 (VP ≠ VNP; checked independently, not yet refereed). That result is about
            arithmetic circuits, where these three barriers do not apply as stated, and it leaves P versus NP open. Ryan Williams’s 2011 theorem
            that NEXP is not contained in ACC⁰ takes another route: it turns a slightly faster satisfiability
            algorithm for ACC⁰ circuits into a lower bound, combines that with diagonalisation, and evades all three
            barriers. ACC⁰ is still a very weak class.
          </p>
          <p>
            Keep the logic straight. The barriers rule out classes of <em>proof methods</em>, not the truth of P ≠ NP
            or of P = NP. They are theorems, and one of them, natural proofs, rests on a cryptographic assumption.
            What they explain is why fifty years of effort has not produced a proof, and what a successful proof
            will have to look like: non-relativising, non-algebrising and non-natural, all at once.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>
            There are oracles relative to which P = NP and others relative to which P ≠ NP (Baker, Gill and Solovay,
            1975), so no relativising proof can settle the question.
          </li>
          <li>
            A natural circuit lower bound would be a test that breaks pseudorandom functions (Razborov and Rudich,
            1994), so cryptographic hardness blocks such proofs.
          </li>
          <li>
            Arithmetisation evaluates a formula’s polynomial off the Boolean cube and gets past relativisation, but it
            meets the algebrisation barrier (Aaronson and Wigderson, 2008).
          </li>
          <li>The barriers are theorems about methods of proof; P versus NP itself remains open.</li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
