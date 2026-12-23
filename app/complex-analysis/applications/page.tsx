import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { CylinderToWing } from '@/components/ComplexAnalysis/Wings/CylinderToWing';
import { WindTunnel } from '@/components/ComplexAnalysis/Wings/WindTunnel';
import { FlowPastYourShape } from '@/components/ComplexAnalysis/Wings/FlowPastYourShape';
import { CapacitorEdge } from '@/components/ComplexAnalysis/Wings/CapacitorEdge';

export const metadata: Metadata = {
  title: 'Wings and Electric Fields | Complex Analysis | MathAtlas',
  description: 'Turn a circle into a wing with z + 1/z, compare its lift with wind-tunnel measurements, draw a shape and see ideal flow round it, and find the field at the edge of a capacitor.',
};

export default function ApplicationsPage() {
  return (
    <ComplexPageLayout slug="applications">
      <Intro title="Wings and Electric Fields">
        Air flowing past a cylinder has a simple formula. A conformal map carries the whole flow, streamlines and all, to the air round a wing. The same idea gives the electric field where a pair of plates ends. This page also shows where the theory of wings stops matching the wind tunnel.
      </Intro>

      <Part
        title="From a Cylinder to a Wing"
        intro="The function z + 1/z, used by Nikolai Joukowsky, turns a circle through the point 1 into a wing with a sharp trailing edge. Drag the circle’s centre to shape the wing. Then change how much the air circulates round it."
        demo={<CylinderToWing />}
        minHeight={1000}
      >
        <Formula>velocity = conjugate of F′(z), F(ζ) = R(ζe<sup>−iα</sup> + e<sup>iα</sup>/ζ) + (iΓ/2π) log ζ</Formula>
        <Theorem accent="orange" name="Kutta and Joukowsky">
          In steady ideal flow in the plane, a body in a stream of speed U and density ρ feels a lift ρUΓ at right angles to the stream, where Γ is the circulation round it, and no drag.
        </Theorem>
        <Prose>
          The real part of F is the velocity potential and its imaginary part is constant along streamlines. The mathematics allows any Γ. To choose one you need a fact about real air: friction, however slight, will not let it turn the sharp trailing edge, so the flow leaves there smoothly. This is Kutta’s condition. It is a physical assumption added to the theory, and it is the source of the lift.
        </Prose>
      </Part>

      <Part
        title="Against the Wind Tunnel"
        intro="The yellow points are measurements on a real wing section at NASA’s Langley Research Center. The blue line is ideal flow with Kutta’s condition, computed for the same section. Step through the measurements."
        demo={<WindTunnel />}
        minHeight={880}
      >
        <Prose>
          The lift coefficient is the lift on each metre of wing divided by ½ρU² times the chord, the distance from front edge to back. Up to about 10° the theory follows the measurements but runs roughly a tenth too high, mostly because it leaves out the thin layer of air that friction slows down. It gives no drag at all, and it knows nothing of the stall.
        </Prose>
        <DeepDive title="What ideal flow leaves out" accentColor="orange">
          <p>
            Ideal flow has no friction. In real air a thin layer next to the wing is slowed by it. At small angles the layer stays thin, and the flow outside it is nearly ideal, which is why the lift comes out so well. Friction in the layer supplies the small measured drag.
          </p>
          <p>
            At steeper angles the air on the upper side has to climb from very low pressure near the nose to higher pressure at the back. The slowed layer cannot make the climb. It comes away from the surface, and behind it lies a broad wake. This is the stall.
          </p>
          <p>
            The flow here is also two-dimensional. A real wing has ends, where air spills round the tips, which reduces the lift and adds more drag.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Flow Round Anything"
        intro="By Riemann’s theorem a circle can be mapped to any shape you like, and the flow goes with it. Draw a shape and set the wind."
        demo={<FlowPastYourShape />}
        minHeight={1020}
      >
        <Prose>
          The map used here takes the outside of your shape to the outside of a circle. <LessonLink to="conformal">Conformal Maps</LessonLink> explains how it is found. Your shape’s force is added up from the computed flow on a loop round it, and the drag comes out as 0 every time. For viscosity, wakes and turbulence see <ModuleLink href="/fluids/boundary-layers">Fluids: Boundary Layers</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="Where the Plates End"
        intro="Between two large charged plates the field is uniform. At the edge it bulges out. One function, which Maxwell used in 1873, gives the whole pattern. Move the probe, then bend the plates back and watch the field at the edge."
        demo={<CapacitorEdge />}
        minHeight={900}
      >
        <Formula>z = (d/2π)(1 + w + e<sup>w</sup>), −π ≤ Im w ≤ π</Formula>
        <Prose>
          The strip in the w-plane is a capacitor without edges, with voltage Im w. The map folds its two sides back on themselves to make plates that end, a distance d apart. Voltage is harmonic, an analytic change of variable keeps it harmonic, and so the pattern in the strip becomes the pattern round the plates. The field strength is 1/|1 + e<sup>w</sup>| times the field deep inside. See <LessonLink to="harmonic-functions">Harmonic Functions</LessonLink>.
        </Prose>
        <Prose>
          Plates shaped along the 50% curve are called Rogowski electrodes, after Walter Rogowski, who described them in 1923. High-voltage laboratories use them when a spark must jump across the gap and not at the rim.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'A conformal map carries ideal flow round one shape to ideal flow round another, and does the same for electric fields.',
          'Lift is density times wind speed times circulation, and the circulation is fixed by the sharp trailing edge.',
          'Ideal flow predicts the lift of a real wing well at small angles. It gives no drag and no stall.',
          'The electric field crowds at a sharp edge, and a plate shaped along a curve of equal voltage can avoid that.',
        ]}
      >
        <ModuleLink href="/fluids/potential-flow">Fluids: Potential Flow</ModuleLink>, <ModuleLink href="/fluids/vorticity">Fluids: Vorticity</ModuleLink> and <LessonLink to="conformal">Conformal Maps</LessonLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
