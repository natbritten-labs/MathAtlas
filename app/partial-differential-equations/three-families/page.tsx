import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { SoundBarrierDemo } from '@/components/PartialDifferentialEquations/Families/SoundBarrierDemo';
import { TypeDiscDemo } from '@/components/PartialDifferentialEquations/Families/TypeDiscDemo';
import { WhatItNeedsDemo } from '@/components/PartialDifferentialEquations/Families/WhatItNeedsDemo';

export const metadata: Metadata = {
  title: 'Three Families | Partial Differential Equations | MathAtlas',
  description: 'Turn one equation from heat-like to wave-like and poke it, give each kind too much or too little to go on, and fly through the sound barrier.',
};

export default function ThreeFamiliesPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="three-families">
      <Opening title="Three Families">
        Heat forgets, waves remember, and equilibrium does not know time at all. Yet their equations differ by little more than a sign. Where exactly does one kind end and another begin?
      </Opening>

      <Part title="A Map of Equations" intro="Drag the point across the circle and watch what the equation does with a poke." demo={<TypeDiscDemo />} minHeight={1050}>
        <Prose>
          Take the terms with two derivatives, A u<sub>xx</sub> + 2B u<sub>xy</sub> + C u<sub>yy</sub>. Everything about the character of the equation hangs on one number, B<sup>2</sup> − AC. It is the same number that tells an ellipse from a hyperbola, and that is where the names come from.
        </Prose>
        <Formula>B<sup>2</sup> − AC &lt; 0 elliptic, &nbsp; = 0 parabolic, &nbsp; &gt; 0 hyperbolic</Formula>
        <Fact kind="Fact" name="The type does not depend on the map">
          Let A, B and C be constants, not all zero. Under any invertible linear change of the coordinates x and y the sign of B<sup>2</sup> − AC stays the same. In suitable coordinates the terms with two derivatives become u<sub>xx</sub> + u<sub>yy</sub> up to sign, u<sub>xx</sub> alone, or u<sub>xx</sub> − u<sub>yy</sub>.
        </Fact>
        <Prose>
          So with constant coefficients and two variables there are just three patterns: Laplace, heat and waves. If A, B and C vary from place to place, an equation may belong to one family here and to another over there. The last demo of this lesson is about such a case.
        </Prose>
        <Drawer title="Why the sign cannot change">
          <p>Collect the numbers in the symmetric matrix S with rows (A, B) and (B, C). A linear change of coordinates with matrix T turns S into T S T<sup>T</sup>, whose determinant is det(T)<sup>2</sup> · det(S). Now det(S) = AC − B<sup>2</sup>, and a square is positive, so the sign stays.</p>
          <p>A symmetric matrix can be brought to a diagonal with entries 1, −1 or 0. Two entries of equal sign are elliptic, two of opposite sign hyperbolic, and one zero is parabolic.</p>
        </Drawer>
      </Part>

      <Part title="How Much Must You Tell It?" intro="Give each equation data on one edge, then on two. A tiny error in the drawing shows whether the question was a fair one." demo={<WhatItNeedsDemo />} minHeight={1250}>
        <Prose>
          Jacques Hadamard asked three things of a sensible problem: that it has a solution, only one, and one that changes little if the data change little. Which data do this depends on the family. An elliptic equation wants one value all along the edge. Heat wants a start and never an end. Waves want a start and a speed.
        </Prose>
        <Prose>
          Laplace’s equation with data on one side only is Hadamard’s own example of a bad question. A ripple e<sup>iky</sup> in the data grows like e<sup>kx</sup> on the way in, and k can be as large as you please. Doctors meet the problem when they try to work out the voltage on the heart from the voltage on the skin. They have to add other knowledge to tame it.
        </Prose>
      </Part>

      <Part title="Through the Sound Barrier" intro="Raise the speed of the wind past 1 and watch who learns of the wing. Then draw a wing with less drag." demo={<SoundBarrierDemo />} minHeight={1150}>
        <Prose>
          Air streams past a thin wing at M times the speed of sound. For small disturbances of a steady flow, the extra speed comes from a potential φ, with an equation that changes family at M = 1.
        </Prose>
        <Formula>(1 − M<sup>2</sup>) φ<sub>xx</sub> + φ<sub>yy</sub> = 0</Formula>
        <Prose>
          Below the speed of sound it is a stretched Laplace equation, and the wing is felt on all sides. Above, it is the wave equation, with the direction of flight in the place of time. The characteristics are the edges of the Mach wedge, at an angle whose sine is 1/M. A listener on the ground hears nothing until the wedge arrives, and then a bang.
        </Prose>
        <Prose>
          Close to M = 1 the first term nearly vanishes, terms that had been neglected take over, and flows are elliptic in one part and hyperbolic in another. That range, where most airliners cruise, needs a nonlinear equation.
        </Prose>
      </Part>

      <Closing points={[
        'The sign of B² − AC sorts linear equations of second order in two variables into three families.',
        'Each family needs its own kind of data, and the wrong kind gives nonsense.',
        'Hyperbolic equations carry news along characteristics. Elliptic ones have none.',
      ]}>
        <Link href="/partial-differential-equations/waves-on-a-string" className={LINK}>Waves on a String</Link> for characteristics in the simplest case, <Link href="/partial-differential-equations/does-a-solution-exist" className={LINK}>Does a Solution Exist?</Link> for more bad questions, <ModuleLink href="/navier-stokes/burgers-and-blow-up">Burgers and Blow-Up</ModuleLink> for what happens in shocks, and <ModuleLink href="/fluids/potential-flow">Potential Flow</ModuleLink> for slow air round a wing.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
