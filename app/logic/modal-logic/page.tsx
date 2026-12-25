import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DrawnWorlds } from '@/components/Logic/Modal/DrawnWorlds';
import { PaintedForeheads } from '@/components/Logic/Modal/PaintedForeheads';
import { BuriedChest } from '@/components/Logic/Modal/BuriedChest';

export const metadata: Metadata = {
  title: 'Possible Worlds: Modal Logic and Knowing That Others Know | Mathematical Logic | MathAtlas',
  description: 'Draw possible worlds and arrows and see which laws of necessity hold, then solve puzzles where silence tells everyone something.',
};

export default function ModalLogicPage() {
  return (
    <LogicPageLayout slug="modal-logic">
      <Opening title="Possible Worlds">
        “It must rain.” “She knows it rained.” “It will always rain.” These say more than “it rains”. One picture serves for all of them: several worlds, and arrows that say which ones count as possible from where you are.
      </Opening>

      <Part
        title="Draw the Worlds"
        intro={<>Move between the worlds, draw arrows, and watch the laws switch on and off. Each law turns out to be a shape.</>}
        demo={<DrawnWorlds />}
        minHeight={1160}
      >
        <Fact kind="Fact">
          □<em>p</em> → <em>p</em> is true at every world, however <em>p</em> is spread over them, exactly when every world has an arrow to itself.
        </Fact>
        <Prose>C. I. Lewis began the modern study of “must” and “can” in the 1910s, and wrote down several competing lists of laws. Around 1960 Saul Kripke and others gave them this common picture. Which list is right? That depends on what the arrows stand for.</Prose>
        <Drawer title="When the box means “provable”">
          <p>Let □<em>p</em> say that <em>p</em> has a proof in some fixed theory of numbers. Then □<em>p</em> → <em>p</em> says “if this can be proved, then it is so”. You would expect the theory to agree. But by a theorem of Martin Löb from 1955, the theory proves that statement only for those <em>p</em> that it proves anyway.</p>
          <p>Written with boxes, Löb’s theorem is □(□<em>p</em> → <em>p</em>) → □<em>p</em>. It holds on a finite picture exactly when two steps can always be made in one, and no path of arrows leads round in a circle. In 1976 Robert Solovay showed that this law, with the usual rules, captures everything that a theory such as Peano arithmetic can prove about its own provability in this language.</p>
          <p>Gödel’s second incompleteness theorem is one instance. Put “false” for <em>p</em>.</p>
        </Drawer>
      </Part>

      <Part
        title="Paint on the Forehead"
        intro={<>Some people have paint on their foreheads, and nobody sees their own. Someone asks again and again whether anybody knows. Why does repeating the question help?</>}
        demo={<PaintedForeheads />}
        minHeight={1080}
      >
        <Fact kind="Fact">
          If <em>k</em> people have paint and somebody says aloud that there is paint, exactly those <em>k</em> step forward at question number <em>k</em>.
        </Fact>
        <Prose>With two or more painted people, everyone can already see paint. The host seems to say nothing new. But now everybody knows that everybody knows it, and so on without end. This is called common knowledge. Switch the host off and see what is lost.</Prose>
      </Part>

      <Part
        title="The Buried Chest"
        intro={<>Rhea knows the row, Cole knows the column. They never tell each other what they know. Still, after three lines both know the place, and so do you.</>}
        demo={<BuriedChest />}
        minHeight={1060}
      >
        <Prose>A puzzle of this kind about a birthday, set in a school contest in Singapore, went round the world in 2015. The method is always the same. After each line, cross out the places where the speaker could not have said it.</Prose>
      </Part>

      <Closing
        points={[
          <>“Must” means true in every world an arrow leads to, and “can” means true in at least one.</>,
          <>Laws about □ and ◇ correspond to shapes that the arrows can have.</>,
          <>To know something is to have ruled out every world where it fails.</>,
          <>A public statement changes what people know about each other, even if everyone knew it already.</>,
        ]}
      >
        <ModuleLink href="/logic/knights-and-liars">Honest People and Liars</ModuleLink>, <ModuleLink href="/logic/building-godels-sentence">Building Gödel’s Sentence</ModuleLink>, <ModuleLink href="/game-theory">Game Theory</ModuleLink>, and <ModuleLink href="/topology">Topology</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
