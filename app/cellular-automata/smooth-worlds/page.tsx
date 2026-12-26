import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CreatureSearch } from '@/components/CellularAutomata/Smooth/CreatureSearch';
import { SmoothLab } from '@/components/CellularAutomata/Smooth/SmoothLab';
import { WhereTheyLive } from '@/components/CellularAutomata/Smooth/WhereTheyLive';

export const metadata: Metadata = {
  title: 'Smooth Worlds: Lenia and Its Creatures | Cellular Automata | MathAtlas',
  description: 'Paint in a smooth version of a cellular automaton, search random blobs for something that swims, and map the rules that let it live.',
};

export default function SmoothPage() {
  return (
    <CellularAutomataPageLayout slug="smooth-worlds">
      <Opening title="Smooth Worlds">
        In Life a cell is on or off, sees eight neighbours and waits for the clock. Suppose it could be half on, saw a wide ring of cells, and changed a little at a time. The squares disappear, and what is left looks like something under a microscope.
      </Opening>

      <Part title="A World Without Squares" intro={<>Small shapes glide about. Draw with your finger, add more of them, or change the rule while it runs.</>} demo={<SmoothLab />} minHeight={1600}>
        <Fact kind="Rule" name="One step">
          new value = old value + d<em>t</em> × growth(crowding), kept between 0 and 1
        </Fact>
        <Prose>The shapes are not alive, and the model does not claim to describe any animal. It shows that something can hold together, move and recover from a push when its parts follow one simple local rule.</Prose>
        <Drawer title="From Life to Lenia">
          <p>Life fits the same scheme. Count the neighbours, then let the cell grow, stay or fade depending on that count. Several people have made the parts smoother one by one; Stephan Rafler’s SmoothLife of 2011 is one example.</p>
          <p>Bert Chan’s Lenia (2019) makes everything smooth: the states, the space and the time. Chan and others have since catalogued hundreds of forms that hold together. Many have symmetries, and some spin.</p>
        </Drawer>
      </Part>

      <Part title="Looking for a Swimmer" intro={<>Nobody drew the creature above. Throw random smears into the world and wait until one of them pulls itself together.</>} demo={<CreatureSearch />} minHeight={1250}>
        <Prose>Can such creatures compute, as gliders in Life can? In a 2026 preprint two colliding swimmers act as a gate that lets a signal through or blocks it. How to connect many such gates was still open there (arXiv 2609.01348).</Prose>
      </Part>

      <Part title="Where They Can Live" intro={<>Each square of the map is a rule. The swimmer is put into it, and we see whether it survives.</>} demo={<WhereTheyLive />} minHeight={1150}>
        <Prose>The band is thin, and its neighbours are plain: nothing on one side and wild growth on the other. It is tempting to call this an edge of chaos where life must arise. The map shows only where this one shape survives.</Prose>
      </Part>

      <Closing
        points={[
          <>Life’s recipe, count your neighbours and then grow or fade, still works when everything about it is smooth.</>,
          <>Among random starts, a few turn into the same swimming shape.</>,
          <>It can live only under a narrow range of rules.</>,
        ]}
      >
        <ModuleLink href="/cellular-automata/order-chaos-and-the-edge">Order, Chaos and the Edge</ModuleLink>, <ModuleLink href="/fourier">Fourier Analysis</ModuleLink>, and <ModuleLink href="/cellular-automata/growing-a-shape">Growing a Shape</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
