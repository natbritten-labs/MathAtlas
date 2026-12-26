import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { CornerDemo } from '@/components/PartialDifferentialEquations/Rough/CornerDemo';
import { LeastEnergyDemo } from '@/components/PartialDifferentialEquations/Rough/LeastEnergyDemo';
import { MixtureDemo } from '@/components/PartialDifferentialEquations/Rough/MixtureDemo';

export const metadata: Metadata = {
  title: 'When Solutions Are Not Smooth | Partial Differential Equations | MathAtlas',
  description: 'Open a corner until the slope at its tip is endless, try to beat the least energy, and paint a material made of two.',
};

export default function WhenSolutionsAreNotSmoothPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="when-solutions-are-not-smooth">
      <Opening title="When Solutions Are Not Smooth">
        An equation with two derivatives seems to need a function that has two. But metal cracks, materials are patched together, and shocks have edges. What can a solution be, if it cannot be differentiated?
      </Opening>

      <Part title="The Trouble with Corners" intro="Open the corner from 90 to 360 degrees. Enlarge the tip and watch the slope there." demo={<CornerDemo />} minHeight={1300}>
        <Prose>
          A membrane is fixed along two walls that meet at an angle ω. In polar coordinates the solutions of Laplace’s equation that vanish on both walls are r<sup>nπ/ω</sup> sin(nπθ/ω). The first one decides what happens at the tip: the slope behaves like r to the power π/ω − 1.
        </Prose>
        <Fact kind="Fact" name="Corners that jut in">
          Let Δu = 0 in a sector of angle ω, more than 0 and at most 2π, with u = 0 on both straight sides, u continuous, and a first term that is not zero. If ω &lt; π, the slope tends to 0 at the tip. If ω &gt; π, it grows without bound.
        </Fact>
        <Prose>
          So a smooth right-hand side and smooth walls do not guarantee a smooth solution: the corner alone can spoil it. For stress in metal the same thing happens, which is why windows in aircraft have rounded corners, and why drilling a round hole at the end of a crack can stop it.
        </Prose>
      </Part>

      <Part title="Beat the Least Energy" intro="Pull the nine knots of the net and try to get below the least energy. Then look at finer nets." demo={<LeastEnergyDemo />} minHeight={1200}>
        <Prose>
          Here is a way round second derivatives. Among all sheets with a given rim, look for the one with the least energy ½∫|∇u|<sup>2</sup>. It needs only slopes, and they may jump. If u is the best sheet, nudging it by a small multiple of any v that is 0 on the rim cannot help. That gives a condition with one derivative on each function:
        </Prose>
        <Formula>∫ ∇u · ∇v = 0 &nbsp; for every such v</Formula>
        <Prose>
          A function with this property is a <strong>weak solution</strong>. If it happens to have two derivatives, integration by parts shows that Δu = 0 in the old sense.
        </Prose>
        <Prose>
          Riemann took it for granted that a sheet of least energy exists. Karl Weierstrass pointed out in 1870 that a least value need not be reached, and that a proof was missing. David Hilbert supplied one around 1900. The step along the rim in the demo shows another trap: there, every sheet has endless energy, although Laplace’s equation can be solved perfectly well.
        </Prose>
      </Part>

      <Part title="A Material Made of Two" intro="Paint a tile. Can you make a mixture that conducts well across and badly up and down?" demo={<MixtureDemo />} minHeight={1450}>
        <Prose>
          In a patched material the conductivity a jumps from place to place. Then the slope must jump too, so that the flow a∇u stays steady. The equation ∇·(a∇u) = 0 makes sense only in the weak form. How rough can its solutions be?
        </Prose>
        <Fact kind="Theorem" name="De Giorgi 1957, Nash 1958">
          Let a be any measurable function with 0 &lt; m ≤ a ≤ M in a region, however wildly it jumps, and let u be a weak solution of ∇·(a∇u) = 0 of finite energy. Then u is continuous inside the region. More precisely, |u(x) − u(y)| ≤ C|x − y|<sup>α</sup> on every smaller closed and bounded part, where α &gt; 0 depends only on M/m and the dimension.
        </Fact>
        <Prose>
          Ennio De Giorgi and John Nash found this at nearly the same time and by different ways, and Jürgen Moser gave a third proof in 1960. It settled the nineteenth of Hilbert’s problems, on whether solutions of natural minimum problems are smooth. For systems of several equations it fails, as De Giorgi himself showed in 1968.
        </Prose>
        <Prose>
          Seen from far away, a fine mixture acts like one even material. Which one depends on the arrangement and not only on the amounts. Layers in the way of the flow give the harmonic mean of the two conductivities, layers along it the ordinary mean, and everything else lies in between. For a chessboard in the plane the answer is exactly the geometric mean.
        </Prose>
        <Drawer title="Why a chessboard gives the geometric mean">
          <p>In the plane, turn a steady flow a∇u by a quarter turn. The result has no swirl, so it is the slope of another function v. And v solves the same kind of equation with 1/a in place of a, for a flow at right angles to the first.</p>
          <p>So if a mixture conducts like k, the mixture with 1/a conducts like 1/k. On a chessboard with conductivities p and q, replacing a by pq/a swaps the two colours. That is only a shift of the board, so it conducts like k again. But by the rule it conducts like pq/k. Hence k<sup>2</sup> = pq. Joseph Keller and Aleksandr Dykhne found arguments of this kind in 1964 and 1970.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'At a corner that sticks into the region, slopes can grow without limit.',
        'Weak solutions need only one derivative, and least energy finds them.',
        'Even in a wildly patched material, the solution of a single such equation is continuous.',
      ]}>
        <Link href="/partial-differential-equations/laplace-and-equilibrium" className={LINK}>Laplace and Equilibrium</Link> for smooth sheets, <Link href="/partial-differential-equations/teaching-a-computer" className={LINK}>Teaching a Computer</Link> for a mesh round an awkward corner, <ModuleLink href="/navier-stokes/weak-solutions">Weak Solutions</ModuleLink> for fluids, and <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for integrals of rough functions.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
