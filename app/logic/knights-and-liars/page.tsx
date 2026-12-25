import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { IslandPuzzle } from '@/components/Logic/Islands/IslandPuzzle';
import { BuildAnIsland } from '@/components/Logic/Islands/BuildAnIsland';
import { OneQuestion } from '@/components/Logic/Islands/OneQuestion';

export const metadata: Metadata = {
  title: 'Truth-Tellers and Liars: Logic Puzzles with Worked Reasoning | Mathematical Logic | MathAtlas',
  description: 'Endless islands of honest people and liars, each with exactly one solution and its reasoning, plus a puzzle maker and the one-question riddle.',
};

export default function KnightsAndLiarsPage() {
  return (
    <LogicPageLayout slug="knights-and-liars">
      <Opening title="Honest People and Liars">
        On these islands everyone either always tells the truth or always lies, and they look the same. Their words are still worth something, because even a lie tells you what is not the case.
      </Opening>

      <Part
        title="Who Is Who?"
        intro={<>Mark each person and see whether the words fit. If you get stuck, ask for one step of the reasoning.</>}
        demo={<IslandPuzzle />}
        minHeight={860}
      >
        <Fact kind="Key">
          If a person says <em>S</em>, then the person is honest exactly when <em>S</em> is true. Writing <em>h</em> for “this person is honest”, their words give you the formula <em>h</em> ↔ <em>S</em>.
        </Fact>
        <Prose>That one formula turns every island into <ModuleLink href="/logic/propositional-logic">propositional logic</ModuleLink>. Raymond Smullyan filled whole books with puzzles of this kind, beginning in 1978 with <em>What Is the Name of This Book?</em>, and used them to lead readers as far as Gödel’s theorem.</Prose>
      </Part>

      <Part
        title="Make Your Own"
        intro={<>Choose what they say. A good puzzle leaves exactly one world standing.</>}
        demo={<BuildAnIsland />}
        minHeight={760}
      >
        <Drawer title="Two ways to solve the same thing">
          <p>The map of worlds is the way of truth: list every case and cross out those that fail. It always works, and it doubles in size with every person.</p>
          <p>The reasoning in the puzzle above is the way of proof: start from what was said and take small steps that cannot go wrong. For islands both ways give the same answer. Whether that is so in general is one of the great questions of logic, and <ModuleLink href="/logic/soundness-completeness">True and Provable</ModuleLink> is about its answer.</p>
        </Drawer>
      </Part>

      <Part
        title="One Question, One Way Out"
        intro={<>The guard may be a liar, and may also refuse to speak your language. Design a question whose answer you can use anyway.</>}
        demo={<OneQuestion />}
        minHeight={920}
      >
        <Drawer title="A liar who has to help you">
          <p>Let <em>Q</em> be your question. You hear “yes” exactly when <em>Q</em> ↔ <em>h</em> is true. You want to hear “yes” exactly when <em>d</em> is true. So you need <em>Q</em> ↔ <em>h</em> to be equivalent to <em>d</em>. Solve for <em>Q</em>, and you get <em>d</em> ↔ <em>h</em>: “Is it the case that the first door leads out exactly when you are honest?”</p>
          <p>With unknown words the same trick needs one more ↔. In 1996 George Boolos published a harder version with three gods, one of whom answers at random, and called it the hardest logic puzzle ever. He credited Smullyan, and the unknown words to John McCarthy.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Someone who always lies is as useful as someone who never does, once you know how to listen.</>,
          <>“This person is honest exactly when what they say is true” turns the words into a formula.</>,
          <>To settle someone, suppose the opposite and look for a clash.</>,
        ]}
      >
        <ModuleLink href="/logic/what-cannot-be-decided">What Cannot Be Decided</ModuleLink> for liars who talk about themselves, and <ModuleLink href="/logic/modal-logic">Possible Worlds</ModuleLink> for puzzles about what others know.
      </Closing>
    </LogicPageLayout>
  );
}
