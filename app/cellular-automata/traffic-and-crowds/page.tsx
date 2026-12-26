import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { EmptyTheRoom } from '@/components/CellularAutomata/Traffic/EmptyTheRoom';
import { HowManyCars } from '@/components/CellularAutomata/Traffic/HowManyCars';
import { RingRoad } from '@/components/CellularAutomata/Traffic/RingRoad';

export const metadata: Metadata = {
  title: 'Traffic Jams and Crowds | Cellular Automata | MathAtlas',
  description: 'See jams appear from nowhere on a ring road, find the number of cars that lets the most through, and time how fast a room empties.',
};

export default function TrafficPage() {
  return (
    <CellularAutomataPageLayout slug="traffic-and-crowds">
      <Opening title="Traffic and Crowds">
        You crawl along for ten minutes, the road clears, and there was no accident and no roadworks. Four short rules for drivers are enough to make such jams, and similar rules can move a crowd out of a room.
      </Opening>

      <Part title="A Jam From Nowhere" intro={<>Cars drive round a ring. Tap one to make it brake, or simply let the drivers be a little careless.</>} demo={<RingRoad />} minHeight={1300}>
        <Prose>In 2008 a Japanese group led by Yūki Sugiyama asked 22 drivers to go round a circle 230 metres long at a steady speed. A jam appeared all the same and travelled backwards, against the traffic.</Prose>
      </Part>

      <Part title="How Many Cars Fit?" intro={<>More cars mean more traffic, up to a point. Move your road along the curve.</>} demo={<HowManyCars />} minHeight={900}>
        <Fact kind="Formula" name="Flow">
          cars passing per hour = cars per kilometre × average speed
        </Fact>
        <Drawer title="A rule you may know already">
          <p>Give the cars a top speed of one cell per step and drivers who never dawdle. A car moves if the cell in front is free, and otherwise it waits. Written as zeros and ones, this is rule 184, one of the 256 elementary rules.</p>
          <p>On a ring, rule 184 lets the most cars through when exactly half of the cells are taken.</p>
        </Drawer>
      </Part>

      <Part title="Leaving a Room" intro={<>Everybody heads for the door by the shortest way, and only one person fits on a square.</>} demo={<EmptyTheRoom />} minHeight={1200}>
        <Prose>In this model shoving slows everyone down, because places near the door stay blocked. Real crowds are more complicated, and pressure in them can become dangerous, which squares on a grid do not show.</Prose>
      </Part>

      <Closing
        points={[
          <>Small careless moments, passed from car to car, are enough to start a jam.</>,
          <>A jam travels backwards, because cars leave it at the front and join it at the back.</>,
          <>A road carries the most cars at a middling density. Beyond that, each extra car lowers the total.</>,
        ]}
      >
        <ModuleLink href="/emergent-economies/segregation">Segregation</ModuleLink> and <ModuleLink href="/cellular-automata/one-row-at-a-time">One Row at a Time</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
