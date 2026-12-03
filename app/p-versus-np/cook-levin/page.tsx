import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LocalWindows } from '@/components/PvsNP/CookLevin/LocalWindows';
import { TableauCompiler } from '@/components/PvsNP/CookLevin/TableauCompiler';
import { CircuitToFormula } from '@/components/PvsNP/CookLevin/CircuitToFormula';

export const metadata: Metadata = {
  title: 'The Cook–Levin Theorem | P versus NP | MathAtlas',
  description:
    'Satisfiability is at least as hard as every problem in NP, and the proof is a compiler. Check a computation through 2 × 3 windows, compile a guessing machine into clauses and let a SAT solver find its accepting run, then turn a 3-colouring checker into 3-SAT one gate at a time.',
};

export default function CookLevinPage() {
  return (
    <PvsNPPageLayout slug="cook-levin">
      <PageHeader title="The Cook–Levin Theorem" theme="indigo">
        <p>
          In 1971 Stephen Cook proved something that sounds impossible: one problem, the satisfiability of logic
          formulas, is at least as hard as every problem in NP, including ones nobody has thought of yet. The proof is
          a compiler. It takes a machine that checks answers and writes out a formula that can be satisfied exactly
          when the machine can be made to accept. This lesson runs it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Computation Is Local"
          theme="indigo"
          description={
            <p>
              Point at any cell below the top row: the three cells above it are all that decide it. Then switch to
              Corrupt a cell, change one anywhere, and watch which 2 × 3 windows fail.
            </p>
          }
        />
        <LocalWindows />
        <DeepDive title="Why a Whole Computation Can Be Checked Through a Keyhole" accentColor="indigo">
          <p>
            Write a run of a Turing machine as a grid, the <em>tableau</em>: row t is the tape at time t, and the cell
            under the head also records the machine’s state. In one step the head rewrites the cell it is on and
            moves at most one cell. So a cell can only change if the head was on it or next to it a moment before,
            and what it changes to depends only on those neighbours. Every cell of row t + 1 is settled by the three
            cells above it.
          </p>
          <p>
            For a machine that makes choices, three cells above no longer fix the cell below, because the head may
            have more than one option. That is why the windows are 2 × 3 and not a single cell under three: a window
            sees the head’s old cell and both places it could go, so it can insist that what was written, where the
            head went and what state it entered all belong to the <em>same</em> rule. A window is legal if some one
            step of the machine produces it. The list is finite and depends only on the rule table, not on the input
            or the length of the run.
          </p>
          <p>
            The result is a purely local test. A grid is a genuine computation exactly when its first row is the
            start configuration and every 2 × 3 window is legal: a very large AND of very small checks, each looking
            at six cells. (The first row has exactly one head; legal windows then keep it that way, row after row.)
          </p>
          <p>
            Locality is the only fact about Turing machines the theorem uses. Any reasonable model of computation in
            which one step changes a bounded amount of state near a bounded number of places has it too, which is why
            the same proof goes through for all of them, and why nothing here depends on the details of this
            particular kind of machine.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Compiler"
          theme="indigo"
          description={
            <p>
              Press Solve and watch a SAT solver fill in the tableau of a machine it never runs. Then flip an input
              symbol, shorten the time bound, or try the no-instance, and step through the four groups of clauses.
            </p>
          }
        />
        <TableauCompiler />
        <DeepDive title="The Theorem, and How the Clauses Are Written" accentColor="indigo">
          <p>
            <strong>Theorem (Cook 1971; Levin 1973).</strong> Satisfiability is NP-complete. It is in NP, because a
            satisfying assignment is a certificate that is easy to check. And every problem in NP reduces to it in
            polynomial time. A problem in NP has a polynomial-time verifier; a verifier is a machine; and the question
            “does this machine accept this input, together with some certificate, within T steps?” compiles to a
            formula whose size is polynomial in T. The formula is satisfiable exactly when the answer is yes. In this
            demo the certificate is the machine’s sequence of guesses, which is the same thing seen from the
            machine’s side.
          </p>
          <p>
            The compiler makes one variable for each triple (time, cell, content), where a content is a tape symbol
            or a state sitting over a symbol. <em>Start</em> pins row 0. <em>One thing per cell</em> is one clause
            saying “at least one content” and one two-literal clause for each pair of contents saying “not both”.{' '}
            <em>Accept</em> is a single clause listing every place the accepting state could appear. All the work is
            in <em>Legal moves</em>, which this demo writes as three kinds of implication for every cell: a head does
            one of the things its rule allows, on its own cell and on the neighbour it steps to; a symbol with no head
            on it stays; and a head appears only where a rule could have sent it. Each clause mentions cells inside
            one 2 × 3 window and, below a correct first row, together they hold exactly when every window is legal. Listing the legal windows
            one by one, as the textbook proof does, gives an equivalent but much longer formula.
          </p>
          <p>
            The count is what matters. The tableau has (T + 1) rows and, for a head that can travel T cells, on the
            order of T columns. Each cell contributes a fixed number of variables and clauses that depends on the
            machine and not on the input. So the formula has on the order of T² variables and clauses, and writing it
            down takes polynomial time. Nothing in the compiler searches for the accepting run; that job is passed to
            whoever has to satisfy the formula.
          </p>
          <p>
            Cook’s paper is “The Complexity of Theorem-Proving Procedures” (1971). Leonid Levin obtained the same
            result independently in the Soviet Union and published it in 1973. The consequence is a single test
            case for the whole class: a polynomial-time algorithm for satisfiability would give one for every problem
            in NP, so P = NP if and only if satisfiability is in P. Whether such an algorithm exists is the open
            question. The solver in this demo is fast because the instances are tiny and highly structured; that is
            evidence about these instances and nothing more.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="From Any Checker to 3-SAT"
          theme="indigo"
          description={
            <p>
              Walk through the four stages, tapping gates to see their clauses. Then tap pairs of vertices to add
              edges, or join vertices 0–3 completely, and watch the formula become unsatisfiable.
            </p>
          }
        />
        <CircuitToFormula />
        <DeepDive title="Tseitin’s Encoding, and Why Three Literals" accentColor="indigo">
          <p>
            In practice nobody compiles Turing machines. A checker for inputs of a fixed size is a circuit, and a
            circuit turns into clauses one gate at a time. Give each wire a variable and, for each gate, write the few
            clauses that say its output equals the gate applied to its inputs. For z = a ∧ b they are (¬z ∨ a),
            (¬z ∨ b) and (z ∨ ¬a ∨ ¬b). Add one clause saying the output wire is true. The formula is linear in the
            size of the circuit, and its satisfying assignments are exactly the inputs the circuit accepts, each
            extended by the values on its wires. This is Tseitin’s encoding (1968), and it is how hardware and
            software verification problems are handed to SAT solvers today.
          </p>
          <p>
            A clause with more than three literals can be broken into a chain of three-literal clauses linked by
            fresh variables, without changing whether the formula can be satisfied. So satisfiability stays
            NP-complete when every clause has at most three literals. This problem, 3-SAT, appears in Richard
            Karp’s 1972 list of 21 NP-complete problems, and it has been the usual starting point for hardness
            proofs ever since. With at most two literals per clause the problem is different in kind: 2-SAT can be
            solved in polynomial time. The step from two literals to three is where the hardness appears.
          </p>
          <p>
            Nothing in this demo is special to colouring. Replace the checker by any polynomial-size circuit that
            verifies a certificate, and the same two steps produce a 3-SAT formula that is satisfiable exactly when a
            valid certificate exists. That is the Cook–Levin theorem in the form people use.
          </p>
          <p>
            The phrase “NP-complete”, and the practice of proving a new problem hard by translating a known
            NP-complete problem into it, both descend from this theorem. Note what it does and does not say:
            NP-complete problems are the hardest problems <em>in NP</em>, not the hardest problems there are, and
            many of their instances, like the ones on this page, are easy in practice. See also: The Web of
            Reductions, and Reductions in the Computational Complexity module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>A grid of symbols is a genuine computation exactly when its first row is right and every 2 × 3 window is legal.</li>
          <li>
            “This machine accepts within T steps” compiles to a formula with on the order of T² variables and clauses.
          </li>
          <li>
            Satisfiability is therefore NP-complete (Cook 1971, Levin 1973): P = NP if and only if it is in P, and
            that is open.
          </li>
          <li>
            Any checking circuit becomes 3-SAT in linear size: a few clauses per gate, then long clauses split into
            chains.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
