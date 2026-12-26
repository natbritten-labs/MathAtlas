import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PeriodWall } from '@/components/CellularAutomata/Zoo/PeriodWall';
import { SoupCensus } from '@/components/CellularAutomata/Zoo/SoupCensus';
import { SpaceshipRace } from '@/components/CellularAutomata/Zoo/SpaceshipRace';

export const metadata: Metadata = {
  title: 'The Life Zoo: Oscillators, Spaceships and Debris | Cellular Automata | MathAtlas',
  description: 'Oscillators of every period from 1 to 43 running side by side, a race between ten spaceships of the Game of Life, and a live census of random soups.',
};

export default function LifeZooPage() {
  return (
    <CellularAutomataPageLayout slug="the-life-zoo">
      <Opening title="The Life Zoo">
        People have been collecting patterns in Conway’s Life since 1970. Some stand still, some repeat, some travel. Most were found by patient searching with a computer, and one question from the early years was settled only in 2023: is there an oscillator of every period?
      </Opening>

      <Part title="A Wall of Every Period" intro={<>Forty-three oscillators, one for each period from 1 to 43. A tile lights up in amber whenever its pattern is back where it started.</>} demo={<PeriodWall />} minHeight={1000}>
        <Fact kind="Theorem" name="Life is omniperiodic, 2023">
          For every whole number n ≥ 1 there is a pattern in Conway’s Life that repeats after exactly n generations and no sooner.
        </Fact>
        <Prose>The last two gaps, periods 19 and 41, were closed within a week of each other in July 2023, by Mitchell Riley and Nora Brown. For 43 and above one construction covers everything, and you can run it in <ModuleLink href="/cellular-automata/guns-and-glider-traffic">Guns and Glider Traffic</ModuleLink>.</Prose>
      </Part>

      <Part title="A Race of Spaceships" intro={<>A spaceship is a pattern that comes back to its shape in another place. Ten of them start together here, the fastest in the top lane.</>} demo={<SpaceshipRace />} minHeight={1000}>
        <Drawer title="How fast can anything travel in Life?">
          <p>A change can reach only the neighbouring cells in one generation, so no signal goes faster than one cell per generation. Life players call that speed c, after the speed of light.</p>
          <p>Spaceships are slower still. Conway showed that nothing can cross empty space faster than c/2 along a row or c/4 along a diagonal. The lightweight spaceship and the glider reach those limits exactly.</p>
          <p>The strangest traveller here is Sir Robin, found by Adam Goucher in March 2018 from a partial result by Tomas Rokicki. It moves two cells one way and one cell the other every six generations, like a knight in chess. Nobody had seen a simple ship move in a slanting direction before.</p>
        </Drawer>
      </Part>

      <Part title="What Random Soups Leave Behind" intro={<>Fill a small square at random and let it burn out. Do that a few thousand times, and count what is left.</>} demo={<SoupCensus />} minHeight={1100} />

      <Closing
        points={[
          <>Still lifes, oscillators and spaceships are patterns that come back: in place at once, in place later, or somewhere else.</>,
          <>Every period is possible. The proof was finished in 2023.</>,
          <>Random starts keep leaving the same few small objects behind.</>,
        ]}
      >
        <ModuleLink href="/cellular-automata/the-game-of-life">The Game of Life</ModuleLink> and <ModuleLink href="/fractals/cellular-automata">Cellular Automata</ModuleLink> in the Fractals module.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
