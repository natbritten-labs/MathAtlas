import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MostFunctionsAreHard } from '@/components/PvsNP/Circuits/MostFunctionsAreHard';
import { CircuitGolf } from '@/components/PvsNP/Circuits/CircuitGolf';
import { ParityAgainstShallow } from '@/components/PvsNP/Circuits/ParityAgainstShallow';

export const metadata: Metadata = {
  title: 'Circuits and Lower Bounds | P versus NP | MathAtlas',
  description:
    'How many gates does a function need? Count circuits against functions, find the smallest formula for all 65,536 functions of four inputs, play circuit golf against a proven par, and watch random restrictions flatten a shallow circuit while parity survives.',
};

export default function CircuitsPage() {
  return (
    <PvsNPPageLayout slug="circuits">
      <PageHeader title="Circuits and Lower Bounds" theme="indigo">
        <p>
          Forget Turing machines. A circuit is AND, OR and NOT gates wired together, and “how many gates does this
          function need?” is a question of pure combinatorics. Prove that some problem in NP needs more than
          polynomially many, and P ≠ NP follows. It looked like the easy road. It was not.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Most Functions Are Hard"
          theme="indigo"
          description={
            <p>
              Slide n and watch where the circuits run out. Then draw random functions, or tap the truth table to
              design your own, and see how many gates each one needs.
            </p>
          }
        />
        <MostFunctionsAreHard />
        <DeepDive title="Shannon’s Counting Argument, and the Class P/poly" accentColor="indigo">
          <p>
            A function of n bits is a truth table with 2<sup>n</sup> rows, so there are 2 to the power 2<sup>n</sup>{' '}
            of them. A circuit with s gates is a short description: each gate names an operation and two earlier
            wires, about 2 log s bits apiece. There are simply not enough short descriptions to go round. Claude
            Shannon made this precise in 1949: almost every function of n variables needs a circuit of size about 2
            <sup>n</sup>/n. In 1958 Oleg Lupanov showed the count is tight: every function has a circuit of about
            that size.
          </p>
          <p>
            The argument is non-constructive. It proves that hard functions exist, and even that nearly all functions
            are hard, without exhibiting a single one. The census in the demo finds the hard ones by exhaustion, which
            works for 4 inputs and is hopeless soon after. The difficulty in this lesson is the gap between “almost
            every function is hard” and “this particular function is hard”.
          </p>
          <p>
            The link to P versus NP is the class P/poly: the problems that can be solved, for each input length n, by
            a circuit whose size is polynomial in n. A polynomial-time algorithm can be unrolled into such a family of
            circuits, so P ⊆ P/poly. To prove P ≠ NP it would therefore be enough to show that one problem in NP,
            satisfiability say, has no polynomial-size circuits. Nobody expects it to have them: Richard Karp and
            Richard Lipton proved in 1980 that if NP ⊆ P/poly then the polynomial hierarchy collapses to its second
            level, which most researchers consider unlikely. But that is a conditional theorem, not a lower bound.
          </p>
          <p>
            Two measures appear on this page and they are not the same. In a <em>formula</em> each gate’s output is
            used once, so a shared subcomputation has to be built again each time it is needed. In a{' '}
            <em>circuit</em> an output may fan out to many gates. Circuits are never larger than formulas and can be
            much smaller. The counting chart counts circuits over all 16 two-input operations; the census counts
            formulas over AND and OR with free NOT.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Circuit Golf"
          theme="indigo"
          description={
            <p>
              Place gates and tap wires to build each target in as few gates as you can. Then slide n under the chart
              below to see how far proof has reached.
            </p>
          }
        />
        <CircuitGolf />
        <DeepDive title="Why Nobody Can Beat Par, and Why That Does Not Scale" accentColor="indigo">
          <p>
            For a function of three inputs, a lower bound can be proved by brute force. There are finitely many
            circuits with five gates; try them all, and if none computes parity then parity needs six. That is how
            every par in the demo was obtained, and it is a genuine proof. The pars are for circuits, with reuse
            allowed, over the gate set chosen: AND and OR with free NOT, or the same with XOR added.
          </p>
          <p>
            The method dies quickly. The number of circuits with s gates grows roughly like s to the power 2s, and
            the number of functions to keep track of is doubly exponential in n. Exhaustive search has settled the
            exact circuit size of functions of a handful of inputs and will never reach n = 100.
          </p>
          <p>
            For general n, proof has to replace search, and here the record is humbling. For circuits over all
            two-input gates, the best lower bound proved for any explicit function rose from 2n (Claus Schnorr, 1974)
            to 2.5n (Wolfgang Paul, 1977; Larry Stockmeyer, 1977), to 3n (Norbert Blum, 1984), and then stood still
            for three decades until Magnus Find, Alexander Golovnev, Edward Hirsch and Alexander Kulikov reached
            (3 + 1/86)n in 2016. Jiatu Li and Tianqi Yang improved it to 3.1n in 2022. Each of these is a linear
            bound. Counting says almost every function needs exponentially many gates, and yet for functions anyone
            can write down, including every problem in NP, nothing better than a small multiple of n is known.
          </p>
          <p>
            This is why attention moved, in the 1980s, to restricted circuits: limit the depth or forbid negation,
            and real lower bounds can be proved. The third demo is about the most famous of them.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Parity against Shallow Circuits"
          theme="indigo"
          description={
            <p>
              Slide n to see parity’s depth-2 circuit double each time. Then press Play to fix variables at random,
              and compare what is left of a narrow DNF with what is left of parity.
            </p>
          }
        />
        <ParityAgainstShallow />
        <DeepDive title="The Switching Lemma, and Where the Climb Stalled" accentColor="indigo">
          <p>
            AC⁰ is the class of problems solved by circuits of constant depth and polynomial size, built from NOT
            gates and AND and OR gates with any number of inputs. Such circuits can add two numbers. They cannot
            compute parity: Merrick Furst, James Saxe and Michael Sipser proved it in 1981 and Miklós Ajtai
            independently in 1983, and in 1986 Johan Håstad gave bounds that are essentially optimal.
          </p>
          <p>
            Håstad’s tool is the <strong>switching lemma</strong>. Take a DNF whose terms each have at most k
            literals, and apply a random restriction that leaves each variable free with probability p. Then the
            probability that what remains needs a decision tree of depth t or more is at most (5pk)<sup>t</sup>, no
            matter how many terms the DNF has. A function with a shallow decision tree can be rewritten as a CNF with
            short clauses, so an OR of ANDs has been <em>switched</em> into an AND of ORs. In a layered circuit that
            lets two adjacent layers merge, and the depth drops by one.
          </p>
          <p>
            Repeat for each layer. After d − 2 rounds a small circuit of depth d has become a circuit of depth 2 with
            narrow gates, on the variables still free. But parity restricted is still parity, and the first panel
            shows what parity demands at depth 2. Working through the numbers, a depth-d circuit for parity of n
            bits must have size exp(Ω(n<sup>1/(d−1)</sup>)). The second panel is a simulation with 12 to 16
            variables that illustrates the lemma’s statement; it is not a proof of anything.
          </p>
          <p>
            The hope in the 1980s was to climb from AC⁰ one class at a time until the bounds reached P/poly. The
            ladder in the demo records how far that went. Progress slowed sharply around 1990, and the leading
            explanation is itself a theorem: the natural proofs barrier. See also: The Barriers.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>
            Counting shows almost every function of n inputs needs about 2<sup>n</sup>/n gates (Shannon, 1949), without
            naming one that does.
          </li>
          <li>
            A polynomial-time algorithm gives polynomial-size circuits, so a large enough circuit lower bound for a
            problem in NP would prove P ≠ NP.
          </li>
          <li>
            For unrestricted circuits the best published bound for an explicit function is 3.1n gates (Li and Yang, 2022); a preprint by Mishra and Santhanam, posted in October 2026 and not yet reviewed, claims about 4n.
          </li>
          <li>
            Restricted circuits can be beaten: parity is not in AC⁰, because random restrictions flatten shallow
            circuits and leave parity intact.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
