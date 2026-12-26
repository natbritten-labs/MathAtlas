import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { BallGate } from '@/components/CellularAutomata/Backwards/BallGate';
import { CallItBack } from '@/components/CellularAutomata/Backwards/CallItBack';
import { FindThePast } from '@/components/CellularAutomata/Backwards/FindThePast';

export const metadata: Metadata = {
  title: 'Backwards in Time: Reversible Rules and Gardens of Eden | Cellular Automata | MathAtlas',
  description: 'Call a scattered gas back to its first shape, compute with colliding balls, and search for the past of a pattern in Life.',
};

export default function BackwardsPage() {
  return (
    <CellularAutomataPageLayout slug="backwards-in-time">
      <Opening title="Backwards in Time">
        Break a glass and it will not mend itself. Yet the laws that govern its atoms work equally well in both directions, as far as everyday matter goes. Grids of cells let us try this out exactly, with nothing rounded.
      </Opening>

      <Part title="Call It Back" intro={<>A ring of particles dissolves into disorder. Then turn time round.</>} demo={<CallItBack />} minHeight={1050}>
        <Prose>The disorder was only apparent. Every detail of the ring was still there, spread over all the particles. That is also why the trick fails in practice: change one particle, and the way back leads somewhere else.</Prose>
        <Drawer title="How to make a rule that can be undone">
          <p>In Life, many different boards lead to the same next board, so nobody can say where it came from. Norman Margolus found a simple way round this. Cut the grid into blocks of 2 × 2 cells. A block has 16 possible states. Let the rule exchange them so that no two states turn into the same one.</p>
          <p>Then every step can be undone, block by block. The cuts are shifted between steps, since otherwise nothing could ever leave its block.</p>
        </Drawer>
      </Part>

      <Part title="Computing with Billiard Balls" intro={<>Two balls may come in, at A and at B. Where they leave tells you what went in.</>} demo={<BallGate />} minHeight={1000}>
        <Prose>Edward Fredkin and Tommaso Toffoli proposed computing with balls that bounce, and Margolus put the idea on a grid. With mirrors to steer the balls, such gates can compute anything a computer can. An ordinary AND gate forgets its inputs. This one does not.</Prose>
        <Drawer title="Why anyone would want this">
          <p>In 1961 Rolf Landauer argued that forgetting has a price: erasing one bit must give off a certain small amount of heat, about 3 × 10<sup>−21</sup> joules at room temperature. A computer that never forgets has no such lower limit. Today’s chips use far more than that for each operation, so the limit is not what holds them back yet. Quantum computers have to work reversibly between measurements.</p>
        </Drawer>
      </Part>

      <Part title="The Garden of Eden" intro={<>Does this pattern in Life have a past? The page searches for one. Tap the cells to change the question.</>} demo={<FindThePast />} minHeight={950}>
        <Fact kind="Theorem" name="Moore 1962, Myhill 1963">
          Some pattern has no past exactly when two different patterns, alike outside a finite region, have the same future.
        </Fact>
        <Prose>In Life the second is easy: a lone cell dies, and so an empty board has at least two pasts. It follows that some pattern has none. John Tukey called such patterns Gardens of Eden. The theorem does not say how to find one, and the first in Life was found by Roger Banks and colleagues in 1971. It needed a box of 9 × 33.</Prose>
        <Drawer title="Why there must be one">
          <p>Suppose two different patterns in a block of <em>n</em> × <em>n</em> cells can be exchanged without changing anything later. Take a huge square made of such blocks. We never need the second pattern, since the first does the same job. So each block has at most 2<sup><em>n</em> × <em>n</em></sup> − 1 states that matter.</p>
          <p>The next generation inside the huge square, leaving out a thin border, still has 2 choices for each cell. The border grows only as fast as the edge, while the loss grows as fast as the area. For a large enough square there are more possible futures than pasts that matter, and some future is left without a past.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A rule that never sends two states to the same state can be run backwards exactly, and one that does forgets something.</>,
          <>Computing does not need forgetting. Balls that bounce can do it.</>,
          <>Life forgets, and for that very reason there are patterns that cannot arise in it.</>,
        ]}
      >
        <ModuleLink href="/thermodynamics/the-arrow-of-time">The Arrow of Time</ModuleLink>, <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink>, and <ModuleLink href="/cellular-automata/what-we-can-never-know">What We Can Never Know</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
