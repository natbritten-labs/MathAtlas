import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { FoldThePlaneDemo } from '@/components/DiffEquations/Linear/FoldThePlaneDemo';
import { OrderMattersDemo } from '@/components/DiffEquations/Linear/OrderMattersDemo';
import { PipesDemo } from '@/components/DiffEquations/Linear/PipesDemo';

export const metadata: Metadata = {
  title: 'Linear Systems | Differential Equations | MathAtlas',
  description: 'Drag one point across the map of all linear laws and watch the plane spiral, stretch and fold. See when the order of two laws matters, and connect tanks with pipes.',
};

export default function LinearSystemsPage() {
  return (
    <DiffEquationsPageLayout slug="linear-systems">
      <Opening title="Linear Systems">
        Four numbers decide how a linear law moves the whole plane. It can swirl, squeeze, stretch or do nothing at all. How many kinds of picture are there? You can hold all of them under one finger.
      </Opening>

      <Part title="Fold the Plane" intro="Drag the amber point over the map. Cross each white line and watch what changes." demo={<FoldThePlaneDemo />} minHeight={1350}>
        <Prose>
          In a linear law the speed at each place is a matrix times the place. Its solutions can be written down at once, with the exponential of a matrix. That exponential is itself a matrix, and it moves every point of the plane, and every fish, to where it will be at time t.
        </Prose>
        <Formula>z′ = A z &nbsp; ⟹ &nbsp; z(t) = e<sup>tA</sup> z(0), &nbsp; e<sup>tA</sup> = 1 + tA + (tA)²/2! + (tA)³/3! + …</Formula>
        <Prose>
          The kind of picture depends on the two eigenvalues, and those depend on two numbers: the trace, which is the sum of the numbers on the diagonal, and the determinant. The parabola on the map separates real eigenvalues below it from complex ones above.
        </Prose>
        <Fact name="Trace and determinant decide">
          Let A be a real 2 × 2 matrix with trace T and determinant D. Every solution of z′ = Az tends to 0 exactly if T &lt; 0 and D &gt; 0. If D &lt; 0 the origin is a saddle. If D &gt; 0 and T² &lt; 4D, solutions circle the origin, in spirals if T ≠ 0 and in closed ellipses if T = 0.
        </Fact>
        <Drawer title="Why areas follow the trace">
          <p>The determinant of e<sup>tA</sup> is e<sup>tT</sup>, whatever else A does. Joseph Liouville’s formula says the same for matrices that change with time: the logarithm of the area grows at the rate of the trace. A law with trace zero keeps every area as it is, even while it draws a fish out into a thread.</p>
        </Drawer>
      </Part>

      <Part title="When Order Matters" intro="Turn and shear, or shear and turn? Then cut the time into slices and let the two laws take turns." demo={<OrderMattersDemo />} minHeight={1050}>
        <Prose>
          For numbers, e<sup>a</sup>·e<sup>b</sup> = e<sup>a+b</sup>. For matrices this can fail, because AB and BA can be different. To first turn and then shear is not the same as to first shear and then turn, and doing both at the same time is a third thing.
        </Prose>
        <Fact name="Lie’s product formula">
          For all square matrices A and B of the same size, (e<sup>A/n</sup> e<sup>B/n</sup>)<sup>n</sup> tends to e<sup>A+B</sup> as n grows. If AB = BA, then e<sup>A</sup>e<sup>B</sup> = e<sup>A+B</sup> exactly.
        </Fact>
        <Prose>
          The first error is governed by the difference AB − BA, called the commutator. The same difference decides which quantities of <ModuleLink href="/quantum-mechanics">quantum mechanics</ModuleLink> can be known together. It is also the starting point of the theory of Lie groups.
        </Prose>
      </Part>

      <Part title="Tanks and Pipes" intro="Pour salt into one tank and watch it spread. Then move one pipe to halve the time it takes." demo={<PipesDemo />} minHeight={1050}>
        <Prose>
          Six tanks make a system with six unknowns, and its matrix is a drawing of the pipes. Each eigenvector is a pattern of salt that keeps its shape and only fades, at the rate given by its eigenvalue. Every start is a mixture of these patterns. After a while only the slowest one is left.
        </Prose>
        <Fact name="Solutions as sums of patterns">
          If the n × n matrix A has n linearly independent eigenvectors v<sub>1</sub>, …, v<sub>n</sub> with eigenvalues λ<sub>1</sub>, …, λ<sub>n</sub>, then every solution of z′ = Az is c<sub>1</sub>e<sup>λ<sub>1</sub>t</sup>v<sub>1</sub> + … + c<sub>n</sub>e<sup>λ<sub>n</sub>t</sup>v<sub>n</sub>. A real symmetric matrix always has such eigenvectors.
        </Fact>
        <Prose>
          The slowest rate measures how well the network is joined up. The same number tells how fast a rumour, a fever or a computer’s workload spreads evenly over a network, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> uses it to find bottlenecks.
        </Prose>
      </Part>

      <Closing points={[
        'The solution of z′ = Az is e to the power tA, applied to the start.',
        'In the plane, trace and determinant tell nodes, spirals and saddles apart.',
        'Eigenvectors are patterns that keep their shape. The slowest one is seen last.',
      ]}>
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for eigenvalues and eigenvectors themselves, <Link href="/diff-equations/stability" className={LINK}>Stability</Link> for what linear laws say about curved ones, and <Link href="/diff-equations/balancing-acts" className={LINK}>Balancing Acts</Link> for choosing the eigenvalues yourself.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
