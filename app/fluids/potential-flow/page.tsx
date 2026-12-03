'use client';

import { FluidsPageLayout } from '@/components/Fluids/FluidsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FlowElementsGallery } from '@/components/Fluids/PotentialFlow/FlowElementsGallery';
import { SuperpositionBuilder } from '@/components/Fluids/PotentialFlow/SuperpositionBuilder';
import { CylinderFlow } from '@/components/Fluids/PotentialFlow/CylinderFlow';
import { JoukowskiAirfoil } from '@/components/Fluids/PotentialFlow/JoukowskiAirfoil';

export default function PotentialFlowPage() {
  return (
    <FluidsPageLayout slug="potential-flow">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Irrotational Flow and the Velocity Potential
        </h2>
        <p className="text-foreground/80">
          Leave out viscosity and spin, and fluid flow becomes a construction kit: add a few
          simple flows together and you get the flow around a cylinder, or a wing.
        </p>
      </section>

      {/* Demo 1: Flow Elements Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Fundamental Flow Elements
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the building blocks. Streamlines (blue, solid) show the flow and
          equipotentials (orange, dashed) cross them at right angles &mdash; notice that the
          source and the vortex swap the two.
        </p>
        <FlowElementsGallery />
        <DeepDive title="Irrotational Flow and the Velocity Potential" accentColor="blue">
          <p>
            Potential flow theory describes fluid motion that is both <strong>irrotational</strong> and{' '}
            <strong>inviscid</strong>. When the vorticity is everywhere zero (&omega; = &nabla; &times; <strong>v</strong> = 0),
            the velocity field can be written as the gradient of a scalar potential:
          </p>
          <div className="bg-muted/50 rounded-lg px-4 py-3 font-mono text-center text-foreground">
            <strong>v</strong> = &nabla;&phi;
          </div>
          <p>
            where &phi; is the <em>velocity potential</em>. For incompressible flow,
            conservation of mass (&nabla; &middot; <strong>v</strong> = 0) then requires
            that &phi; satisfy <strong>Laplace&apos;s equation</strong>: &nabla;&sup2;&phi; = 0.
            This is a linear equation, which means solutions can be <em>superimposed</em> &mdash;
            we can build complex flows from simple building blocks.
          </p>
          <p>
            In two dimensions, we also define the <strong>stream function</strong> &psi;, where
            the velocity components are u = &part;&psi;/&part;y and v = &minus;&part;&psi;/&part;x.
            Lines of constant &psi; are <em>streamlines</em>, and lines of constant &phi; are{' '}
            <em>equipotential lines</em>. These two families of curves are always orthogonal to each
            other, forming a beautiful mathematical structure.
          </p>
          <p>
            Every potential flow can be decomposed into a few canonical building blocks.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Superposition Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Superposition Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Place sources, sinks, and vortices on the canvas and watch the streamlines combine.
          Try a <strong>Rankine half-body</strong> (source + uniform flow) or a{' '}
          <strong>Rankine oval</strong> (source + sink + uniform flow).
        </p>
        <SuperpositionBuilder />
        <DeepDive title="Superposition" accentColor="blue">
          <p>
            Because Laplace&apos;s equation is linear, the velocity at any point is simply the
            vector sum of contributions from every element.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Cylinder Flow */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Flow Around a Cylinder
        </h2>
        <p className="text-foreground/80 mb-4">
          Add circulation and watch the yellow stagnation points (where the fluid stops) slide
          around the cylinder as lift appears &mdash; the Magnus effect that curves a spinning
          baseball.
        </p>
        <CylinderFlow />
        <DeepDive title="Flow Around a Cylinder" accentColor="blue">
          <p>
            A uniform stream plus a doublet produces flow around a circular cylinder.
            Adding circulation (a free vortex) breaks the symmetry and creates a net
            lift force &mdash; this is the <strong>Magnus effect</strong>, the same physics
            that makes a spinning baseball curve.
          </p>
        </DeepDive>
        <DeepDive title="D'Alembert's Paradox" accentColor="blue">
          <p>
            A remarkable result of potential flow theory is <strong>D&apos;Alembert&apos;s paradox</strong>:
            a body moving at constant velocity through an inviscid, irrotational fluid
            experiences <em>zero drag</em>. The pressure distribution is perfectly symmetric
            fore and aft, so the net force in the direction of motion vanishes.
          </p>
          <p>
            Of course, real fluids have viscosity. Even a tiny amount of viscosity creates
            a thin <strong>boundary layer</strong> near the surface where vorticity is generated,
            leading to pressure asymmetry and drag. Potential flow gives the correct pressure
            field far from the body and the correct lift (via the Kutta-Joukowski theorem),
            but it cannot predict drag &mdash; for that, you need to account for viscous effects
            in the boundary layer.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Joukowski Airfoil */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Joukowski Airfoil Transform
        </h2>
        <p className="text-foreground/80 mb-4">
          Shift the circle&apos;s center to reshape the cylinder into a wing: the x offset sets
          the thickness and the y offset sets the camber. Watch the lift change as you go.
        </p>
        <JoukowskiAirfoil />
        <DeepDive title="Joukowski Airfoil Transform" accentColor="blue">
          <p>
            The <strong>Joukowski transform</strong> w = z + c&sup2;/z is a conformal mapping
            that turns the simple cylinder flow into flow around a realistic airfoil shape.
            The <strong>Kutta condition</strong> fixes
            the circulation so the flow leaves the trailing edge smoothly, giving a unique
            lift coefficient for each configuration.
          </p>
        </DeepDive>
        <DeepDive title="Historical Note: From Joukowski to the Wright Brothers" accentColor="blue">
          <p>
            Nikolai Joukowski published his airfoil theory in 1910, providing the first
            rigorous mathematical explanation of how wings generate lift. His conformal mapping
            technique gave early aeronautical engineers a practical design tool &mdash; by
            adjusting the circle offset parameters, they could systematically explore airfoil
            shapes and predict their lift characteristics <em>before</em> building wind tunnel
            models.
          </p>
          <p>
            While modern computational fluid dynamics has largely superseded these analytical
            methods for detailed design, the Joukowski airfoil remains a cornerstone of
            aerospace education. It illustrates how deep mathematical ideas &mdash; complex
            analysis, conformal mappings, and the theory of analytic functions &mdash; can solve
            profoundly practical engineering problems.
          </p>
        </DeepDive>
      </section>
    </FluidsPageLayout>
  );
}
