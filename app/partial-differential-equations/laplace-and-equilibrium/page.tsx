import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { ObstacleDemo } from '@/components/PartialDifferentialEquations/Laplace/ObstacleDemo';
import { PasteDemo } from '@/components/PartialDifferentialEquations/Laplace/PasteDemo';
import { SoapFilmDemo } from '@/components/PartialDifferentialEquations/Laplace/SoapFilmDemo';

export const metadata: Metadata = {
  title: 'Laplace and Equilibrium | Partial Differential Equations | MathAtlas',
  description: 'Bend a wire and watch the sheet inside it settle, pull a sheet over obstacles, and paste a picture so that no seam shows.',
};

export default function LaplaceAndEquilibriumPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="laplace-and-equilibrium">
      <Opening title="Laplace and Equilibrium">
        Wait long enough, and heat stops flowing, a rubber sheet stops swinging and a charge on metal stops moving. What do all these final states have in common?
      </Opening>

      <Part title="A Bent Wire and a Sheet" intro="Drag the balls on the wire up and down. Can you make a hilltop in the middle of the sheet?" demo={<SoapFilmDemo />} minHeight={1200}>
        <Prose>
          When nothing changes any more, every point sits at the average height of its surroundings. The Laplacian measures the distance from that average, so it is zero.
        </Prose>
        <Formula>Δu = u<sub>xx</sub> + u<sub>yy</sub> = 0</Formula>
        <Fact kind="Theorem" name="Averages, and no inner peaks">
          Let Δu = 0 in a region of the plane. Then u at the centre of any disc inside the region is exactly the average of u on its circle. If the region is bounded and connected and u is continuous up to the edge, the largest and smallest values lie on the edge, and a value inside equals one of them only if u is constant.
        </Fact>
        <Prose>
          The second part follows from the first: a peak cannot be the average of values that are all lower. It also gives uniqueness. If two sheets hang in the same wire, their difference is zero on the edge and so has nowhere to go inside.
        </Prose>
      </Part>

      <Part title="A Sheet over Obstacles" intro="Push the ball up through the sheet, and change how tightly the sheet is loaded. Where does it let go?" demo={<ObstacleDemo />} minHeight={1150}>
        <Prose>
          Now something stands in the way. Where the sheet floats it obeys Laplace’s law. Where it touches it has no choice. The line between the two is not given to you: it is part of the answer. Such a line is called a <strong>free boundary</strong>. The edge of melting ice in water is one, and so is the price at which an American option should be cashed in.
        </Prose>
        <Prose>
          How smooth can such a line be? Luis Caffarelli showed in the 1970s that for the obstacle problem it is smooth except at special points, where the touching region is as thin as a cusp. In 2023 he received the Abel Prize for his work on the regularity of nonlinear equations, free boundaries among them.
        </Prose>
      </Part>

      <Part title="Paste Without a Seam" intro="Drag the balloon across the evening sky. Compare the plain cut-out with the version that Laplace’s equation repairs." demo={<PasteDemo />} minHeight={1100}>
        <Prose>
          A photograph is a height for each colour. If you cut out a balloon and lay it on another sky, the heights jump at the seam. So keep only the differences between neighbours inside the patch, hold the new sky at its edge, and ask for the picture that fits best. That is Poisson’s equation, Δu = g, where g is the Laplacian of the patch.
        </Prose>
        <Prose>
          What the method adds to the patch is a function with Laplacian zero. It takes the mismatch at the edge and spreads it inwards without a single bump. The eye notices edges and hardly notices slow changes, so it is fooled.
        </Prose>
        <Drawer title="Best fit means Poisson’s equation">
          <p>Let p be the patch. Among all u with the given values on the edge, make the integral of |∇u − ∇p|<sup>2</sup> as small as possible. If u is the best one, then adding a small multiple of any v that vanishes on the edge cannot help. That means the integral of (∇u − ∇p)·∇v is 0 for every such v.</p>
          <p>Integrate by parts to move the derivative from v to the rest: the integral of (Δu − Δp)·v is 0 for every v. So Δu = Δp everywhere inside.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'In equilibrium every point is the average of its surroundings.',
        'Highest and lowest points lie on the edge, and the edge decides everything.',
        'Obstacles add a second unknown: the line at which the sheet lets go.',
      ]}>
        <Link href="/partial-differential-equations/random-walkers-solve-it" className={LINK}>Random Walkers Solve It</Link> for a way to find one value without the others, <Link href="/partial-differential-equations/when-solutions-are-not-smooth" className={LINK}>When Solutions Are Not Smooth</Link> for corners and energies, <ModuleLink href="/complex-analysis/harmonic-functions">Harmonic Functions</ModuleLink> for the tie to complex numbers, <ModuleLink href="/minimal-surfaces">Minimal Surfaces</ModuleLink> for true soap films, and <ModuleLink href="/electromagnetism/conductors-and-capacitors">Conductors and Capacitors</ModuleLink> for voltages.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
