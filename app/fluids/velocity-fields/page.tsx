'use client';

import { FluidsPageLayout } from '@/components/Fluids/FluidsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { VelocityFieldVisualizer } from '@/components/Fluids/VelocityFields/VelocityFieldVisualizer';
import { StreamlineTracer } from '@/components/Fluids/VelocityFields/StreamlineTracer';
import { EulerianVsLagrangian } from '@/components/Fluids/VelocityFields/EulerianVsLagrangian';

export default function VelocityFieldsPage() {
  return (
    <FluidsPageLayout slug="velocity-fields">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          How Do We Describe Moving Fluid?
        </h2>
        <p className="text-foreground/80">
          Put an arrow at every point in space showing how fast and which way the fluid is
          moving there. That field of arrows is all you need to describe a flow.
        </p>
      </section>

      {/* Demo 1: Velocity Field Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Velocity Field Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between field types and change the strength. Longer arrows mean faster flow,
          and color runs from <span className="text-blue-400 font-medium">blue</span> (slow)
          to <span className="text-red-400 font-medium">red</span> (fast). Hover over any point
          to read its velocity.
        </p>
        <VelocityFieldVisualizer />
        <DeepDive title="Velocity Fields" accentColor="blue">
          <p>
            A velocity field assigns a velocity vector to every point in space (and
            time). Rather than tracking individual molecules, we describe the fluid
            as a continuum&mdash;at each location, we know how fast and in which
            direction the fluid is moving. This is the foundation of all fluid
            dynamics analysis.
          </p>
          <p>
            Each arrow represents the velocity vector at that grid point.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Streamline Tracer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Streamline Tracer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click anywhere on the canvas to seed a streamline from that point. Small arrowheads
          along each curve show which way the fluid goes.
        </p>
        <StreamlineTracer />
        <DeepDive title="Streamlines Are Tangent to Velocity" accentColor="blue">
          <p>
            Streamlines are curves that are everywhere tangent to the velocity
            field. The tracer integrates through the velocity field using a 4th-order
            Runge-Kutta method&mdash;the same numerical technique used in
            professional CFD software.
          </p>
          <p>
            The defining property of a streamline is that at every point along the
            curve, the local velocity vector is tangent to the curve. Mathematically,
            if the streamline is parameterized as{' '}
            <code className="bg-white/50 dark:bg-gray-700/50 px-1 rounded text-xs">
              (x(s), y(s))
            </code>
            , then:
          </p>
          <div className="bg-muted/50 rounded-md p-3 text-center font-mono text-sm text-foreground">
            dx/ds &times; v<sub>y</sub> &minus; dy/ds &times; v<sub>x</sub> = 0
          </div>
          <p>
            For <strong>steady flows</strong> (where the velocity field does not
            change with time), streamlines, pathlines, and streaklines all coincide.
            For <strong>unsteady flows</strong>, they differ&mdash;which is why the
            Eulerian and Lagrangian views can look quite different even though they
            describe the same physics.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Eulerian vs Lagrangian */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Eulerian vs. Lagrangian Descriptions
        </h2>
        <p className="text-foreground/80 mb-4">
          Both views show the same vortex drifting slowly to the right. Compare the fixed
          measuring points on one side with the parcels riding the flow on the other.
        </p>
        <EulerianVsLagrangian />
        <DeepDive title="Eulerian vs. Lagrangian Descriptions" accentColor="blue">
          <p>
            There are two fundamental ways to describe fluid motion. The{' '}
            <strong>Eulerian</strong> approach fixes measurement points in space and
            records how velocity changes at those fixed locations over time. The{' '}
            <strong>Lagrangian</strong> approach follows individual fluid parcels as
            they move through the flow, tracking each parcel&apos;s trajectory.
          </p>
        </DeepDive>
      </section>
    </FluidsPageLayout>
  );
}
