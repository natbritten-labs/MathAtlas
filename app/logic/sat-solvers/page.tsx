import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { FightTheSolver } from '@/components/Logic/Sat/FightTheSolver';
import { HardnessPeak } from '@/components/Logic/Sat/HardnessPeak';
import { PackTheBoard } from '@/components/Logic/Sat/PackTheBoard';

export const metadata: Metadata = {
  title: 'Inside a SAT Solver: Clause Learning You Can Play Against | Mathematical Logic | MathAtlas',
  description: 'Make choices, watch consequences cascade through an implication graph, learn from every clash, and measure the peak in difficulty near ratio 4.27.',
};

export default function SatSolversPage() {
  return (
    <LogicPageLayout slug="sat-solvers">
      <Opening title="SAT Solvers">
        Can this list of demands be met? With 300 letters there are more combinations than atoms in the visible universe, and yet programs answer such questions every day. They do it by learning from their mistakes.
      </Opening>

      <Part
        title="Play Against a Solver"
        intro={<>Choose values until every demand is met. After each choice, whatever is forced happens by itself. When you hit a clash, find out which choices were to blame.</>}
        demo={<FightTheSolver />}
        minHeight={1150}
      >
        <Fact kind="Rule" name="resolution">
          From <em>A</em> ∨ <em>x</em> and <em>B</em> ∨ ¬<em>x</em> you may conclude <em>A</em> ∨ <em>B</em>. Every demand the solver learns comes from the given ones by this rule alone.
        </Fact>
        <Drawer title="What makes it fast">
          <p>The basic search, guess and follow the consequences, goes back to Martin Davis, Hilary Putnam, George Logemann and Donald Loveland in the early 1960s. The great leap came in the 1990s. João Marques-Silva and Karem Sakallah’s solver GRASP (1996) worked out the reason for each clash and wrote it down as a new clause, so that no mistake was made twice.</p>
          <p>Chaff, from Princeton in 2001, made following consequences very cheap by watching just two letters of each clause. It also learned to choose letters that took part in recent clashes. The solver on this page does all of this. For a proof that a separate program can check line by line, see <ModuleLink href="/coloring-the-plane/how-a-solver-proves-it">How a Solver Proves It</ModuleLink>.</p>
        </Drawer>
      </Part>

      <Part
        title="Where the Hard Problems Are"
        intro={<>Make random problems with more and more demands per letter. Suddenly they stop having solutions. Right there, they are also hardest to settle.</>}
        demo={<HardnessPeak />}
        minHeight={920}
      >
        <Prose>David Mitchell, Bart Selman and Hector Levesque reported this peak in 1992. Methods from statistical physics predict that for large problems the change happens at about 4.267 demands per letter.</Prose>
        <Drawer title="What has been proved about the threshold">
          <p>In 1999 Ehud Friedgut proved that the change becomes as sharp as you like when the problems grow. That did not say whether it settles at one fixed ratio. For demands with many letters each, Jian Ding, Allan Sly and Nike Sun proved in 2015 that it does, exactly where the physicists had said. For three letters per demand, refereed work puts the change between 3.52 and 4.49.</p>
          <p>Preprints from 2026 go further. Gaia Carenini, and separately OpenAI, have given proofs that there is one fixed ratio for every number of letters from three up. David Gamarnik and Dmitry Panchenko have since written their own accounts of this. In a preprint of 13 December 2026, Dimitris Achlioptas and Fedor Vorobyev claim that the ratio is always the one that physics predicts, 4.26678… for three letters. They have released a Lean proof. We have found no check of it by a named outsider, as of 25 December 2026.</p>
        </Drawer>
      </Part>

      <Part
        title="Will the Tiles Fit?"
        intro={<>A puzzle about shapes becomes a list of demands about switches. Take a bite out of the board and let the solver decide.</>}
        demo={<PackTheBoard />}
        minHeight={1050}
      >
        <Prose>Dominoes on a board without two opposite corners are a famous case, posed by Max Black in 1946. A person who thinks of coloring the cells needs one sentence. A solver that only follows its rules has to work, and the work grows very quickly with the board. Clause learning is powerful, but it cannot count.</Prose>
      </Part>

      <Closing
        points={[
          <>Follow what is forced, choose when nothing is, and learn from every clash.</>,
          <>If a clash comes when there is no choice left to undo, the problem has no solution.</>,
          <>Random problems are hardest where about half of them can be solved.</>,
          <>All known methods are slow on some problems. Whether that must be so is the question of P versus NP.</>,
        ]}
      >
        <ModuleLink href="/computational-complexity/satisfiability">Satisfiability</ModuleLink>, <ModuleLink href="/p-versus-np">P versus NP</ModuleLink>, and <ModuleLink href="/logic/normal-forms">Normal Forms</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
