'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ExpFlowSO2 } from '@/components/LieGroups/ExponentialMap/ExpFlowSO2';
import { ExpMapSO3 } from '@/components/LieGroups/ExponentialMap/ExpMapSO3';
import { MatrixExpStepByStep } from '@/components/LieGroups/ExponentialMap/MatrixExpStepByStep';
import { LogarithmNonSurjectivity } from '@/components/LieGroups/ExponentialMap/LogarithmNonSurjectivity';

export default function ExponentialMapPage() {
  return (
    <LieGroupsPageLayout slug="exponential-map">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From Algebra to Group
        </h2>
        <p className="text-foreground/80">
          The <strong>exponential map</strong> turns a direction at the identity into a point of the
          group: pick a velocity, flow for one unit of time, and see where you land.
        </p>
      </section>

      {/* Demo 1: Exp Flow on SO(2) */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Exponential Flow on SO(2)
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the angular velocity and watch the glowing particle flow from the tangent line onto
          the circle, wrapping around once the angle passes 2&pi;.
        </p>
        <ExpFlowSO2 />
        <DeepDive title="From Algebra to Group" accentColor="rose">
          <p>
            The <strong>exponential map</strong> is the bridge between a Lie algebra (the
            tangent space at the identity) and the Lie group itself. Given a tangent
            vector X, the exponential exp(X) &ldquo;flows&rdquo; along the group for
            unit time, producing a group element. For matrix groups, this is literally the
            matrix exponential: exp(X) = I + X + X&sup2;/2! + X&sup3;/3! + &hellip;
          </p>
        </DeepDive>
        <DeepDive title="Exponential Flow on SO(2)" accentColor="rose">
          <p>
            On SO(2), the Lie algebra is just ℝ (angular velocities). The exponential
            map sends &omega; to rotation by angle &omega;. Adjust the angular velocity
            and watch a glowing particle flow from the tangent line along the circle,
            wrapping around as the angle increases past 2&pi;.
          </p>
          <p>
            <strong>Key insight:</strong> The exponential map for SO(2) is <em>surjective</em> —
            every rotation is reachable. It wraps the real line (the algebra) around the
            circle (the group) like thread on a spool.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Exp Map on SO(3) */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Exponential Map on SO(3)
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the algebra vector and watch the family of rotations it generates traced through the
          SO(3) ball, with trails on the rotating frame.
        </p>
        <ExpMapSO3 />
        <DeepDive title="Exponential Map on SO(3)" accentColor="rose">
          <p>
            In SO(3), the Lie algebra so(3) consists of 3&times;3 skew-symmetric matrices,
            parameterized by ℝ&sup3;. Each algebra element &omega; generates a
            one-parameter subgroup: a family of rotations around the axis &omega;/|&omega;|.
            Drag the algebra vector to see the corresponding one-parameter subgroup traced
            on the SO(3) ball, with afterimage trails on the rotating frame.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Matrix Exp Step-by-Step */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Taylor Series: Building exp(X) Term by Term
        </h2>
        <p className="text-foreground/80 mb-4">
          Add terms of the series one at a time. Each term gets its own color, and the transformed
          grid closes in on the exact exponential.
        </p>
        <MatrixExpStepByStep />
        <DeepDive title="Taylor Series: Building exp(X) Term by Term" accentColor="rose">
          <p>
            The matrix exponential exp(X) = I + X + X&sup2;/2! + X&sup3;/3! + &hellip; is
            an infinite series that always converges. Watch the partial sums converge as
            terms are added: each order gets a spectral color, and the grid transformation
            approaches the exact exponential.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Logarithm & Non-Surjectivity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Logarithm and Its Limits
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to place a target rotation and see its logarithm. Move toward rotation by &pi; and
          find the glowing seam where two answers compete.
        </p>
        <LogarithmNonSurjectivity />
        <DeepDive title="The Logarithm and Its Limits" accentColor="rose">
          <p>
            Near the identity, the exponential map is a diffeomorphism — it gives a perfect
            local coordinate system. But globally it can fail to be surjective: some group
            elements may not be reachable by a single exponential. Understanding where and
            why this fails reveals deep structure in the group.
          </p>
          <p>
            The matrix logarithm is the inverse of the exponential — when it exists. Near
            the identity, log is well-defined and smooth. But near rotation by &pi;, the
            logarithm becomes multi-valued: two candidate algebra elements map to the same
            group element. Click to place a target rotation and see the logarithm computed.
            The &ldquo;fold&rdquo; near &pi; glows as a seam on the ball surface.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>exp sends Lie algebra elements (tangent vectors) to group elements.</li>
          <li>For matrix groups, exp is the power series I + X + X&sup2;/2! + &hellip;</li>
          <li>exp(tX) traces a one-parameter subgroup: the flow generated by X.</li>
          <li>exp may miss some group elements, and the logarithm can be multi-valued.</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
