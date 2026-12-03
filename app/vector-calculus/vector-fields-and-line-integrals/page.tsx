import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { VectorCalculusPageLayout } from '@/components/Calculus/Vector/VectorCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FieldFlow } from '@/components/Calculus/Vector/VectorFields/FieldFlow';
import { WorkAlongAPath } from '@/components/Calculus/Vector/VectorFields/WorkAlongAPath';
import { ConservativeFields } from '@/components/Calculus/Vector/VectorFields/ConservativeFields';

export const metadata: Metadata = {
  title: 'Vector Fields and Line Integrals | Vector Calculus | MathAtlas',
  description:
    'Interactive vector fields: watch particles and dye flow, measure the work a field does along a path, and see why gradient fields are path independent while the vortex is not.',
};

export default function VectorFieldsPage() {
  return (
    <VectorCalculusPageLayout slug="vector-fields-and-line-integrals">
      <PageHeader title="Vector Fields and Line Integrals" theme="purple">
        <p>
          Wind, water currents, gravity and electric force all attach an arrow to every point of space. A vector field
          is that collection of arrows. Release particles and they trace the flow; send an object along a path and the
          field helps or hinders it at every step, and adding up that help gives the work done, a line integral. For
          some fields the route makes no difference at all.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Field in Motion"
          theme="purple"
          description={
            <p>
              Choose a field, or type your own P and Q, and watch the particles flow. Click to drop a blob of dye, or
              switch the click to trace streamlines. Colour the background by divergence or curl to see where the flow
              spreads out and where it swirls.
            </p>
          }
        />
        <FieldFlow />
        <DeepDive title="Vector Fields, Flow Lines and Two Derivatives" accentColor="purple">
          <p>
            A vector field in the plane assigns to each point (x, y) a vector F(x, y) = (P(x, y), Q(x, y)). Read as a
            velocity, it moves particles: a flow line or streamline is a curve r(t) with r′(t) = F(r(t)) at every
            moment, a system of two differential equations. Through every point where F is smooth and nonzero there
            is exactly one, and streamlines never cross. Points where F = 0 are equilibria, like the centre of the
            rotation or the middle of the saddle.
          </p>
          <p>Two combinations of the partial derivatives describe the flow near a point:</p>
          <p className="text-center font-mono">div F = ∂P/∂x + ∂Q/∂y, curl F = ∂Q/∂x − ∂P/∂y</p>
          <p>
            The divergence is the rate at which a tiny patch of fluid expands (positive at a source, negative at a
            sink), and the scalar curl is twice the rate at which it spins. The river field comes from a stream
            function ψ as F = (∂ψ/∂y, −∂ψ/∂x), which makes its divergence exactly zero: incompressible flow. The
            gradient of a hill has zero curl, and the pendulum’s phase plane has zero divergence, the planar case of
            Liouville’s theorem that Hamiltonian flows preserve area. These two derivatives are what{' '}
            <Link href="/vector-calculus/greens-theorem" className="text-purple-600 dark:text-purple-400 hover:underline">Green’s theorem</Link> is built from.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Work Along a Path"
          theme="purple"
          description={
            <p>
              Drag the four control points to shape the path, or choose a segment, circle or spiral, and play the bead.
              Green stretches are where the field pushes the bead along, red where it pushes back. The strip below adds
              it all up; reverse the direction and watch every sign flip.
            </p>
          }
        />
        <WorkAlongAPath />
        <DeepDive title="The Line Integral of a Vector Field" accentColor="purple">
          <p>
            Moving a small step dr through a force F does work F · dr: only the component of F along the motion
            counts. Writing dr = T ds, with T the unit tangent and ds a small piece of arc length, and adding up along
            the curve C gives
          </p>
          <p className="text-center font-mono">W = ∫<sub>C</sub> F · dr = ∫<sub>C</sub> F · T ds = ∫ₐᵇ F(r(t)) · r′(t) dt = ∫<sub>C</sub> P dx + Q dy</p>
          <p>
            The last form is how it is computed: parametrise C by r(t) for a ≤ t ≤ b, substitute, and do an ordinary
            integral in t. The answer does not depend on the parametrisation, only on the curve and its direction; going
            backwards replaces T by −T and flips the sign. For a closed curve one writes ∮.
          </p>
          <p>
            For the rotation field F = (−y, x) round a circle of radius R, F is always tangent with length R, so the
            work is R times the circumference: 2πR², twice the area enclosed. That is no coincidence, and it is the
            seed of Green’s theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When the Path Does Not Matter"
          theme="purple"
          description={
            <p>
              Drag the two paths into any shapes you like. For a gradient field their works stay equal to φ(B) − φ(A).
              Then try the rotation, where they differ, and the vortex, where they agree until the paths straddle the
              origin.
            </p>
          }
        />
        <ConservativeFields />
        <DeepDive title="Conservative Fields and the Vortex" accentColor="purple">
          <p>
            If F = ∇φ for some function φ, the chain rule gives d/dt φ(r(t)) = ∇φ · r′(t), and integrating along the path
            proves the fundamental theorem for line integrals:
          </p>
          <p className="text-center font-mono">∫<sub>C</sub> ∇φ · dr = φ(B) − φ(A)</p>
          <p>
            So the work depends only on the endpoints, and is zero round every closed loop. Such fields are called
            conservative, because a particle moving under a conservative force conserves kinetic plus potential energy;
            physics usually writes the force as −∇U with U the potential energy. George Green coined the term
            “potential function” in his essay of 1828.
          </p>
          <p>
            To test for a potential, note that mixed partial derivatives agree: if P = φ<sub>x</sub> and Q = φ<sub>y</sub> then
            ∂Q/∂x = ∂P/∂y, so a conservative field has zero curl. The converse holds on a simply connected region,
            one with no holes, and fails otherwise. The vortex F = (−y, x)/(x² + y²) has zero curl everywhere except the
            origin, where it is not defined. Near any point away from the origin it is the gradient of the polar angle
            θ, but θ cannot be defined continuously all the way round: going once round the origin it increases by 2π.
            That is exactly the work round any loop that encircles the origin once, however large or small, and it
            is why the vortex has no global potential. The domain has a hole, and the integral detects it. The same
            idea, counting how often a loop winds round a point, underlies Cauchy’s integral formula in complex
            analysis.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A vector field puts an arrow at every point; its streamlines are the paths of particles that follow it.</li>
          <li>
            The line integral ∫<sub>C</sub> F · dr = ∫ F · T ds adds up the component of F along the path: the work done. It flips
            sign when the direction is reversed.
          </li>
          <li>For a gradient field, ∫<sub>C</sub> ∇φ · dr = φ(B) − φ(A): the path does not matter, and loops give zero.</li>
          <li>
            Zero curl implies a potential only on a region without holes: the vortex has zero curl, but a loop round the
            origin picks up 2π.
          </li>
        </ul>
      </SummaryCard>
    </VectorCalculusPageLayout>
  );
}
