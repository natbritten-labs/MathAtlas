import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CollisionMap } from '@/components/CellularAutomata/Guns/CollisionMap';
import { GrowthRace } from '@/components/CellularAutomata/Guns/GrowthRace';
import { MirrorLoops } from '@/components/CellularAutomata/Guns/MirrorLoops';

export const metadata: Metadata = {
  title: 'Glider Guns, Collisions and Reflectors in Life | Cellular Automata | MathAtlas',
  description: 'Crash two gliders in every possible way, send gliders round a loop of mirrors with any period you like, and compare patterns that grow for ever.',
};

export default function GunsPage() {
  return (
    <CellularAutomataPageLayout slug="guns-and-glider-traffic">
      <Opening title="Guns and Glider Traffic">
        A glider is five cells that travel for ever. It can be aimed, bounced, crashed into another and eaten. That makes it the natural messenger of Life, and most large constructions are built from streams of them.
      </Opening>

      <Part title="Every Way to Crash Two Gliders" intro={<>Shift one glider by a lane, or delay it by a generation, and the crash ends differently. Here is the whole map of it.</>} demo={<CollisionMap />} minHeight={1050}>
        <Prose>Gliders are also a building material. In 2022 enthusiasts described a way to build anything that gliders can build at all by firing just 15 of them from far enough apart. The distances between them carry the plan, and they can be astronomically large.</Prose>
      </Part>

      <Part title="Mirrors, and Any Period You Like" intro={<>Four mirrors make a race track. Ask for a period, and the page works out how large the track must be and how many gliders to put on it.</>} demo={<MirrorLoops />} minHeight={1000}>
        <Fact kind="Theorem" name="Every period from 43 up">
          The Snark reflects a glider and is ready for the next one 43 generations later. If n gliders share a track that takes n × p generations to go round, with p ≥ 43, the picture repeats every p generations.
        </Fact>
      </Part>

      <Part title="Growing for Ever" intro={<>Four small patterns race to a million generations. One of them stops, two keep a steady pace, and one gathers speed.</>} demo={<GrowthRace />} minHeight={1050}>
        <Drawer title="The fifty-dollar question">
          <p>When Martin Gardner introduced Life in 1970, he passed on Conway’s challenge: can a finite pattern grow for ever? Conway offered 50 dollars for an answer by the end of the year. Bill Gosper’s group at MIT found the glider gun that November.</p>
          <p>Much smaller patterns do it too. Paul Callahan found one with ten cells in 1997, and he and Nick Gotts showed in the same year that nine are never enough.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>What two gliders leave behind depends on their lanes and their timing, and sometimes it is nothing at all.</>,
          <>A reflector and a big enough loop give an oscillator of any period from 43 up.</>,
          <>A finite pattern can grow without limit, but never faster than the square of the time.</>,
        ]}
      >
        <ModuleLink href="/cellular-automata/building-a-computer">Building a Computer</ModuleLink> and <ModuleLink href="/cellular-automata/how-to-run-forever">How to Run Forever</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
