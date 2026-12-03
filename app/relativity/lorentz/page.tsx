'use client';

import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MinkowskiDiagramBuilder } from '@/components/Relativity/Lorentz/MinkowskiDiagramBuilder';
import { LengthContractionDemo } from '@/components/Relativity/Lorentz/LengthContractionDemo';
import { SimultaneityBreakdown } from '@/components/Relativity/Lorentz/SimultaneityBreakdown';
import { LorentzFactorExplorer } from '@/components/Relativity/Lorentz/LorentzFactorExplorer';

export default function LorentzPage() {
  return (
    <RelativityPageLayout slug="lorentz">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Transforming Between Frames
        </h2>
        <p className="text-foreground/80">
          Switch to a moving observer and space and time get mixed together. The Lorentz
          transformations are the exact rule for that mixing.
        </p>
      </section>

      {/* Demo 1: Minkowski Diagram */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Minkowski Diagram Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to place events, then drag the velocity slider to boost. Watch the axes tilt
          toward the 45&deg; light line, and notice that events on one horizontal line no longer
          share a time.
        </p>
        <MinkowskiDiagramBuilder />
        <DeepDive title="Transforming Between Frames" accentColor="amber">
          <p>
            The Lorentz transformations are the mathematical engine of special relativity.
            They replace the Galilean transformations of Newtonian mechanics and describe
            how space and time coordinates change when you switch between inertial reference
            frames. The result: space and time are not separate — they mix together under
            boosts.
          </p>
        </DeepDive>
        <DeepDive title="Minkowski Diagram Builder" accentColor="amber">
          <p>
            A Minkowski diagram plots time (vertical) against space (horizontal).
            Light travels along 45° lines. When you boost to a moving frame, the
            axes <strong>tilt toward each other</strong>, squeezing the light cone
            from both sides while keeping it at 45°.
          </p>
          <p>
            <strong>Try it:</strong> Place events on the diagram, then drag the
            velocity slider to boost. Watch how the simultaneity surface (horizontal
            line in the rest frame) tilts — events that were simultaneous in one
            frame happen at different times in another.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Length Contraction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Length Contraction
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the speed slider and watch the rod shrink along its direction of motion. At 86.6%
          of c, a 1-meter rod measures 0.5 meters.
        </p>
        <LengthContractionDemo />
        <DeepDive title="Length Contraction" accentColor="amber">
          <p>
            A moving object is contracted along its direction of motion by a factor
            of 1/&gamma;. A 1-meter rod moving at 86.6% of c appears to be only 0.5
            meters long to a stationary observer. This is not an optical illusion —
            it&apos;s a real consequence of spacetime geometry.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Simultaneity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Relativity of Simultaneity
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play to strike both ends of the train with lightning, then switch between
          Station Frame and Train Frame. Strikes that are simultaneous on the platform happen at
          different times for the train.
        </p>
        <SimultaneityBreakdown />
        <DeepDive title="The Relativity of Simultaneity" accentColor="amber">
          <p>
            Einstein&apos;s famous train thought experiment: two lightning bolts
            strike the ends of a moving train simultaneously in the platform frame.
            But the train observer, rushing toward one flash and away from the other,
            sees them at different times. <strong>Simultaneity is relative.</strong>
          </p>
          <p>
            <strong>Key insight:</strong> This isn&apos;t about signal delays or
            observation tricks. The events genuinely happen at different times in
            different frames. The ordering of spacelike-separated events depends
            on your reference frame.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Lorentz Factor */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Lorentz Factor &gamma;
        </h2>
        <p className="text-foreground/80 mb-4">
          Click or drag along the curve to read &gamma; at any speed. It stays near 1 for most
          of the range, then shoots toward infinity as v approaches c.
        </p>
        <LorentzFactorExplorer />
        <DeepDive title="The Lorentz Factor γ" accentColor="amber">
          <p>
            The factor &gamma; = 1/&radic;(1 - v²/c²) appears everywhere in special
            relativity. It controls time dilation, length contraction, and
            relativistic momentum. Near v = 0, &gamma; &asymp; 1 and effects are
            negligible. As v &rarr; c, &gamma; &rarr; &infin; and relativistic
            effects dominate.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Lorentz transformations</strong> — Replace Galilean transforms;
            mix space and time coordinates under boosts
          </li>
          <li>
            <strong>Length contraction</strong> — Moving objects shrink along
            the direction of motion by 1/&gamma;
          </li>
          <li>
            <strong>Relativity of simultaneity</strong> — Events simultaneous in
            one frame may not be in another
          </li>
          <li>
            <strong>&gamma; factor</strong> — The universal scaling factor of
            special relativity; diverges as v &rarr; c
          </li>
        </ul>
      </section>
    </RelativityPageLayout>
  );
}
