'use client';

import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SATSolverDemo } from '@/components/Logic/SATSolverDemo';
import { LogicCircuitBuilderDemo } from '@/components/Logic/LogicCircuitBuilderDemo';
import { SudokuLogicDemo } from '@/components/Logic/SudokuLogicDemo';

export default function LogicInPracticePage() {
  return (
    <LogicPageLayout slug="logic-in-practice">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Logic in Practice</h2>
        <p className="text-foreground/80">
          Logic runs real machines: solvers that check chips, gates that do
          arithmetic, and the reasoning behind every Sudoku.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">SAT Solver Visualizer</h2>
        <p className="text-foreground/80 mb-4">
          Pick a formula and step through the DPLL search. Clauses turn blue when
          satisfied and red on a conflict, which forces a backtrack.
        </p>
        <SATSolverDemo />
        <DeepDive title="The satisfiability problem" accentColor="blue">
          <p>
            Mathematical logic is not just theory -- it powers real technology. SAT solvers
            verify hardware and software, logic gates are the physical substrate of computation,
            and constraint satisfaction underlies everything from scheduling to puzzle solving.
          </p>
          <p>
            The <strong>Boolean satisfiability problem</strong> (SAT) asks whether a CNF formula
            has a satisfying assignment. Despite being NP-complete, modern SAT solvers handle
            formulas with millions of variables using clever techniques: unit propagation,
            pure literal elimination, and systematic backtracking (DPLL algorithm).
          </p>
          <p>
            <strong>Key insight:</strong> SAT solvers are the engine behind hardware
            verification, software testing, AI planning, and cryptanalysis. The gap between
            NP-completeness in theory and practical efficiency is one of the great
            success stories of computer science.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Logic Circuit Builder</h2>
        <p className="text-foreground/80 mb-4">
          Choose a circuit and toggle the inputs to watch signals propagate. Try
          the Half Adder: an XOR gives the sum and an AND gives the carry.
        </p>
        <LogicCircuitBuilderDemo />
        <DeepDive title="Circuits compute truth functions" accentColor="blue">
          <p>
            Every boolean function has a circuit implementation. AND, OR, NOT, and XOR gates
            combine to compute any truth function. Toggle the inputs and watch signals propagate
            through the wires. The half adder -- which computes a one-bit sum and carry -- is
            the building block of every CPU&apos;s arithmetic unit.
          </p>
          <p>
            <strong>Key insight:</strong> The correspondence between boolean algebra and
            digital circuits is exact. Circuit optimization is literally boolean simplification
            -- the Karnaugh maps from the previous lesson directly reduce gate count.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Sudoku as Logic</h2>
        <p className="text-foreground/80 mb-4">
          Click a cell to cycle its value, or press Auto-Solve. Every row, column,
          and box has to end up holding each value once.
        </p>
        <SudokuLogicDemo />
        <DeepDive title="Sudoku as constraint satisfaction" accentColor="blue">
          <p>
            A Sudoku puzzle is a <strong>constraint satisfaction problem</strong>: each cell
            must have exactly one value, and each row, column, and box must contain all values.
            These constraints can be expressed as propositional formulas. Solving the puzzle
            is equivalent to finding a satisfying assignment -- logic in action.
          </p>
          <p>
            <strong>Key insight:</strong> Constraint propagation (if a cell must be 3,
            eliminate 3 from its row, column, and box) is exactly unit propagation in the
            corresponding SAT encoding. The techniques of logic directly solve the puzzle.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>SAT solvers turn the theory of propositional logic into a practical tool for millions-variable problems.</li>
          <li>Logic gates are the physical realization of boolean algebra -- the foundation of all digital hardware.</li>
          <li>Constraint satisfaction problems (like Sudoku) are logic problems in disguise.</li>
          <li>The bridge between mathematical logic and practical computation is direct and deep.</li>
        </ul>
      </section>
    </LogicPageLayout>
  );
}
