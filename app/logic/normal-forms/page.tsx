'use client';

import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CNFDNFConverterDemo } from '@/components/Logic/CNFDNFConverterDemo';
import { LogicGateDemo } from '@/components/Logic/LogicGateDemo';
import { KarnaughMapDemo } from '@/components/Logic/KarnaughMapDemo';

export default function NormalFormsPage() {
  return (
    <LogicPageLayout slug="normal-forms">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Boolean Algebra and Normal Forms
        </h2>
        <p className="text-foreground/80">
          Any formula can be rewritten into a standard shape, wired up as a
          circuit, or simplified on a grid. Here you do all three.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          CNF/DNF Converter
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a formula and press Next Step to watch it become CNF and DNF side
          by side, one named rule at a time.
        </p>
        <CNFDNFConverterDemo />
        <DeepDive title="From formula to normal form" accentColor="blue">
          <p>
            Every propositional formula can be rewritten into a standard shape.{' '}
            <strong>Conjunctive Normal Form</strong> (CNF) is a conjunction of disjunctions
            -- an AND of ORs. <strong>Disjunctive Normal Form</strong> (DNF) is the dual: an
            OR of ANDs. These normal forms are essential for SAT solving, circuit design, and
            automated reasoning.
          </p>
          <p>
            Converting to normal form is a mechanical process: first eliminate implications
            and biconditionals, then push negations inward using De Morgan&apos;s laws, and
            finally distribute to reach the target form. Watch each transformation step.
          </p>
          <p>
            <strong>Key insight:</strong> CNF is the input format for SAT solvers, making
            it central to computational logic. DNF makes satisfiability obvious (any true
            conjunction works) but can be exponentially larger than CNF.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Logic Gate Simulator
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a circuit and click the input switches to toggle them. Watch the
          signals flow through the gates to the output.
        </p>
        <LogicGateDemo />
        <DeepDive title="Formulas as circuits" accentColor="blue">
          <p>
            Boolean formulas have a direct physical realization as <strong>logic circuits</strong>.
            AND, OR, and NOT gates are the building blocks of every digital computer. Toggle
            the input switches and watch signals propagate through the circuit. Every circuit
            computes a boolean function.
          </p>
          <p>
            <strong>Key insight:</strong> NAND gates alone are functionally complete -- any
            boolean function can be built using only NAND gates. This is why NAND flash
            memory and NAND-based circuits dominate hardware design.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Karnaugh Maps
        </h2>
        <p className="text-foreground/80 mb-4">
          Click cells to set them to 1 and watch the minimal expression update.
          Neighboring cells differ in one variable, so each group of 1s collapses
          into a shorter term.
        </p>
        <KarnaughMapDemo />
        <DeepDive title="Karnaugh maps" accentColor="blue">
          <p>
            A <strong>Karnaugh map</strong> is a visual method for simplifying boolean
            expressions with 2-4 variables. The grid uses Gray code ordering so that adjacent
            cells differ in exactly one variable. Groups of adjacent 1s correspond to simplified
            product terms. Click cells to set values and watch the minimal expression emerge.
          </p>
          <p>
            <strong>Key insight:</strong> Karnaugh maps exploit the geometry of the Boolean
            hypercube. Each group of 2&#x1D4F; adjacent cells eliminates k variables from
            the corresponding product term, producing a minimal formula.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Every formula has equivalent CNF and DNF representations, obtained by mechanical transformation.</li>
          <li>Logic gates are the physical realization of boolean algebra -- the bridge from math to hardware.</li>
          <li>Karnaugh maps provide a visual method for finding minimal boolean expressions.</li>
          <li>CNF is the standard input for SAT solvers, the workhorses of automated reasoning.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/how-computers-work/designing-circuits">How Computers Work: Designing Circuits</ModuleLink> for sums of products and Karnaugh maps
          turned into gates, and the processor those gates add up to.
        </p>
      </section>
    </LogicPageLayout>
  );
}
