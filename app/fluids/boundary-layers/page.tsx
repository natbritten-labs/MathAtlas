'use client';

import { FluidsPageLayout } from '@/components/Fluids/FluidsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BoundaryLayerGrowth } from '@/components/Fluids/BoundaryLayers/BoundaryLayerGrowth';
import { FlowSeparation } from '@/components/Fluids/BoundaryLayers/FlowSeparation';
import { DragComponents } from '@/components/Fluids/BoundaryLayers/DragComponents';

export default function BoundaryLayersPage() {
  return (
    <FluidsPageLayout slug="boundary-layers">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The No-Slip Condition &amp; Boundary Layers
        </h2>
        <p className="text-foreground/80">
          Fluid touching a surface sticks to it. That thin layer of slowed-down fluid, the{' '}
          <strong>boundary layer</strong>, is where drag comes from &mdash; and why golf balls
          have dimples.
        </p>
      </section>

      {/* Demo 1: Boundary Layer Growth */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Boundary Layer Growth over a Flat Plate
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the dashed edge &delta;(x) thicken downstream from the leading edge. Toggle the
          Blasius solution and notice that every velocity profile has the same shape once it
          is scaled by &delta;(x).
        </p>
        <BoundaryLayerGrowth />
        <DeepDive title="The No-Slip Condition & Boundary Layers" accentColor="blue">
          <p>
            One of the most fundamental observations in fluid mechanics is the <strong>no-slip
            condition</strong>: fluid in direct contact with a solid surface has zero velocity
            relative to that surface. This seemingly simple constraint has profound consequences.
            It means that no matter how fast the freestream is flowing, the velocity must drop
            to zero at the wall &mdash; creating a thin region of intense velocity gradients
            called the <strong>boundary layer</strong>.
          </p>
          <p>
            In 1904, Ludwig Prandtl revolutionized fluid dynamics by recognizing that viscous
            effects are confined to this thin layer near the surface, while the flow outside
            behaves as if it were inviscid. This <strong>boundary layer theory</strong> bridged
            the gap between the mathematically elegant potential flow theory (which predicted
            zero drag &mdash; d&apos;Alembert&apos;s paradox) and the reality of drag forces
            observed in experiments.
          </p>
          <p>
            The boundary layer thickness grows as &delta;(x) ~ &radic;(&nu;x / U), where &nu;
            is the kinematic viscosity, x is the distance from the leading edge, and U is the
            freestream velocity. Inside this layer, viscous shear stress generates
            <strong> skin friction drag</strong>, and the velocity transitions smoothly from
            zero at the wall to the freestream value.
          </p>
          <p>
            At each station along the plate, a velocity profile shows how the flow speed
            transitions from zero at the wall to the freestream value. Toggle the Blasius similarity solution
            to see the self-similar profile that Blasius computed in 1908 &mdash; remarkably,
            when scaled by &delta;(x), the velocity profile has the same shape at every
            x-position.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Flow Separation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Flow Separation &amp; Adverse Pressure Gradients
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the flow speed up over the bump, then slow down on the far side until the fluid
          near the wall reverses and peels away into a recirculating wake.
        </p>
        <FlowSeparation />
        <DeepDive title="Flow Separation & Adverse Pressure Gradients" accentColor="blue">
          <p>
            When flow encounters a curved surface like this bump, it first accelerates over
            the top (favorable pressure gradient &mdash; pressure decreasing in the flow
            direction). On the downstream side, the flow must decelerate as the surface curves
            away &mdash; this creates an <strong>adverse pressure gradient</strong> (pressure
            increasing in the flow direction). The slow-moving fluid near the wall, already
            depleted of momentum by viscous shear, cannot fight this pressure rise and
            eventually reverses direction. The boundary layer <strong>separates</strong> from
            the surface, creating a recirculating wake region of low pressure behind the body.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Drag Components */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Skin Friction vs. Pressure Drag
        </h2>
        <p className="text-foreground/80 mb-4">
          Select different shapes and compare the bars: streamlined shapes have mostly friction
          drag, while a flat plate facing the flow is almost all pressure drag and a much higher
          C<sub>d</sub>.
        </p>
        <DragComponents />
        <DeepDive title="Skin Friction vs. Pressure Drag" accentColor="blue">
          <p>
            Total aerodynamic drag has two components: <strong>skin friction drag</strong> from
            viscous shear stress at the wall, and <strong>pressure (form) drag</strong> from
            the pressure difference between the front and back of the body. Streamlined shapes
            minimize separation and thus have mostly friction drag, while bluff bodies like a
            perpendicular plate have massive separation and almost entirely pressure drag.
          </p>
        </DeepDive>
        <DeepDive title="Why Do Golf Balls Have Dimples?" accentColor="blue">
          <p>
            A smooth golf ball would experience <em>laminar</em> boundary layer separation
            early on its surface, creating a large, low-pressure wake and enormous pressure
            drag. The dimples on a golf ball deliberately trip the boundary layer into
            <strong> turbulence</strong>. While a turbulent boundary layer has slightly higher
            skin friction, the turbulent mixing brings high-momentum fluid from the freestream
            down to the wall, allowing the boundary layer to resist the adverse pressure gradient
            much longer before separating. This delays separation, shrinks the wake, and
            dramatically reduces total drag &mdash; by roughly 50%.
          </p>
          <p>
            This is one of the great counterintuitive results in fluid dynamics: making the
            surface <em>rougher</em> can actually reduce drag, because the reduction in
            pressure drag far outweighs the increase in skin friction. The same principle
            applies to the fuzz on tennis balls and the seams on baseballs.
          </p>
        </DeepDive>
      </section>
    </FluidsPageLayout>
  );
}
