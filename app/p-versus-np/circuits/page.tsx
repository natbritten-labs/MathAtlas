import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MostFunctionsAreHard } from '@/components/PvsNP/Circuits/MostFunctionsAreHard';
import { CircuitGolf } from '@/components/PvsNP/Circuits/CircuitGolf';
import { ParityAgainstShallow } from '@/components/PvsNP/Circuits/ParityAgainstShallow';
import { SameSumDifferentSigns } from '@/components/PvsNP/Circuits/SameSumDifferentSigns';
import { VERIFIED_ON } from '@/lib/pnp/state-of-play';

export const metadata: Metadata = {
  title: 'Circuits and Lower Bounds | P versus NP | MathAtlas',
  description:
    'How many gates does a function need? Count circuits against functions, find the smallest formula for all 65,536 functions of four inputs, play circuit golf against a proven par, watch random restrictions flatten a shallow circuit while parity survives, and see why the determinant is easy and the permanent is hard.',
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

      {/* Demo 4 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Same Sum, Different Signs"
          theme="indigo"
          description={
            <p>
              The determinant and the permanent add up the same products, and only the signs differ. Tap entries to build a matrix, run
              the row operations, and see which of the two survives the shortcut.
            </p>
          }
        />
        <SameSumDifferentSigns />
        <DeepDive title="VP ≠ VNP: The Question with Plus and Times" accentColor="indigo">
          <p>
            In 1979 Leslie Valiant asked a version of P versus NP about polynomials. An <strong>arithmetic circuit</strong> starts
            from variables and constants, and each gate adds or multiplies two earlier results. <strong>VP</strong> is the class of
            polynomial families (of polynomially bounded degree) with circuits of polynomial size, and the determinant is in it.{' '}
            <strong>VNP</strong> allows a sum of exponentially many terms, each easy to compute. The permanent is in VNP, and Valiant
            proved that it is complete there over every field where 1 + 1 ≠ 0: if the permanent had small arithmetic circuits, so
            would everything in VNP. Where 1 + 1 = 0 a minus sign changes nothing, and the permanent is the determinant.
          </p>
          <p>
            <strong>The proofs of 2026.</strong> In November 2026 two AI laboratories released proofs that VP ≠ VNP over every field.
            Anthropic’s paper, by its model Claude, shows that the permanent of an m × m matrix needs more than m to the power
            c·(log m)<sup>1/3</sup> gates, which eventually passes every polynomial. OpenAI’s papers reach the same separation by their
            own argument. Both come with Lean proofs. Carlos Toledo, who has no part in either laboratory, rebuilt
            Anthropic’s, ran it through three checkers and derived the textbook statement from it in Lean. We found no outside re-run of
            OpenAI’s. Anthropic’s own notes say that no human mathematician has checked the argument. As of{' '}
            {VERIFIED_ON} neither paper has been refereed. The best method known for the permanent still takes about 2<sup>n</sup>{' '}
            steps, so a wide gap remains between the bound and the algorithm.
          </p>
          <p>
            <strong>Why it is not P ≠ NP.</strong> An arithmetic circuit has to compute the polynomial itself, correct for all values
            in the field, using only plus and times. A Boolean circuit reads bits, may use any trick on them, and only has to be right
            on the inputs it is given. So a lower bound for the first says nothing about the second. The known implication runs the
            other way. Peter Bürgisser showed that if VP = VNP, then every problem in NP would have small Boolean circuits (over ℂ the
            argument uses the Riemann hypothesis for Dedekind zeta functions). So VP ≠ VNP was the weaker statement of the two, the one
            expected to fall first, and P versus NP is as open as it was.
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
          <li>
            For circuits that only add and multiply, Lean proofs of November 2026 say that the permanent needs more than polynomial
            size (VP ≠ VNP). Anthropic’s has been re-checked independently, neither is refereed yet, and they do not settle P versus NP.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
