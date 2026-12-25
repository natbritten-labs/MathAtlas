import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TableauBuilderDemo } from '@/components/Logic/Tableaux/TableauBuilderDemo';
import { ArgumentValidatorDemo } from '@/components/Logic/Tableaux/ArgumentValidatorDemo';
import { CountermodelFinderDemo } from '@/components/Logic/Tableaux/CountermodelFinderDemo';

export const metadata: Metadata = {
  title: 'Truth Trees: Searching for a Counterexample | Mathematical Logic | MathAtlas',
  description: 'Grow truth trees by hand, test arguments with “for all” and “there is”, meet a tree that never ends, and search small worlds for a counterexample.',
};

export default function TableauxPage() {
  return (
    <LogicPageLayout slug="tableaux">
      <Opening title="Trees That Search for a Counterexample">
        To test a claim, try your hardest to make it false. Follow every way that could happen. If each one ends in a contradiction, your failure is a proof.
      </Opening>

      <Part
        title="Grow a Truth Tree"
        intro={<>The claim starts out denied. Take the blue formulas apart until every branch is dead or finished.</>}
        demo={<TableauBuilderDemo />}
        minHeight={900}
      >
        <Fact kind="Fact">
          A formula built from connectives is always true exactly when the tree for its denial closes on every branch.
        </Fact>
        <Prose>Evert Beth and Jaakko Hintikka found this method independently in 1955. Raymond Smullyan gave it the simple form used here, in a book of 1968. A truth table lists every case. A tree follows only the cases that still have a chance.</Prose>
      </Part>

      <Part
        title="Test an Argument"
        intro={<>Now with “for all” and “there is”. The first argument sounds absurd: in every bar there is someone such that, if they drink, everybody drinks.</>}
        demo={<ArgumentValidatorDemo />}
        minHeight={900}
      >
        <Prose>Try “the other way” and press “Keep going”. Everyone loves someone, so there is a second person, who loves a third, and so on. The branch keeps asking for new people. Yet two people who love each other would already refute the argument. The tree never thinks of using an old name for a new person.</Prose>
        <Drawer title="Why the drinker is no paradox">
          <p>Suppose somebody in the bar does not drink. Pick that person. “If they drink, everybody drinks” is true, because the “if” part is false. If there is no such person, everybody drinks, and then anyone will do.</p>
          <p>The sentence says nothing about causes. “If” in logic only rules out one case: the first part true and the second false. The puzzle also needs at least one person in the bar, and first-order logic assumes that no world is empty.</p>
        </Drawer>
      </Part>

      <Part
        title="Search the Small Worlds"
        intro={<>A counterexample is a world. So look through all worlds of one thing, then two, then three. You can also draw one yourself.</>}
        demo={<CountermodelFinderDemo />}
        minHeight={940}
      >
        <Fact kind="Fact">
          If a world is found, the argument is invalid. If none is found up to some size, that alone proves nothing.
        </Fact>
        <Drawer title="Two searches that need each other">
          <p>The tree finds a proof whenever the argument is valid. The search through small worlds finds a counterexample whenever a finite one exists. Run both side by side, and most questions get an answer.</p>
          <p>But some arguments are invalid and have only infinite counterexamples. “Always something larger” is one of them. For those, both searches can run for ever. In 1936 Alonzo Church and Alan Turing showed that no cleverer method will close this gap for all arguments.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A truth tree looks for a counterexample. If every branch closes, there is none.</>,
          <>A finished open branch is a counterexample, written out.</>,
          <>With quantifiers a tree can grow for ever, and you cannot always tell in advance.</>,
          <>Finding no small counterexample is evidence, not a proof.</>,
        ]}
      >
        <ModuleLink href="/logic/soundness-completeness">True and Provable</ModuleLink>, <ModuleLink href="/logic/sat-solvers">SAT Solvers</ModuleLink>, <ModuleLink href="/logic/what-cannot-be-decided">What Cannot Be Decided</ModuleLink>, and <ModuleLink href="/model-theory">Model Theory</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
