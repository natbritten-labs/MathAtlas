import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { MeshEditorDemo } from '@/components/PartialDifferentialEquations/Computer/MeshEditorDemo';
import { TooLargeAStepDemo } from '@/components/PartialDifferentialEquations/Computer/TooLargeAStepDemo';
import { WriteEquationDemo } from '@/components/PartialDifferentialEquations/Computer/WriteEquationDemo';

export const metadata: Metadata = {
  title: 'Teaching a Computer | Partial Differential Equations | MathAtlas',
  description: 'Step too far and watch a solver explode, build a mesh by hand, and type an equation of your own.',
};

export default function TeachingAComputerPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="teaching-a-computer">
      <Opening title="Teaching a Computer">
        A computer knows no slopes and no smooth curves, only finitely many numbers. So we give it numbers on a grid and let it take small steps. Why does this work, and why does it sometimes explode?
      </Opening>

      <Part title="A Step Too Far" intro="Raise the length of a step slowly past the limit. Then choose another method and try again." demo={<TooLargeAStepDemo />} minHeight={1200}>
        <Prose>
          Replace slopes by differences between neighbours, and every equation of this module becomes a recipe: new value = old values nearby, mixed in fixed amounts. For the law u<sub>t</sub> + u<sub>x</sub> = 0 with time step dt and spacing h, the number c = dt/h says how many points the shape should move in one step.
        </Prose>
        <Prose>
          A method that asks only the next point can fetch news from one point away and no further. If the shape moves by more than that, the method cannot know what it needs. Richard Courant, Kurt Friedrichs and Hans Lewy saw this in 1928. They were not thinking of computers, which did not exist yet. They wanted to prove that solutions exist.
        </Prose>
        <Fact kind="Theorem" name="Lax and Richtmyer, 1956">
          Take a linear problem in time that is well-posed, and a linear scheme whose error in a single step, divided by dt, tends to 0 with dt and h. Then the computed solutions tend to the true one for every start exactly if the scheme is stable: over any fixed span of time it enlarges no start by more than a fixed factor, however fine the grid.
        </Fact>
        <Drawer title="Testing one ripple at a time">
          <p>Put in the ripple e<sup>ikx</sup>. A step of the method that looks upstream, u<sub>i</sub> − c(u<sub>i</sub> − u<sub>i−1</sub>), multiplies it by 1 − c + ce<sup>−ikh</sup>. As k varies this number runs round a circle with centre 1 − c and radius c. The circle stays inside the unit circle exactly if 0 ≤ c ≤ 1.</p>
          <p>For heat the factor is 1 − 4r sin<sup>2</sup>(kh/2) with r = dt/h<sup>2</sup>. The worst ripple changes its sign from point to point, and it stays below size 1 if r ≤ ½. Halving h therefore costs four times as many steps. John von Neumann introduced this test.</p>
        </Drawer>
      </Part>

      <Part title="A Mesh of Your Own" intro="Place points where the error glows. Can you beat an even mesh with the same number of points?" demo={<MeshEditorDemo />} minHeight={1150}>
        <Prose>
          Square grids fit square rooms. For a wing or a bone one cuts the region into triangles and lets the solution be flat on each. This is the simplest <strong>finite element method</strong>. Which flat pieces? Those whose energy, half the integral of the squared slope, is smallest.
        </Prose>
        <Fact kind="Theorem" name="The best that the mesh allows">
          Let u solve Laplace’s equation in a polygon with finite energy, and let the triangles match its values on the edge exactly. Among all continuous functions that are flat on each triangle and have these edge values, the one of least energy is also the closest to u, measured by the integral of the squared difference of slopes.
        </Fact>
        <Prose>
          So the computer makes no mistakes of its own here. All error comes from the mesh, and a good mesh has its points where the solution bends. In this room that is the corner that sticks in. (On the edge of the demo, the given curve is replaced by straight pieces between the points, which adds a small error of its own.)
        </Prose>
      </Part>

      <Part title="Write Your Own Equation" intro="Type a right-hand side. Begin with one of the examples, then change a sign or a power." demo={<WriteEquationDemo />} minHeight={1450}>
        <Prose>
          Write ux for the slope, uxx for the bend, and so on up to uxxxx. The page checks your formula, looks at its highest derivative to judge whether short ripples would grow without limit, chooses a safe step, and runs it.
        </Prose>
        <Prose>
          Some things to try. What does u<sub>t</sub> = u<sub>xx</sub> + u − u<sup>3</sup> do with small specks? How small must the number in front of uxx be before Burgers’ equation makes an edge that this grid cannot hold? And why is −uxx alone hopeless, while with −0.4uxxxx beside it no ripple, however short, grows faster than a fixed rate?
        </Prose>
      </Part>

      <Closing points={[
        'A step may not outrun the news that the method can fetch, or errors grow without bound.',
        'Finite elements find the best answer that a mesh can express.',
        'Before you compute, ask whether the equation has an answer worth computing.',
      ]}>
        <Link href="/partial-differential-equations/laws-about-neighbours" className={LINK}>Laws About Neighbours</Link> for laws read out of films, <Link href="/partial-differential-equations/three-families" className={LINK}>Three Families</Link> for which questions are fair, <ModuleLink href="/diff-equations/numerical">Numerical Methods</ModuleLink> for steps in time alone, and <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the systems of equations inside every step.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
