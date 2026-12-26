import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { HowLong } from '@/components/CellularAutomata/Limits/HowLong';
import { LangtonsAnt } from '@/components/CellularAutomata/Limits/LangtonsAnt';
import { OneRowDecided } from '@/components/CellularAutomata/Limits/OneRowDecided';

export const metadata: Metadata = {
  title: 'What We Can Never Know: Undecidable Questions and Langton’s Ant | Cellular Automata | MathAtlas',
  description: 'Decide any one-row rule, follow Langton’s ant from ten squares said to keep it off the highway for ever, and hunt for small patterns that live long.',
};

export default function LimitsPage() {
  return (
    <CellularAutomataPageLayout slug="what-we-can-never-know">
      <Opening title="What We Can Never Know">
        We know the rule completely. It fits on a postcard, and there is no chance in it. Surely every question about it can then be answered, given enough patience? No. For some questions it is proved that no method works in all cases.
      </Opening>

      <Part title="One Row: Always an Answer" intro={<>Can this rule be run backwards? Does every row have a past? On a single row a computer can always find out.</>} demo={<OneRowDecided />} minHeight={950}>
        <Fact kind="Theorem" name="Jarkko Kari, 1990">
          For rules on a flat grid, no computer program can decide in every case whether the rule can be run backwards.
        </Fact>
        <Prose>So one more dimension makes the difference between a routine calculation and an impossible one. For particular rules on the plane the question can be settled, as it was for Life.</Prose>
        <Drawer title="Where the impossibility comes from">
          <p>Kari started from tilings. In 1966 Robert Berger proved that no program can decide, for every set of square tiles with coloured edges, whether they can cover the plane with matching edges. Behind that lies Alan Turing’s result of 1936: no program can tell for every program whether it will ever stop, and one can make tiles whose rows are the steps of a computer.</p>
          <p>Kari then built, for any set of tiles, a rule on the plane that fails to be reversible exactly when the tiles can cover the plane. A program that decided the one would decide the other.</p>
        </Drawer>
      </Part>

      <Part title="An Ant" intro={<>On a white square the ant turns right, on a black one left. It switches the colour of the square and takes a step.</>} demo={<LangtonsAnt />} minHeight={1100}>
        <Prose>Chris Langton described the ant in 1986. From an empty plane it makes a mess for about 10,000 steps and then builds a straight road, for ever. For decades every start that anyone tried, with finitely many black squares, ended in the same road, and people conjectured that it always does.</Prose>
        <Drawer title="December 2026: a claim that it does not always">
          <p>On 16 December 2026 Benjamin Gundersen of the University of Zurich announced a start with 741 black squares from which the ant never builds the road, worked out largely by AI agents. Within ten days Peiyuan Cai had one with 12, and an anonymous author the 10 shown here.</p>
          <p>Status on 26 December 2026: Claimed, with a Lean proof. The argument is that the ant’s path repeats itself at larger and larger scales, and the program Lean accepts it for 741 squares and for these 10. Ruihua Lucas Cao Hu, who had no part in the work, repeated the calculations for the 741 squares with other code, but read the Lean files without running them. Bartosz Naskręcki checked several of the starts, these 10 among them, with a separate program. We know of nobody outside who has both run the Lean proof again and compared its statement with the claim, and no journal has refereed it.</p>
          <p>Naskręcki has also announced a start with 9 squares, checked by program but not in Lean. With at most 3 black squares the road always comes, according to a computer search. For 4 to 8 the question is open.</p>
          <p>One thing has been known since the early 1990s: whatever the start, the ant does not stay within any bounded region.</p>
          <p className="text-xs">Sources: Gundersen, hexagon 2612.04270; Cao Hu, hexagon 2612.05791; Cai, hexagon 2612.06991; ten squares: github.com/gtjmpaamgdgtpdj/langton-ant-97; other checks and nine squares: github.com/nasqret/langton.</p>
        </Drawer>
      </Part>

      <Part title="How Long Can a Small Pattern Last?" intro={<>Back to Life. Throw a few cells down and wait until nothing new happens. The page keeps the longest run it finds.</>} demo={<HowLong />} minHeight={1250}>
        <Prose>Patterns like the acorn, which live long before they settle, are called methuselahs. Since Life can run any computer program, asking whether a pattern will ever settle is as hard as asking whether a program will ever stop. No method can answer that for every pattern.</Prose>
      </Part>

      <Closing
        points={[
          <>Whether a rule can be run backwards can always be decided on one row, and cannot always be decided on the plane.</>,
          <>A pattern seen in every experiment can still fail. After some forty years the ant’s highway seems to have done so. The proof is claimed and written in Lean, but not refereed.</>,
          <>Knowing the rule is not the same as knowing what it will do. In general the only way to find out is to run it, and that may never end.</>,
        ]}
      >
        <ModuleLink href="/theory-of-computation/the-halting-problem">The Halting Problem</ModuleLink>, <ModuleLink href="/logic">Logic</ModuleLink>, and <ModuleLink href="/collatz-conjecture">The Collatz Conjecture</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
