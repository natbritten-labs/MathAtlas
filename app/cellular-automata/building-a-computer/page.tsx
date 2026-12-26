import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GateBench } from '@/components/CellularAutomata/Computer/GateBench';
import { LifeComputer } from '@/components/CellularAutomata/Computer/LifeComputer';
import { WireAGate } from '@/components/CellularAutomata/Computer/WireAGate';

export const metadata: Metadata = {
  title: 'Building a Computer in the Game of Life | Cellular Automata | MathAtlas',
  description: 'Glider streams as signals: watch NOT and AND at work, wire a gate and test its truth table, and zoom into a machine of about 850 cells that computes Rule 110.',
};

export default function BuildingAComputerPage() {
  return (
    <CellularAutomataPageLayout slug="building-a-computer">
      <Opening title="Building a Computer">
        Let a stream of gliders stand for 1, and an empty lane for 0. When two streams cross in the right rhythm, their gliders wipe each other out. That one fact is enough for logic, and logic is enough for a computer. Everything here is plain Life, run by the same rule as a single blinker.
      </Opening>

      <Part title="Logic Out of Collisions" intro={<>Switch the inputs and follow the gliders to the lamps at the bottom.</>} demo={<GateBench />} minHeight={960}>
        <Fact kind="Rule" name="One crossing">
          When streams P and Q cross and their gliders annihilate, lane P carries on as <strong>P and not Q</strong>, and lane Q as <strong>Q and not P</strong>.
        </Fact>
        <Prose>With Q always on, the second output is “not P”. NOT and AND together can express every table of zeros and ones, as <ModuleLink href="/how-computers-work/logic-gates">Logic Gates</ModuleLink> shows for the kind made of transistors.</Prose>
      </Part>

      <Part title="Wire One Yourself" intro={<>Six lanes, nine crossings. Decide what feeds each lane and which lamp to read, and let Life work out the truth table.</>} demo={<WireAGate />} minHeight={1350} />

      <Part title="A Working Machine" intro={<>Now something larger. This pattern has a memory, four readers and a loop, and it computes one row after another.</>} demo={<LifeComputer />} minHeight={1500}>
        <Drawer title="How the machine works">
          <p>Rule 110 needs only this: the new cell is 1 if the middle or the cell to its right is 1, but not if all three cells it looks at are 1.</p>
          <p>The memory is a long stream of gliders from the gun at the top. It is a delay line, like the tubes of mercury in computers of the 1940s: what goes in at one end comes out later at the other. Each cell of the row is a group of four gliders, and a gap in the group stands for 1.</p>
          <p>The readers fire gliders across the stream. A reader’s glider gets through only at a gap, so it carries the value of the cell away. Mirrors bring these gliders back to the stream one row later, where they knock out the right gliders to write the new cell. Changing the distance between mirrors changes the length of the row.</p>
        </Drawer>
        <Drawer title="Does this prove that Life can compute anything?">
          <p>It shows the idea. Rule 110 can carry out any computation, as Matthew Cook proved in a paper published in 2004, but it needs a row without end, prepared in a special way. Our row has at most 32 cells.</p>
          <p>That Life itself is universal was shown long before, in 1982, by Elwyn Berlekamp, John Conway and Richard Guy, with streams of gliders for wires. Others have since built complete Turing machines and even a computer with a display. All such claims are about an unlimited plane. On a finite board every pattern ends up repeating, just as a computer with a fixed amount of memory must.</p>
          <p>There are Life patterns whose large blocks imitate single cells of Life. They are too big for this page, and we did not copy one. Our machine makes the same point on a smaller scale: a Life pattern that runs another cellular automaton.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Streams of gliders can carry bits, and crossings can combine them.</>,
          <>A loop of gliders is a memory. Memory and logic together make a computer.</>,
          <>Life can compute anything a computer can, provided that the plane is unlimited.</>,
        ]}
      >
        <ModuleLink href="/theory-of-computation/tiny-universal-systems">Tiny Universal Systems</ModuleLink>, <ModuleLink href="/how-computers-work/a-working-cpu">A Working CPU</ModuleLink>, and <ModuleLink href="/how-computers-work/memory">Memory</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
