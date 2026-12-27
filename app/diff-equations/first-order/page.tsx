import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { ContourStreamDemo } from '@/components/DiffEquations/First/ContourStreamDemo';
import { MedicineDemo } from '@/components/DiffEquations/First/MedicineDemo';
import { SeparableEquationDemo } from '@/components/DiffEquations/First/SeparableEquationDemo';

export const metadata: Metadata = {
  title: 'First-Order Equations | Differential Equations | MathAtlas',
  description: 'Solve an equation by balancing two areas, see why coffee and alcohol leave the body along different curves, and read a landscape as a differential equation.',
};

export default function FirstOrderPage() {
  return (
    <DiffEquationsPageLayout slug="first-order">
      <Opening title="First-Order Equations">
        How much of this morning’s coffee is still in you at bedtime? One unknown and its first rate of change are enough to answer that. For a few kinds of such equations there is a trick that gives the whole solution, and each trick is a picture.
      </Opening>

      <Part title="Balance Two Areas" intro="Slide x. The amber area grows, and y must move until the cyan area has kept up." demo={<SeparableEquationDemo />} minHeight={1350}>
        <Prose>
          If the rate of change is a function of x divided by a function of y, the two can be sorted: everything with y to one side, everything with x to the other. What remains is a balance. The area swept under g on the way from the starting value to y always equals the area under f from 0 to x.
        </Prose>
        <Formula>g(y) y′ = f(x) &nbsp; ⟹ &nbsp; ∫<sub>y<sub>0</sub></sub><sup>y</sup> g(u) du = ∫<sub>0</sub><sup>x</sup> f(s) ds</Formula>
        <Fact name="Separation of variables">
          Let f and g be continuous near 0 and near y<sub>0</sub>, with g(y<sub>0</sub>) ≠ 0. Then g(y) y′ = f(x) with y(0) = y<sub>0</sub> has exactly one solution near x = 0, and it is given by the balance of areas. The solution can end where g reaches 0.
        </Fact>
        <Drawer title="Why “moving dx to the other side” works">
          <p>Many books write g(y) dy = f(x) dx, as if dy/dx were a fraction. The honest version is the chain rule. If G has derivative g, then the derivative of G(y(x)) is g(y(x)) y′(x), and by the equation this is f(x). So G(y(x)) and the integral of f have the same derivative and differ by a constant.</p>
        </Drawer>
      </Part>

      <Part title="Coffee, Alcohol and a Pill Every Eight Hours" intro="Tap the chart to drink one more. Then switch to alcohol and compare the way down." demo={<MedicineDemo />} minHeight={1100}>
        <Prose>
          The body removes most substances in proportion to what is there. A fixed share goes each hour, so the amount halves again and again after equal times. Alcohol is different. Already a drink or so keeps the enzymes fully busy, and a fixed amount goes each hour.
        </Prose>
        <Formula>y′ = −ky &nbsp; ⟹ &nbsp; y = y<sub>0</sub> e<sup>−kt</sup>, half-life (ln 2)/k</Formula>
        <Formula>y′ = −c &nbsp; ⟹ &nbsp; y = y<sub>0</sub> − ct, down to 0</Formula>
        <Fact name="Linear equations of first order">
          Let p and q be continuous on an interval that contains 0. Then y′ + p(t) y = q(t) with y(0) = y<sub>0</sub> has exactly one solution on that whole interval: y(t) = e<sup>−P(t)</sup>(y<sub>0</sub> + ∫<sub>0</sub><sup>t</sup> e<sup>P(s)</sup> q(s) ds), where P(t) = ∫<sub>0</sub><sup>t</sup> p(s) ds.
        </Fact>
        <Prose>
          Read the formula as a story. Every bit q(s) that came in at time s has faded since then, and what is left now is the sum of all the leftovers. A regular dose adds up in the same way, to a level that no longer depends on the first pill. <ModuleLink href="/finance/compound-interest">Compound interest</ModuleLink> is the same equation with the opposite sign.
        </Prose>
      </Part>

      <Part title="Walk Without Climbing" intro="Drag the point. The solution through it is the line of equal height, and water runs straight across." demo={<ContourStreamDemo />} minHeight={1250}>
        <Prose>
          Some equations hide a landscape. Suppose the height of the ground is F(x, y). To walk without going up or down, your steps dx and dy must cancel in their effect on the height. That is a differential equation, and its solutions are the contour lines on the map.
        </Prose>
        <Formula>M dx + N dy = 0 &nbsp; with &nbsp; M = ∂F/∂x, N = ∂F/∂y &nbsp; ⟹ &nbsp; F(x, y) = constant</Formula>
        <Fact name="When is there a landscape?">
          Let M and N have continuous partial derivatives on a rectangle. There is a function F with ∂F/∂x = M and ∂F/∂y = N on it exactly if ∂M/∂y = ∂N/∂x. Then the equation M dx + N dy = 0 is called exact, and F is constant along each solution.
        </Fact>
        <Prose>
          On a region with a hole the test can fail to be enough, because a path round the hole might come back at another height, like a spiral staircase. The paths of water are solutions too, of the equation N dx − M dy = 0. More on slopes and landscapes is in <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink>.
        </Prose>
      </Part>

      <Closing points={[
        'If x and y can be separated, the solution is a balance of two areas.',
        'A fixed share per hour gives a curve with a half-life. A fixed amount per hour gives a straight line.',
        'An exact equation is a landscape, and its solutions are the contour lines.',
      ]}>
        <Link href="/diff-equations/the-law-of-change" className={LINK}>The Law of Change</Link> for equations without any trick, <Link href="/diff-equations/growth-and-limits" className={LINK}>Growth and Its Limits</Link> for rules that depend only on the amount, and <ModuleLink href="/integral-calculus">Integral Calculus</ModuleLink> for the areas.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
