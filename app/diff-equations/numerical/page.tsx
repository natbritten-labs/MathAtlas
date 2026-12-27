import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { MethodComparisonDemo } from '@/components/DiffEquations/Solvers/MethodComparisonDemo';
import { OrbitYearsDemo } from '@/components/DiffEquations/Solvers/OrbitYearsDemo';
import { StiffnessDemo } from '@/components/DiffEquations/Solvers/StiffnessDemo';

export const metadata: Metadata = {
  title: 'Numerical Methods | Differential Equations | MathAtlas',
  description: 'Race Euler, midpoint, Runge–Kutta and an adaptive solver at equal cost, keep a planet in orbit for four hundred years, and see why a dull equation can force tiny steps.',
};

export default function NumericalPage() {
  return (
    <DiffEquationsPageLayout slug="numerical">
      <Opening title="Numerical Methods">
        Most differential equations have no formula for an answer. A computer walks along instead, one short step after another, and asks the law for directions. Which way of walking gets you closest for the same effort?
      </Opening>

      <Part title="Race the Solvers" intro="Each solver may ask the law the same number of times. Choose a problem, change the budget and see who wins." demo={<MethodComparisonDemo />} minHeight={1100}>
        <Prose>
          Leonhard Euler’s rule of 1768 looks at the direction where you stand and walks that way. Carl Runge and Wilhelm Kutta, around 1900, had the idea to take a few test steps first and mix the directions found. Four questions per step instead of one, but a far smaller error.
        </Prose>
        <Formula>Euler: &nbsp; y<sub>n+1</sub> = y<sub>n</sub> + h f(t<sub>n</sub>, y<sub>n</sub>)</Formula>
        <Fact name="Order of a method">
          Let f have continuous derivatives of every order, and let the solution exist on the whole interval [0, T]. Then the error at time T is at most a constant times h for Euler’s method, h² for the midpoint method and h<sup>4</sup> for the classical Runge–Kutta method, for all small enough steps h. The constant depends on f and T, and it can be huge.
        </Fact>
        <Prose>
          A solver can also judge itself. The pair of John Dormand and Peter Prince (1980) computes two answers of different order from the same questions. Their difference tells how long the next step may be. Most scientific software has such a pair as its first choice.
        </Prose>
      </Part>

      <Part title="A Planet for Four Hundred Years" intro="Each solver asks for the Sun’s pull equally often. Watch who loses the planet." demo={<OrbitYearsDemo />} minHeight={1250}>
        <Prose>
          A small error at each step is harmless for a week and ruinous for a thousand years, if it always points the same way. Euler’s planet gains energy and spirals out. Runge–Kutta 4 is far better but loses a little on every round. Leapfrog, a simpler rule, has an error that swings back and forth.
        </Prose>
        <Formula>Leapfrog: &nbsp; v ← v + (h/2) a(x), &nbsp; x ← x + h v, &nbsp; v ← v + (h/2) a(x)</Formula>
        <Fact name="Why leapfrog lasts">
          For a law x″ = −∇V(x), one leapfrog step preserves area in phase space (more exactly, it is a symplectic map) and can be run backwards. For small steps, and as long as the motion stays in a bounded region where V is analytic, its energy error stays of size h² over times that grow exponentially with 1/h.
        </Fact>
        <Prose>
          Astronomers use relatives of this rule to follow the planets for billions of years. For the areas themselves, see <ModuleLink href="/classical-mechanics/phase-space">Phase Space</ModuleLink>.
        </Prose>
      </Part>

      <Part title="Stiff Equations" intro="The true solution is a gentle wave. Take fewer steps and see what a simple solver makes of it." demo={<StiffnessDemo />} minHeight={1150}>
        <Prose>
          Some systems have a fast part that dies at once and a slow part that you care about. The fast part is gone, but it still sets the speed limit: Euler’s step must stay below 2/k, or errors grow. A solver that looks at the end of the step instead of its beginning has no such limit. It pays by solving an equation at each step.
        </Prose>
        <Formula>backward Euler: &nbsp; y<sub>n+1</sub> = y<sub>n</sub> + h f(t<sub>n+1</sub>, y<sub>n+1</sub>)</Formula>
        <Fact name="Safe regions">
          On y′ = λy, one step of any Runge–Kutta method multiplies y by a fixed number R(hλ). For Euler R(z) = 1 + z, for backward Euler R(z) = 1/(1 − z), and for the trapezoid rule R(z) = (1 + z/2)/(1 − z/2). The last two have |R(z)| ≤ 1 for all z with real part ≤ 0. No explicit Runge–Kutta method does, because there R is a polynomial.
        </Fact>
        <Drawer title="Germund Dahlquist’s barrier">
          <p>One might hope for a method that is both very exact and safe for every step. For the family called linear multistep methods, which reuse earlier values, Dahlquist proved in 1963 that a method safe on the whole half plane has order at most two. The trapezoid rule has the smallest error constant among them. Implicit Runge–Kutta methods can get round this barrier, at the price of larger equations in each step.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'A method of order p cuts its error by about 2 to the power p when the step is halved, if the law is smooth.',
        'Over long times it matters more in which direction the errors go than how large each is.',
        'Stiff problems force explicit solvers into tiny steps. Implicit ones pay more per step and need far fewer.',
      ]}>
        <Link href="/diff-equations/applications" className={LINK}>Epidemics, Slingshots and Pursuit</Link> for solvers at work, <ModuleLink href="/partial-differential-equations">Partial Differential Equations</ModuleLink> for heat and waves on a grid, where stiffness is the rule, and <ModuleLink href="/chaos">Chaos</ModuleLink> for laws that make every small error grow.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
