import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TranslationChain } from '@/components/PvsNP/Reductions/TranslationChain';
import { KarpsTree } from '@/components/PvsNP/Reductions/KarpsTree';
import { SearchFromDecision } from '@/components/PvsNP/Reductions/SearchFromDecision';

export const metadata: Metadata = {
  title: 'The Web of Reductions | P versus NP | MathAtlas',
  description:
    'A reduction rewrites one problem as another so that the answers match. Send a 3-SAT formula through Vertex Cover into Subset Sum and carry its solution there and back, explore the tree of Karp’s 21 NP-complete problems with live instances, and build a solution out of nothing but yes/no answers.',
};

export default function TheWebOfReductionsPage() {
  return (
    <PvsNPPageLayout slug="the-web-of-reductions">
      <PageHeader title="The Web of Reductions" theme="indigo">
        <p>
          A reduction is a translator. It rewrites any instance of one problem as an instance of another, so that the
          two have the same answer. A year after Cook’s theorem, Richard Karp used reductions to show that twenty-one
          well-known problems from all over mathematics, about graphs, sets, schedules and sums, were the same problem
          wearing different clothes. This lesson runs the translations, in both directions.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Chain of Translations"
          theme="indigo"
          description={
            <p>
              Press Solve and carry forward and watch one solution appear in three worlds. Then clear it and work
              backwards by ticking numbers until the sum hits the target, or try All eight clauses and see all three
              searches come back empty.
            </p>
          }
        />
        <TranslationChain />
        <DeepDive title="What a Reduction Is, and These Two in Particular" accentColor="indigo">
          <p>
            A <em>polynomial-time many-one reduction</em> from a problem A to a problem B, also called a Karp reduction,
            is a function f that can be computed in polynomial time and satisfies: x is a yes-instance of A exactly when
            f(x) is a yes-instance of B. Reductions compose, since running one polynomial-time translator after another
            is still polynomial time. Two consequences follow at once. If A reduces to B and B is in P, then A is in P:
            translate, then solve. And read the other way, if A is NP-hard then so is B. A problem is{' '}
            <em>NP-complete</em> if it is in NP and every problem in NP reduces to it.
          </p>
          <p>
            <strong>3-SAT to Vertex Cover.</strong> For a formula with n variables and m clauses, draw an edge for each
            variable joining its two literals, a triangle for each clause, and an edge from each triangle corner to the
            literal it names. Any cover needs one end of each variable edge and two corners of each triangle, which is
            already n + 2m vertices. A cover of exactly that size has no vertex to spare, so in each triangle the one
            corner left out must have its link covered from the far end, by a literal the cover chose. Reading the
            chosen literals as “true” gives an assignment in which every clause has a true literal, and the argument
            runs equally well in reverse.
          </p>
          <p>
            <strong>Vertex Cover to Subset Sum.</strong> Number the edges and give each a digit position. A vertex
            becomes a number with a leading 1 and a 1 in the position of each edge it touches; each edge also gets a
            slack number with a single 1. The target is k followed by all 2s. A column can collect at most three 1s, so
            in base 4 no column carries into its neighbour, and the sum can be read digit by digit: the leading digit
            counts vertices, and an edge’s digit reaches 2 exactly when at least one of its ends was chosen. Both
            constructions are the textbook ones, as found in Garey and Johnson (1979), Sipser, and Cormen, Leiserson,
            Rivest and Stein.
          </p>
          <p>
            Notice how long the numbers are: one digit for every edge. That is essential. When the numbers are small,
            dynamic programming solves Subset Sum in time proportional to the count of numbers times the target, which
            is fast. Subset Sum is hard only when its numbers have many digits, a situation called <em>weak</em>{' '}
            NP-completeness. See also: P versus NP in the Computational Complexity module, which searches Subset Sum
            directly, and Reductions there, for three other translations out of 3-SAT.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Karp’s Twenty-One"
          theme="indigo"
          description={
            <p>
              Tap any problem to read what it asks and see the path of reductions that reaches it from Satisfiability.
              Problems marked with a dot come with a tiny instance, solved in front of you; press New instance for
              another.
            </p>
          }
        />
        <KarpsTree />
        <DeepDive title="Why This Paper Mattered as Much as Cook’s" accentColor="indigo">
          <p>
            Cook’s theorem (1971) showed that one problem from logic, Satisfiability, is as hard as anything in NP. On
            its own that could have been a curiosity. Richard Karp’s 1972 paper “Reducibility Among Combinatorial
            Problems” showed it was nothing of the kind. Starting from Satisfiability and reducing step by step, he
            proved the same of twenty more problems: finding cliques, covering and packing sets, colouring graphs,
            routing through every vertex, sequencing jobs, splitting numbers evenly. These were the problems people in
            operations research and computer science actually needed to solve, and had been failing to solve
            efficiently for years.
          </p>
          <p>
            The tree shows the reductions Karp gave, but the conclusion is stronger than the tree. Each of the 21 is in
            NP, so by Cook’s theorem each reduces to Satisfiability; and Satisfiability reduces to each of them along
            the arrows. So any one of them reduces to any other. Either all of them have polynomial-time algorithms or
            none of them does, and nobody knows which. Most researchers believe none does, but that is a belief, not a
            theorem.
          </p>
          <p>
            Two terms are worth keeping apart. A problem is <em>NP-hard</em> if every problem in NP reduces to it. It
            is <em>NP-complete</em> if, in addition, it is itself in NP. NP-complete problems are the hardest problems
            in NP; they are not the hardest problems there are, and they are not unsolvable. Each can be solved by
            exhaustive search in exponential time, and many instances met in practice are easy. Some names have also
            shifted since 1972: Karp’s Knapsack is what is now called Subset Sum, and his Hitting Set asks for a set
            meeting each given set in <em>exactly</em> one element.
          </p>
          <p>
            Stephen Cook received the Turing Award in 1982 and Richard Karp in 1985. Michael Garey and David Johnson’s
            1979 book <em>Computers and Intractability</em> catalogued more than 300 NP-complete problems, and the
            list has grown into the thousands since.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Finding from Deciding"
          theme="indigo"
          description={
            <p>
              Press Play and watch an assignment locked in one variable at a time, using only yes/no answers; then
              switch to the largest clique. Turn on Make the oracle lie once and see what the verifier catches and what
              it cannot.
            </p>
          }
        />
        <SearchFromDecision />
        <DeepDive title="Self-Reducibility: Why a Yes/No Question Is Enough" accentColor="indigo">
          <p>
            P versus NP is stated for decision problems, questions with a yes or no answer. That can look like a
            cheat: who wants to know that a schedule exists without being handed one? The demo shows why nothing is
            lost. A satisfying assignment can be extracted with n + 1 calls to a procedure that only decides
            satisfiability, because fixing a variable in a formula gives another formula. The size of the largest
            clique comes from a binary search with about log<sub>2</sub> n questions of the form “is there a clique of
            size at least k?”, and the clique itself from n more.
          </p>
          <p>
            This property is called <em>self-reducibility</em>, and every NP-complete problem has a form of it: its
            search version, and where there is one its optimisation version, are polynomial-time equivalent to its
            decision version. So P = NP really would mean that solutions and optima could be <em>found</em> in
            polynomial time, not merely shown to exist. Whether that is so is the open question; and a polynomial-time
            algorithm need not be a practical one.
          </p>
          <p>
            The same is not known for every problem in NP. For factoring, for instance, the natural task is a search
            and the yes/no version has to be set up with some care, and under plausible but unproved assumptions there
            are NP problems whose search version is harder than their decision version.
          </p>
          <p>
            These procedures use a different kind of reduction from the first demo. A Karp reduction translates one
            instance into one instance and passes the answer straight through. Here the algorithm calls the oracle
            many times and thinks in between; that is a <em>Turing reduction</em>, also called a Cook reduction. When
            the oracle lies, the difference between yes and no shows again: a wrong solution is caught by checking it,
            but a false “no”, or a clique that is valid and merely not the largest, leaves nothing to check.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>
            A reduction translates instances of A into instances of B with the same answer, in polynomial time; a fast
            algorithm for B then gives one for A.
          </li>
          <li>
            Gadgets do the translating: variables become edges, clauses become triangles, edges become digits, and
            solutions travel both ways.
          </li>
          <li>
            Karp (1972) showed 21 problems NP-complete; thousands are known now, and either all are in P or none is,
            which is open.
          </li>
          <li>
            For NP-complete problems a yes/no oracle is enough to find solutions and optima, with polynomially many
            questions.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
