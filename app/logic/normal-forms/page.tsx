import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CNFDNFConverterDemo } from '@/components/Logic/NormalForms/CNFDNFConverterDemo';
import { KarnaughMapDemo } from '@/components/Logic/NormalForms/KarnaughMapDemo';
import { DecisionDiagramDemo } from '@/components/Logic/NormalForms/DecisionDiagramDemo';

export const metadata: Metadata = {
  title: 'Normal Forms, Karnaugh Maps and Decision Diagrams | Mathematical Logic | MathAtlas',
  description: 'Rewrite formulas into conjunctive or disjunctive form by hand, minimize them on a 3D doughnut, and drag the variable order of a decision diagram.',
};

export default function NormalFormsPage() {
  return (
    <LogicPageLayout slug="normal-forms">
      <Opening title="Normal Forms and Decision Diagrams">
        One truth table can be written in endless ways. Machines prefer a few standard shapes. Choosing the shape well can be the difference between a diagram with 12 questions and one with 126.
      </Opening>

      <Part
        title="Rewriting, One Law at a Time"
        intro={<>Every formula can be turned into a list of demands, each an “or” of letters and negated letters. Or into a list of cases. Get there by pressing its signs.</>}
        demo={<CNFDNFConverterDemo />}
        minHeight={980}
      >
        <Fact>
          Every formula of propositional logic is equivalent to one in conjunctive normal form (CNF) and to one in disjunctive normal form (DNF).
        </Fact>
        <Drawer title="Why spreading explodes, and the trick that avoids it">
          <p>Take <em>n</em> pairs joined by “or”: (<em>a</em><sub>1</sub> ∧ <em>b</em><sub>1</sub>) ∨ … ∨ (<em>a</em><sub>n</sub> ∧ <em>b</em><sub>n</sub>). Its CNF needs one clause for each way to pick a letter from every pair, which makes 2<sup>n</sup> clauses, and no cleverer CNF on the same letters is shorter.</p>
          <p>In 1968 G. S. Tseitin gave each part of the formula a new letter of its own, with a few clauses saying what it stands for. The list then grows only in step with the formula. This is how problems are handed to <ModuleLink href="/logic/sat-solvers">SAT solvers</ModuleLink>, and it is the heart of the proof that <ModuleLink href="/p-versus-np/cook-levin">satisfiability is NP-complete</ModuleLink>.</p>
        </Drawer>
      </Part>

      <Part
        title="The Shortest Formula, on a Doughnut"
        intro={<>Four letters make 16 cases. Lay them out so that neighbors differ in one letter only, and the edges join up: the natural shape for the table is a ring.</>}
        demo={<KarnaughMapDemo />}
        minHeight={900}
      >
        <Prose>Maurice Karnaugh published this kind of map in 1953 for people who designed switching circuits, improving on a chart by Edward Veitch from the year before. Merging two neighbors uses one law: (<em>x</em> ∧ <em>s</em>) ∨ (<em>x</em> ∧ ¬<em>s</em>) is just <em>x</em>.</Prose>
      </Part>

      <Part
        title="A Diagram You Can Reorder"
        intro={<>Instead of listing rows, ask about one letter at a time and share every part that repeats. The order in which you ask makes all the difference.</>}
        demo={<DecisionDiagramDemo />}
        minHeight={1050}
      >
        <Fact name="Randal Bryant, 1986">
          Fix an order of the letters. Then every truth function has exactly one reduced decision diagram.
        </Fact>
        <Drawer title="What such a diagram makes easy">
          <p>Once the diagram is built, hard questions become simple. Is the formula always true? Look whether the diagram is just the end marked “true”. Are two formulas equivalent? Compare diagrams. How many rows are true? Add up from the bottom.</p>
          <p>There is no free lunch. For some functions, such as the middle digit of a product of two numbers, the diagram is huge in every order. And finding the best order is itself a hard problem: deciding whether an order can be improved is NP-complete, as Beate Bollig and Ingo Wegener showed in 1996.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>CNF is a list of demands, DNF a list of cases. Every formula has both.</>,
          <>Spreading out can grow exponentially. Naming the parts keeps the size in check.</>,
          <>A decision diagram shares repeated work, and its size depends on the order of the questions.</>,
        ]}
      >
        <ModuleLink href="/how-computers-work/logic-gates">Logic Gates</ModuleLink> and <ModuleLink href="/logic/logic-in-practice">Logic at Work</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
