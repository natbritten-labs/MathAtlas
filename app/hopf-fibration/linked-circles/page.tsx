'use client';

import { HopfFibrationPageLayout } from '@/components/HopfFibration/HopfFibrationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LinkedCirclesDemo } from '@/components/HopfFibration/LinkedCirclesDemo';
import { FiberAnimator } from '@/components/HopfFibration/FiberAnimator';

export default function LinkedCirclesPage() {
  return (
    <HopfFibrationPageLayout slug="linked-circles">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Every Pair Is Linked
        </h2>
        <p className="text-foreground/80">
          Pick any two Hopf fibers and they pass through each other exactly once, like links
          in a chain. No amount of pushing or bending pulls them apart.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Linking Demo
        </h2>
        <p className="text-foreground/80 mb-4">
          Fiber A stays fixed at the equator. Drag the slider to move Fiber B around it and
          watch the linking number: it stays at ±1 wherever B goes.
        </p>
        <LinkedCirclesDemo />
        <DeepDive title="Every Pair Is Linked" accentColor="purple">
          <p>
            Here is one of the most remarkable properties of the Hopf fibration:
          <strong> any two distinct fibers are linked exactly once</strong>. No matter
            which two points you choose on S², the corresponding circles in R³ will pass
            through each other like links in a chain.
          </p>
          <p>
            This linking is a <em>topological invariant</em> — you cannot unlink two
            Hopf fibers by any continuous deformation. It reflects the fact that the
            Hopf map generates the group π₃(S²) ≅ Z, meaning S³ wraps around S² in
            a fundamentally non-trivial way.
          </p>
          <p>
            Fiber A is fixed at the equator (φ=0). Drag the slider to move Fiber B
            around the equator. No matter where you place B, the linking number
            remains ±1. The Gauss linking integral confirms this numerically.
          </p>
          <p>
            <strong>Key insight:</strong> The linking number is computed using the
            Gauss linking integral, a classical formula from knot theory. For Hopf
            fibers, this integral always evaluates to ±1.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Does This Matter?
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch a fiber sweep around the equator, leaving ghost trails. Every one of these
          circles links every other, which is the fact that changed topology.
        </p>
        <FiberAnimator />
        <DeepDive title="Why Does This Matter?" accentColor="purple">
          <p>
            The linking of Hopf fibers was the first demonstration that the third
            homotopy group of S² is non-trivial: π₃(S²) ≅ Z. Before Hopf&apos;s discovery
            in 1931, mathematicians expected that higher homotopy groups of spheres
            would all be trivial — after all, πₙ(Sⁿ) ≅ Z but π₂(S³) = 0.
          </p>
          <p>
            Hopf showed that the situation is far richer: there are non-trivial maps
            from higher-dimensional spheres to lower-dimensional ones. This opened up
            the vast field of <strong>homotopy theory</strong>, which remains one of
            the most active areas of modern mathematics.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Linking number = ±1</strong> — Every pair of distinct Hopf fibers is linked exactly once</li>
          <li><strong>Topological invariant</strong> — The linking cannot be undone by continuous deformation</li>
          <li><strong>π₃(S²) ≅ Z</strong> — The Hopf fibration generates this homotopy group, proving it non-trivial</li>
        </ul>
      </section>
    </HopfFibrationPageLayout>
  );
}
