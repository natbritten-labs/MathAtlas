import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { DrawTrafficDemo } from '@/components/PartialDifferentialEquations/Traffic/DrawTrafficDemo';
import { RedLightDemo } from '@/components/PartialDifferentialEquations/Traffic/RedLightDemo';
import { WhichIsRealDemo } from '@/components/PartialDifferentialEquations/Traffic/WhichIsRealDemo';

export const metadata: Metadata = {
  title: 'Traffic Jams and Shocks | Partial Differential Equations | MathAtlas',
  description: 'Draw a road full of cars and see a jam form out of nothing, stop it at a red light, and rule out solutions no driver would follow.',
};

export default function TrafficAndShocksPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="traffic-and-shocks">
      <Opening title="Traffic Jams and Shocks">
        You drive along a busy motorway, brake to a halt, creep for ten minutes, and then the road is clear. No accident, no roadworks. Where did the jam come from, and where has it gone?
      </Opening>

      <Part title="Draw a Road Full of Cars" intro="Draw how dense the traffic is round a ring road. Watch the signals cross, and an edge appear." demo={<DrawTrafficDemo />} minHeight={1350}>
        <Prose>
          Let ρ be the density of cars, from 0 on an empty road to 1 bumper to bumper. Suppose that drivers slow down as it fills up, with speed 1 − ρ. Then ρ(1 − ρ) cars pass each second. Cars are neither made nor lost, so the density at a place changes only by what flows in and out. Michael Lighthill and Gerald Whitham wrote this down in 1955, and Paul Richards, on his own, in 1956.
        </Prose>
        <Formula>ρ<sub>t</sub> + (ρ(1 − ρ))<sub>x</sub> = 0</Formula>
        <Prose>
          By the chain rule, this says that each density travels at the speed 1 − 2ρ. That is not the speed of the cars. In thick traffic it is negative: the news of a jam runs backwards through the cars while every car drives forwards.
        </Prose>
        <Fact kind="Fact" name="When the first edge forms">
          Let the density at the start have a continuous derivative on the ring, and let m be the steepest rise, the largest value of ρ<sub>x</sub>. If m &gt; 0, the smooth solution lasts exactly until time 1/(2m), when signals first cross. If ρ<sub>x</sub> is never positive, the density is constant and nothing happens.
        </Fact>
        <Prose>
          In this model a jam grows only out of traffic that was already denser somewhere. Real roads do worse. In 2008 a team in Japan let 22 cars drive round a ring of 230 metres, asking the drivers to keep an even speed. After a while a jam appeared by itself and ran backwards round the ring. To get that out of equations, drivers must react with a delay.
        </Prose>
      </Part>

      <Part title="Red and Green" intro="Hold the light on red, then let go. How long until the last car in the queue can move? Then find a timing that keeps up." demo={<RedLightDemo />} minHeight={1200}>
        <Prose>
          An edge between densities a in front and b behind moves at a speed that keeps the count of cars right: the difference of the flows divided by the difference of the densities. This is the condition of Rankine and Hugoniot, first found for shock waves in gas.
        </Prose>
        <Formula>s = (ρ<sub>a</sub>(1 − ρ<sub>a</sub>) − ρ<sub>b</sub>(1 − ρ<sub>b</sub>)) / (ρ<sub>a</sub> − ρ<sub>b</sub>) = 1 − ρ<sub>a</sub> − ρ<sub>b</sub></Formula>
        <Prose>
          The flow is largest at half density and half speed. That is the most a road can carry, and a light passes at most this flow for the share of time that it is green. If more cars arrive, the queue grows from round to round, whatever the length of a round.
        </Prose>
      </Part>

      <Part title="Which Answer Is Real?" intro="The light turns green, and the first answer lets nobody move. Cut its edge into more and more steps, and compare." demo={<WhichIsRealDemo />} minHeight={1100}>
        <Prose>
          Once a density jumps, it has no derivative, and the equation cannot be read literally. So one asks for less: for every stretch of road and every span of time, the books must balance. Such a <strong>weak solution</strong> may have edges. But now there are too many solutions, and most are nonsense.
        </Prose>
        <Fact kind="Theorem" name="One answer survives">
          Let the density at the start lie between 0 and 1, on a line or a ring; it need not be continuous. Among all weak solutions of ρ<sub>t</sub> + (ρ(1 − ρ))<sub>x</sub> = 0 with this start, exactly one passes the entropy test: the total of ρ<sup>2</sup> may change only by what flows past, or fall, in every stretch. Its edges always rise in the direction of driving.
        </Fact>
        <Prose>
          Olga Oleinik proved such theorems in 1957 and Stanislav Kruzhkov, for many variables, in 1970. There is a simple reason behind the test. Give the drivers a little foresight, which adds a small term ερ<sub>xx</sub>. Then every solution is smooth. As ε shrinks to 0, these solutions tend to the one that passes the test.
        </Prose>
      </Part>

      <Closing points={[
        'What is conserved can only change at a place by flowing in or out.',
        'Where signals run into each other an edge forms, at a speed fixed by the bookkeeping.',
        'Bookkeeping alone allows too many answers. The entropy test leaves one.',
      ]}>
        <Link href="/partial-differential-equations/waves-on-a-string" className={LINK}>Waves on a String</Link> for signals that never collide, <ModuleLink href="/cellular-automata/traffic-and-crowds">Traffic and Crowds</ModuleLink> for cars one by one, <ModuleLink href="/navier-stokes/burgers-and-blow-up">Burgers and Blow-Up</ModuleLink> for the same steepening in a fluid, and <ModuleLink href="/navier-stokes/weak-solutions">Weak Solutions</ModuleLink> for the idea at the edge of what is known.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
