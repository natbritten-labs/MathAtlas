import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AddPiles } from '@/components/CellularAutomata/Sand/AddPiles';
import { AnyOrder } from '@/components/CellularAutomata/Sand/AnyOrder';
import { AvalancheSizes } from '@/components/CellularAutomata/Sand/AvalancheSizes';
import { PourSand } from '@/components/CellularAutomata/Sand/PourSand';

export const metadata: Metadata = {
  title: 'The Abelian Sandpile: Avalanches and the Identity | Cellular Automata | MathAtlas',
  description: 'Pour sand, topple it in any order you like, add two piles together, and find the patterned pile that changes nothing.',
};

export default function SandpilesPage() {
  return (
    <CellularAutomataPageLayout slug="sandpiles">
      <Opening title="Sandpiles">
        Squares hold grains of sand. A square with four grains topples and gives one to each neighbour. A child could play this game, and it leads to avalanches of every size, to pictures of great regularity, and to a kind of arithmetic with its own zero.
      </Opening>

      <Part title="Pour Some Sand" intro={<>Sand falls in the middle of the table. Speed it up, or tap where you want more.</>} demo={<PourSand />} minHeight={1150} />

      <Part title="In Any Order You Like" intro={<>Topple the squares yourself, in whatever order you please, and compare with somebody else’s.</>} demo={<AnyOrder />} minHeight={720}>
        <Fact kind="Theorem" name="Dhar, 1990">
          The final pile does not depend on the order of the topplings, and neither does the number of times each square topples.
        </Fact>
        <Drawer title="Why the order cannot matter">
          <p>If two squares are both ready, toppling one never takes sand from the other, so the other stays ready. And toppling A then B moves exactly the same grains as B then A.</p>
          <p>Now take two complete ways of toppling the same pile, and look at the first toppling of the first way. That square must also topple at some point in the second way, since it is ready and stays ready until it does. Move that toppling to the front of the second way; nothing changes. Both ways now begin alike, and the argument starts again with the next one.</p>
        </Drawer>
      </Part>

      <Part title="Adding Piles" intro={<>Put one pile on top of another and let the sand settle. There is a pile that plays the part of zero, and it looks like this.</>} demo={<AddPiles />} minHeight={1400}>
        <Prose>Since the order does not matter, neither does the order in which piles are added. Mathematicians call that property abelian, hence the name “abelian sandpile”. For large tables the zero pile shows patches of regular pattern at many sizes. A full explanation of its shape is still missing.</Prose>
        <Drawer title="Piles that come back">
          <p>Keep dropping grains at random. Some piles, such as the empty table, never return. The others turn up again and again, all equally often in the long run. These recurrent piles form a group: any two can be added, there is a zero, and each has a partner that brings the sum back to zero.</p>
          <p>Their number is exactly the number of spanning trees of the grid when all its edge squares are joined to one extra point, the place where the lost sand goes.</p>
        </Drawer>
      </Part>

      <Part title="Avalanches of Every Size" intro={<>Drop a grain, wait until all is quiet, drop the next. How large are the avalanches?</>} demo={<AvalancheSizes />} minHeight={860}>
        <Prose>Per Bak, Chao Tang and Kurt Wiesenfeld introduced the model in 1987 and called what it does self-organised criticality: without anyone tuning it, the pile drives itself to a state where a grain may do nothing or set off a landslide. They hoped that it would explain much in nature, from earthquakes to brains.</Prose>
        <Drawer title="Does real sand do this?">
          <p>Mostly not. Avalanches in real piles of dry sand tend towards a typical size, because a moving grain keeps rolling. In 1996 Vidar Frette and colleagues in Oslo tried it with rice. Piles of long grains, which slide with much friction, had avalanches of all sizes. Piles of rounder grains did not.</p>
          <p>The sandpile is a clean model of one mechanism. A straight line on such a chart for earthquakes or markets is not enough to show that the same mechanism is at work there.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>However you topple, you end with the same pile.</>,
          <>Piles can be added, and one patterned pile acts as zero for all those that keep coming back.</>,
          <>Single grains set off avalanches with no typical size, up to the limit set by the table.</>,
        ]}
      >
        <ModuleLink href="/thermodynamics/critical-points">Critical Points</ModuleLink>, <ModuleLink href="/group-theory">Group Theory</ModuleLink>, and <ModuleLink href="/fractals/measuring-roughness">Measuring Roughness</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
