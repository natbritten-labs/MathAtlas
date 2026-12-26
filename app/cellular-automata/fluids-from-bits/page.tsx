import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { HowSticky } from '@/components/CellularAutomata/Fluid/HowSticky';
import { SquaresOrHexagons } from '@/components/CellularAutomata/Fluid/SquaresOrHexagons';
import { WindTunnel } from '@/components/CellularAutomata/Fluid/WindTunnel';

export const metadata: Metadata = {
  title: 'Fluids from Bits: Lattice Gases and Vortices | Cellular Automata | MathAtlas',
  description: 'Watch vortices form in a wind tunnel made of ones and zeros, measure its viscosity, and see why a square grid of four directions fails.',
};

export default function FluidsPage() {
  return (
    <CellularAutomataPageLayout slug="fluids-from-bits">
      <Opening title="Fluids from Bits">
        Water does not know that it is water. Its molecules fly, collide and fly on, and from far away we see waves and whirls. If that is all it takes, perhaps far simpler particles will do: ones and zeros that hop from cell to cell and bounce.
      </Opening>

      <Part title="A Wind Tunnel" intro={<>Wind blows against a disc, and whirls stream away behind it. Change the wind, or draw an obstacle of your own.</>} demo={<WindTunnel />} minHeight={1000}>
        <Prose>Whirls that leave an obstacle alternately on one side and on the other are called a Kármán vortex street, after Theodore von Kármán. You can see them behind bridge piers and, in satellite pictures, in the clouds behind islands.</Prose>
        <Drawer title="The rule for one cell">
          <p>Every cell has room for at most seven particles: one for each of the six directions on a grid of triangles, and one at rest. All particles first hop one cell in their direction.</p>
          <p>Then each cell looks at who has arrived and may exchange them for another set with the same number of particles and the same total motion. Two that meet head-on, for instance, leave along another line. At a wall, particles turn back the way they came.</p>
        </Drawer>
      </Part>

      <Part title="How Sticky Is It?" intro={<>Honey flows slowly and water quickly. The difference is called viscosity. Start two streams in opposite directions and measure how fast they slow each other down.</>} demo={<HowSticky />} minHeight={1150}>
        <Fact kind="Formula" name="Reynolds number">
          Re = speed × size ÷ viscosity
        </Fact>
        <Prose>This one number largely decides what a flow looks like. Behind a round post the wake is steady when it is small, and begins to shed whirls somewhat below 50. A bit fluid is rather sticky, so it needs large obstacles to get there.</Prose>
      </Part>

      <Part title="Why Squares Are Not Enough" intro={<>The first model of this kind, from 1973, used a square grid with four directions. Compare the two.</>} demo={<SquaresOrHexagons />} minHeight={1000}>
        <Prose>That first model is named HPP after Jean Hardy, Yves Pomeau and Olivier de Pazzis. In 1986 Uriel Frisch, Brosl Hasslacher and Yves Pomeau showed that six directions are enough for the averages to behave as a real fluid does in the plane, as long as the wind is slow compared with the particles.</Prose>
        <Drawer title="Where this went">
          <p>Counting bits is exact, but the averages are noisy, and one has to add up many cells to see a smooth flow. The lattice Boltzmann method therefore replaces each bit by the chance that it is one. It grew out of these models around 1990 and is used in engineering today.</p>
          <p>Bit fluids also have a flaw that remains visible at high speed: the flow depends slightly on how fast it moves through the grid, which no real fluid cares about.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Particles that only hop and collide give whirls, wakes and friction, though none of these is in the rule.</>,
          <>The friction can be measured, and it falls when the gas is fuller, up to a point.</>,
          <>Four directions keep too much: each row holds on to its own motion for ever. Six directions mend that.</>,
        ]}
      >
        <ModuleLink href="/fluids">Fluids</ModuleLink>, <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink>, and <ModuleLink href="/cellular-automata/backwards-in-time">Backwards in Time</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
