import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { DrawASolutionDemo } from '@/components/DiffEquations/Change/DrawASolutionDemo';
import { SkydiverDemo } from '@/components/DiffEquations/Change/SkydiverDemo';
import { TypeAnyLawDemo } from '@/components/DiffEquations/Change/TypeAnyLawDemo';

export const metadata: Metadata = {
  title: 'The Law of Change | Differential Equations | MathAtlas',
  description: 'Type any differential equation and watch thousands of specks obey it. Pull a parachute, draw a solution by hand, and see how a rule for one moment fixes a whole future.',
};

export default function TheLawOfChangePage() {
  return (
    <DiffEquationsPageLayout slug="the-law-of-change">
      <Opening title="The Law of Change">
        If you know how something changes at this moment, do you know its whole future? Physics, medicine and ecology mostly do not tell us where things will be. They tell us how things change, given how they are. That is a differential equation, and here you can type one.
      </Opening>

      <Part title="Type Any Law" intro="Tap anywhere to start a path. Then change the law and watch every path change with it." demo={<TypeAnyLawDemo />} minHeight={1150}>
        <Prose>
          The formula is a rule for movement. At every place it gives an arrow: in this direction, at this speed. A solution is a path that follows the arrows all the way. The specks show thousands of them at once, and none of them knows more than the arrow under its feet.
        </Prose>
        <Formula>x′ = f(x, y), &nbsp; y′ = g(x, y), &nbsp; with x(0) and y(0) given</Formula>
        <Prose>
          The dash means “rate of change in time”. Isaac Newton thought the idea so valuable that he hid it in a coded message in a letter meant for Leibniz in 1676. In Vladimir Arnold’s free translation it reads: “It is useful to solve differential equations.” This module is about laws with time alone. When a quantity also spreads out in space, as heat and waves do, the laws become <ModuleLink href="/partial-differential-equations">partial differential equations</ModuleLink>.
        </Prose>
        <Fact name="One law, one future">
          Suppose f and g have continuous partial derivatives. Then through every starting point runs exactly one solution, for some stretch of time at least. In particular, two different paths can never cross.
        </Fact>
        <Prose>
          The condition matters, and so do the words “some stretch of time”. <Link href="/diff-equations/when-the-future-forks" className={LINK}>When the Future Forks</Link> shows what happens without them.
        </Prose>
      </Part>

      <Part title="Pull the Parachute" intro="Let the diver fall for a while, then pull. Why does the speed stop growing before you do anything?" demo={<SkydiverDemo />} minHeight={1000}>
        <Prose>
          Gravity adds the same amount of speed every second. Air takes some away, and it takes four times as much at twice the speed. So the law says: the change is large when you are slow, and nothing at all once drag equals weight. The curve bends over by itself.
        </Prose>
        <Formula>v′ = g (1 − v²/V²), &nbsp; v(0) = 0 &nbsp; gives &nbsp; v(t) = V tanh(g t / V)</Formula>
        <Prose>
          The speed V is a point of rest of the law, and it draws every other speed towards it. Opening the canopy does not push the diver to a new speed. It changes V from about 55 to between 5 and 6 metres a second, and the same law does the rest.
        </Prose>
      </Part>

      <Part title="Draw a Solution" intro="Forget formulas. Draw a curve whose slope matches the small strokes everywhere." demo={<DrawASolutionDemo />} minHeight={950}>
        <Prose>
          An ordinary equation asks for a number. This one asks for a curve, and it tests the curve at every point: is your slope here the one the law wants, given your height here? You are doing by hand what every solver does in small steps.
        </Prose>
        <Prose>
          The law y′ = y − t hides a surprise. The straight line y = t + 1 obeys it, and every other solution runs away from that line, upwards or downwards. Miss the line by a hair at the start and the gap grows e-fold every second.
        </Prose>
        <Drawer title="Which laws have formulas for their solutions?">
          <p>Few. Joseph Liouville showed in 1841 that y′ = t² + y² has no solution that can be written with the usual functions and their integrals. Its solutions exist all the same, and can be worked out to as many digits as you like. That is why this module draws solutions and studies their shape, and looks for a formula only where there is one.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'A differential equation says how a thing changes, given how it is.',
        'A solution is a whole curve, and it must obey the law at every point.',
        'For smooth laws, a starting point fixes one future, for some time at least.',
      ]}>
        <Link href="/diff-equations/phase-portraits" className={LINK}>Phase Portraits</Link> for reading such pictures, <Link href="/diff-equations/numerical" className={LINK}>Numerical Methods</Link> for how the paths are worked out, <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink> for fields of arrows, and <ModuleLink href="/chaos">Chaos</ModuleLink> for laws that fix the future and still do not let you foretell it.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
