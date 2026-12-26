import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { CookEggDemo } from '@/components/PartialDifferentialEquations/Heat/CookEggDemo';
import { PaintHeatDemo } from '@/components/PartialDifferentialEquations/Heat/PaintHeatDemo';
import { UnblurDemo } from '@/components/PartialDifferentialEquations/Heat/UnblurDemo';

export const metadata: Metadata = {
  title: 'Heat | Partial Differential Equations | MathAtlas',
  description: 'Paint heat, ice, walls and copper on a plate, try to un-blur a message, and cook an egg so that yolk and white come out right together.',
};

export default function HeatPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="heat">
      <Opening title="Heat">
        Hold a spoon in hot tea and its handle grows warm. What decides how fast, and where the warmth will be in a minute? One rule does it for spoons, houses, eggs and planets: warmth flows from hot to cold, faster where the difference is steeper.
      </Opening>

      <Part title="Paint the Heat" intro="Paint something hot and watch it run. Then build walls, put a copper rod through one, and switch time backwards." demo={<PaintHeatDemo />} minHeight={1150}>
        <Prose>
          Joseph Fourier published this law in 1822. Heat flows down the slope of the temperature, k times as fast as the slope is steep. If more flows into a spot than out of it, the spot warms up. Together, that gives the heat equation, in which the material may differ from place to place.
        </Prose>
        <Formula>u<sub>t</sub> = ∇·(k ∇u), &nbsp; and where k is the same everywhere, u<sub>t</sub> = k (u<sub>xx</sub> + u<sub>yy</sub>)</Formula>
        <Prose>
          Where a difference is twice as wide, it takes four times as long to even out. This is why a thin slice cools in a minute and a roast stays hot for an hour. Kelvin used it in the 1860s to estimate the age of the Earth from how warm it still is. His answer, 20 to 400 million years at first and nearer 20 later, was far too small, above all because he did not know that hot rock creeps upwards from below. The heat of radioactivity, unknown to him as well, adds to the difference.
        </Prose>
      </Part>

      <Part title="Can You Un-blur a Message?" intro="Write something, let it melt, and try to bring it back. How many decimals does your handwriting need?" demo={<UnblurDemo />} minHeight={1000}>
        <Prose>
          Blurring a photograph is running the heat equation for a moment. Sharpening it means running the equation backwards, and there the trouble starts. Fine ripples die so quickly that they soon hide behind the last decimal. On the way back they must be enlarged by the same huge factor, and every error of measurement is enlarged with them.
        </Prose>
        <Fact kind="Fact" name="Running heat backwards is ill-posed">
          On a strip of length 1 whose ends are joined, run the heat equation u<sub>t</sub> = u<sub>xx</sub> back from time t to the start. For every tolerance ε, however small, there are two functions that differ by less than ε at time t and by more than 1/ε at the start.
        </Fact>
        <Prose>
          Jacques Hadamard called a problem well-posed if it has a solution, only one, and one that changes little when the data change little. Backward heat fails the last test. That does not make it useless. Doctors and astronomers sharpen images all the time, but they must add knowledge from elsewhere, such as “ripples finer than this are noise”. The slider for the finest ripple does just that.
        </Prose>
        <Drawer title="The two functions">
          <p>Take any solution, and add to its start a ripple with k waves along the strip and height 2/ε. The two starts then differ by more than 1/ε. By time t the ripple has shrunk to (2/ε)·e<sup>−4π²k²t</sup>. With k large enough this is smaller than ε, or than anything else you name.</p>
        </Drawer>
      </Part>

      <Part title="Cook an Egg" intro="Draw the temperature of the water. Can you make the white hotter than the yolk by ten degrees, but not by forty?" demo={<CookEggDemo />} minHeight={1250}>
        <Prose>
          The proteins of the white set in stages between about 60 and 80 °C, while the yolk begins to thicken at about 65. In boiling water the white is soon too firm, and in a bath at 65 °C it stays runny. In 2025 a team in Italy published a way out that they had found with the heat equation. They moved the egg between boiling water and water at 30 °C, every two minutes, for 32 minutes.
        </Prose>
        <Prose>
          It works because quick changes do not reach far. A wave of heat that repeats every four minutes shrinks to about a seventh on its way through the white. So the white near the shell swings between hot and lukewarm, and the yolk settles near the average. The ground does the same with the seasons: a few metres down, it is always as cool as the average of the year.
        </Prose>
      </Part>

      <Closing points={[
        'Heat flows down the slope of the temperature, and so every point drifts towards the average of its neighbours.',
        'Twice the size takes four times the time.',
        'Forwards the equation forgets details. Backwards it would have to invent them.',
      ]}>
        <Link href="/partial-differential-equations/the-smoothing-machine" className={LINK}>The Smoothing Machine</Link> for why sharp edges vanish at once, <ModuleLink href="/thermodynamics/random-motion">Random Motion</ModuleLink> for the molecules behind it, <ModuleLink href="/geometric-flows/heat-equation">the heat equation</ModuleLink> in Geometric Flows for shapes that smooth themselves, and <ModuleLink href="/finance/pricing-options">Pricing Options</ModuleLink> for heat in the stock market.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
