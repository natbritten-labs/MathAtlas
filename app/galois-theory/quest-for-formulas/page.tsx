'use client';

import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RootFinderTimeline } from '@/components/GaloisTheory/QuestForFormulas/RootFinderTimeline';
import { CubicSolverStepper } from '@/components/GaloisTheory/QuestForFormulas/CubicSolverStepper';
import { QuarticResolventDemo } from '@/components/GaloisTheory/QuestForFormulas/QuarticResolventDemo';

export default function QuestForFormulasPage() {
  return (
    <GaloisTheoryPageLayout slug="quest-for-formulas">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Quest for Formulas
        </h2>
        <p className="text-foreground/80">
          For four thousand years, people hunted for formulas that solve polynomial equations. They
          found them for degrees 2, 3, and 4, then hit a wall at degree 5. Here is how the story
          unfolds.
        </p>
      </section>

      {/* Demo 1: Timeline */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Historical Timeline
        </h2>
        <p className="text-foreground/80 mb-4">
          Click each era to see its solution method and watch the roots appear on the complex plane.
          Notice how the formulas grow more tangled with each degree, until degree five has none at
          all.
        </p>
        <RootFinderTimeline />
        <DeepDive title="Historical Timeline" accentColor="purple">
          <p>
          For over four thousand years, mathematicians sought formulas to solve polynomial equations.
          The Babylonians mastered the quadratic. Renaissance Italians cracked the cubic and quartic
          in dramatic duels of wits. Then in 1824, Abel proved something stunning: <strong>no general
          formula can exist for degree five and beyond</strong>. Galois explained exactly why --
          launching an entirely new branch of mathematics.
          </p>
          <p>
          Click each era to see the solution method and watch roots appear on the complex plane.
          Notice how the complexity of the formula grows with each degree — until it becomes impossible.
          </p>
          <p>
            <strong>Key insight:</strong> Each formula involves one more layer of nested radicals:
            the quadratic uses square roots, the cubic adds cube roots, the quartic nests square roots
            inside cube roots. Galois theory reveals that this nesting corresponds to a chain of
            normal subgroups — and for degree 5, no such chain exists.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Cubic Solver */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cardano&apos;s Cubic Method
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a cubic and press Next Step to walk through Cardano&apos;s 1545 method. Watch for the
          resolvent quadratic, where the cubic turns into a quadratic in disguise.
        </p>
        <CubicSolverStepper />
        <DeepDive title="Cardano&apos;s Cubic Method" accentColor="purple">
          <p>
          Step through Cardano&apos;s 1545 method for solving cubic equations. The key idea: eliminate
          the x&sup2; term by a substitution (depressing the cubic), then use a clever factoring
          trick that reduces the problem to a quadratic in disguise.
          </p>
          <p>
            <strong>Key insight:</strong> The &quot;resolvent quadratic&quot; in step 6 is the heart of
            Cardano&apos;s method. It turns a cubic problem into a quadratic one, at the cost of
            needing cube roots. This idea of reducing to a simpler equation via a &quot;resolvent&quot;
            is exactly what Ferrari does for the quartic — and what fails for the quintic.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Quartic Resolvent */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Ferrari&apos;s Quartic and Its Resolvent
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a quartic and compare its roots (left) with the roots of its resolvent cubic (right).
          Solving that cubic is what splits the quartic into two quadratics.
        </p>
        <QuarticResolventDemo />
        <DeepDive title="Ferrari&apos;s Quartic and Its Resolvent" accentColor="purple">
          <p>
          Ferrari&apos;s method reduces a quartic to a &quot;resolvent cubic.&quot; Solving the cubic
          gives a value that factors the quartic into two quadratics. See the quartic roots (left)
          and their resolvent cubic roots (right) side by side.
          </p>
          <p>
            <strong>Key insight:</strong> Degree 4 is the last where this &quot;resolvent&quot; strategy
            works. The quartic&apos;s Galois group S<sub>4</sub> has a composition series with abelian (cyclic)
            quotients: S<sub>4</sub> &gt; A<sub>4</sub> &gt; V<sub>4</sub> &gt; Z<sub>2</sub> &gt; 1. Each step corresponds to one radical extraction.
            For degree 5, the group A<sub>5</sub> is simple and non-abelian, blocking this decomposition entirely.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Degree 2</strong> — the quadratic formula, known since Babylon, needs only square roots</li>
          <li><strong>Degree 3</strong> — Cardano&apos;s formula (~1540) nests square roots inside cube roots</li>
          <li><strong>Degree 4</strong> — Ferrari reduces the quartic to a resolvent cubic</li>
          <li><strong>Degree 5+</strong> — no general formula by radicals (Abel-Ruffini); Galois explains why</li>
        </ul>
      </section>
    </GaloisTheoryPageLayout>
  );
}
