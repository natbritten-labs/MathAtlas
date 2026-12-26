import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Fact, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { ManyDimensionsDemo } from '@/components/PartialDifferentialEquations/Walkers/ManyDimensionsDemo';
import { MazeDemo } from '@/components/PartialDifferentialEquations/Walkers/MazeDemo';
import { WalkersDemo } from '@/components/PartialDifferentialEquations/Walkers/WalkersDemo';

export const metadata: Metadata = {
  title: 'Random Walkers Solve It | Partial Differential Equations | MathAtlas',
  description: 'Let wanderers who know no calculus solve Laplace’s equation, escape from a maze by chance, and work in fifty dimensions.',
};

export default function RandomWalkersSolveItPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="random-walkers-solve-it">
      <Opening title="Random Walkers Solve It">
        Let a crowd stagger through a room at random, and ask each person which wall they bumped into first. Out of their answers you can read the temperature in the middle. Why should drunkards know anything about heat?
      </Opening>

      <Part title="Ask the Wall" intro="Drag the white point and let the walkers go. Then draw a room of your own." demo={<WalkersDemo />} minHeight={1300}>
        <Prose>
          Let u(x) be the average temperature of the wall where walkers from x first arrive. Draw a circle round x inside the room. Every walker must cross it somewhere, and by symmetry all places on it are equally likely. From there the walk starts afresh. So u(x) is the average of u over the circle, and that is exactly the property of solutions of Laplace’s equation.
        </Prose>
        <Fact kind="Theorem" name="Kakutani, 1944">
          Let the room be bounded, with an edge free of isolated points and similar oddities (a rim made of finitely many smooth pieces will do), and let f be continuous on the edge. The average of f at the place where Brownian motion from x first meets the edge is the solution at x of Δu = 0 with u = f on the edge.
        </Fact>
        <Prose>
          The same circle makes a fast method. Nobody has to follow the tiny steps: leap at once to a random point of the largest circle that fits, and again from there. After a few dozen leaps a walker is as good as at the wall. Mervin Muller published this in 1956 as the walk on spheres.
        </Prose>
      </Part>

      <Part title="Which Door First?" intro="Build a maze with a green and a red door. Set yourself down somewhere and compare the crowd with the equation." demo={<MazeDemo />} minHeight={1150}>
        <Prose>
          Here the walk takes steps on a grid. Call u the chance to find the green door before the red one. After one step you stand on a neighbouring cell, each with the same chance, so u is the average over the neighbours. It is 1 at the green door and 0 at the red. No limit and no calculus are needed: it is Laplace’s equation for a grid, and it is exact.
        </Prose>
        <Prose>
          You can also read the maze as an electric circuit, with a wire for every open passage, one volt at the green door and none at the red. The voltage at a cell is the chance of leaving through green.
        </Prose>
      </Part>

      <Part title="Fifty Dimensions" intro="Raise the number of dimensions and compare what a grid would need with what the walkers need." demo={<ManyDimensionsDemo />} minHeight={1000}>
        <Prose>
          Cut each side of a cube into ten, and in 3 dimensions you have a thousand cells. In 50 you have 10<sup>50</sup>, about as many as there are atoms in the Earth. No machine will fill that grid. The walkers do not mind, because the error of an average depends on how many walkers there are and hardly on where they walk.
        </Prose>
        <Prose>
          Such dimensions are not exotic. Each particle of a molecule brings three, and each share in a portfolio brings one. Banks price many contracts by sending random paths through equations of this family. The cost of it: four times the work for each halving of the error, and an answer at a single point.
        </Prose>
      </Part>

      <Closing points={[
        'The solution of Laplace’s equation at a point is what random walkers from there find at the edge, on average.',
        'On a grid, chances and Laplace’s equation are the same thing.',
        'Grids become hopeless in many dimensions. Walkers do not.',
      ]}>
        <Link href="/partial-differential-equations/laplace-and-equilibrium" className={LINK}>Laplace and Equilibrium</Link> for the sheet that solves the same equation, <Link href="/partial-differential-equations/the-smoothing-machine" className={LINK}>The Smoothing Machine</Link> for how a crowd spreads in time, <ModuleLink href="/thermodynamics/random-motion">Random Motion</ModuleLink> for real molecules, and <ModuleLink href="/finance/pricing-options">Pricing Options</ModuleLink> for walkers in the market.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
