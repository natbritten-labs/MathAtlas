'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { NoethersTheorem } from '@/components/LieGroups/SymmetryPhysics/NoethersTheorem';
import { U1GaugeSymmetry } from '@/components/LieGroups/SymmetryPhysics/U1GaugeSymmetry';
import { StandardModelSymmetry } from '@/components/LieGroups/SymmetryPhysics/StandardModelSymmetry';
import { FiberBundleVisualizer } from '@/components/LieGroups/SymmetryPhysics/FiberBundleVisualizer';

export default function SymmetryPhysicsPage() {
  return (
    <LieGroupsPageLayout slug="symmetry-physics">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Symmetry as the Language of Physics
        </h2>
        <p className="text-foreground/80">
          Every conservation law in physics comes from a symmetry, and every fundamental force comes
          from a Lie group. Toggle symmetries and watch what stays constant.
        </p>
      </section>

      {/* Demo 1: Noether's Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Noether&apos;s Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle symmetries on and off for a particle in a potential. With rotational symmetry, the
          angular momentum meter stays steady; break it and the meter fluctuates.
        </p>
        <NoethersTheorem />
        <DeepDive title="Symmetry as the Language of Physics" accentColor="rose">
          <p>
            <strong>Noether&apos;s theorem</strong> reveals the deep connection between
            symmetries and conservation laws: every continuous symmetry of a physical system
            corresponds to a conserved quantity. Rotational symmetry gives conservation of
            angular momentum, translational symmetry gives conservation of momentum, and
            time-translation symmetry gives conservation of energy.
          </p>
        </DeepDive>
        <DeepDive title="Noether&apos;s Theorem" accentColor="rose">
          <p>
            A particle moves in a potential field. Toggle symmetries on and off to see
            how conservation laws are affected. When rotational symmetry is present,
            angular momentum remains constant — the &ldquo;charge meter&rdquo; stays
            steady. Break the symmetry, and the conserved quantity fluctuates. This
            one-to-one correspondence between symmetries and conservation laws is one
            of the deepest results in theoretical physics.
          </p>
          <p>
            <strong>Key insight:</strong> Noether&apos;s theorem works in both directions:
            given a symmetry you can construct the conserved charge, and given a conserved
            charge you can reconstruct the symmetry. The Lie algebra structure determines
            the Poisson bracket of charges.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: U(1) Gauge Symmetry */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          U(1) Gauge Symmetry
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the local phase of the wavefunction and watch the gauge field compensate, so that
          |&psi;|&sup2; stays the same.
        </p>
        <U1GaugeSymmetry />
        <DeepDive title="U(1) Gauge Symmetry" accentColor="rose">
          <p>
            A quantum wavefunction &psi;(x) is a section of a U(1) bundle over spacetime.
            <em>Global</em> phase symmetry (&psi; &rarr; e&#x2071;&theta;&psi;) is trivial,
            but <em>local</em> gauge symmetry (&psi; &rarr; e&#x2071;&theta;(x)&psi;)
            requires introducing a gauge field A&mu; (the electromagnetic potential) to
            keep the physics invariant. Adjust the local phase and see how the gauge field
            compensates to preserve |&psi;|&sup2;.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Standard Model Symmetry */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Standard Model: SU(3) &times; SU(2) &times; U(1)
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any particle to see its quantum numbers. Then move the symmetry-breaking slider to
          watch the Higgs mechanism reduce SU(2) &times; U(1) to electromagnetism.
        </p>
        <StandardModelSymmetry />
        <DeepDive title="The Standard Model: SU(3) &times; SU(2) &times; U(1)" accentColor="rose">
          <p>
            The <strong>Standard Model</strong> of particle physics is built on the gauge
            symmetry group SU(3) &times; SU(2) &times; U(1). The Higgs mechanism breaks
            SU(2) &times; U(1) down to U(1)&#x2091;&#x2098;, giving mass to the W and Z
            bosons. Every force in nature corresponds to a Lie group acting as a gauge
            symmetry.
          </p>
          <p>
            The Standard Model organizes all known particles by their representations
            under three gauge groups: SU(3) for the strong force (color), SU(2) for the
            weak force (isospin), and U(1) for hypercharge. Click any particle to see
            its quantum numbers. The &ldquo;symmetry breaking&rdquo; slider shows how the
            Higgs mechanism breaks SU(2) &times; U(1) down to electromagnetic U(1).
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Fiber Bundle Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Fiber Bundles and Connections
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch parallel transport carry the phase along the base, circle by circle. Raise the
          curvature F and the phase comes back rotated: that net turn is the holonomy.
        </p>
        <FiberBundleVisualizer />
        <DeepDive title="Fiber Bundles and Connections" accentColor="rose">
          <p>
            Gauge theory is the physics of connections on principal bundles. A U(1) bundle
            over a 2D base space looks like circles sitting over each point. Draw curves on
            the base and watch <em>parallel transport</em> carry the phase around the loop.
            If the connection has curvature (= electromagnetic field), the transported phase
            picks up a <em>holonomy</em> — a net rotation that depends on the enclosed
            flux. This connects directly to the differential geometry module.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Each continuous symmetry gives a conserved quantity (Noether).</li>
          <li>Local phase invariance forces a gauge field: a connection on a fiber bundle.</li>
          <li>The Standard Model is an SU(3) &times; SU(2) &times; U(1) gauge theory, broken by the Higgs.</li>
          <li>Parallel transport around a loop picks up holonomy; curvature is field strength.</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
