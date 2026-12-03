'use client';

import { PAdicNumbersPageLayout } from '@/components/PAdicNumbers/PAdicNumbersPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { OstrowskisTheorem } from '@/components/PAdicNumbers/ThePAdicUniverse/OstrowskisTheorem';
import { PAdicFractalDynamics } from '@/components/PAdicNumbers/ThePAdicUniverse/PAdicFractalDynamics';
import { LocalGlobalPrinciple } from '@/components/PAdicNumbers/ThePAdicUniverse/LocalGlobalPrinciple';

export default function ThePAdicUniversePage() {
  return (
    <PAdicNumbersPageLayout slug="the-p-adic-universe">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The p-adic Universe
        </h2>
        <p className="text-foreground/80">
          The real numbers and the p-adic numbers are the <em>only</em> ways to complete the
          rationals. Together they form an atlas, and checking a question at every prime can
          answer it for Q.
        </p>
      </section>

      {/* Demo 1: Ostrowski's Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Ostrowski&apos;s Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Click each completion of Q to see its properties, then enter a nonzero rational and
          check that its absolute values at every place multiply to exactly 1.
        </p>
        <OstrowskisTheorem />
        <DeepDive title="The p-adic Universe" accentColor="amber">
          <p>
            We have spent six lessons building up the p-adic numbers from scratch: their
            digit expansions, their strange absolute value, their ultrametric geometry, their
            arithmetic, their convergence behavior, and how Hensel&apos;s lemma lets us
            lift solutions from finite to infinite precision. Now it is time to step back and
            see the grand picture.
          </p>
          <p>
            <strong>Ostrowski&apos;s theorem</strong> delivers a stunning conclusion: the
            real numbers and the p-adic numbers (one for each prime p) are the <em>only</em>{' '}
            ways to complete the rational numbers. There is no other option. Together,
            the real completion and all the p-adic completions form a complete atlas of the
            rationals -- every piece of information about a rational number is captured
            somewhere in this family of completions.
          </p>
          <p>
            This insight gives rise to one of the deepest themes in number theory: the{' '}
            <strong>local-global principle</strong>. If you want to understand whether an
            equation has rational solutions, study it &quot;locally&quot; at each prime (and
            at infinity, meaning in the reals). If every local world says yes, often the global
            answer is yes too. This philosophy pervades modern algebraic number theory,
            arithmetic geometry, and the Langlands program.
          </p>
        </DeepDive>
        <DeepDive title="Ostrowski&apos;s Theorem" accentColor="amber">
          <p>
            Every nontrivial absolute value on the rational numbers is equivalent to either the
            standard real absolute value or to a p-adic absolute value for some prime p. This
            means the completions of Q form a family indexed by the primes together with a
            single &quot;infinite place&quot; for the reals. Click on each completion below to
            see its properties, and verify the product formula that ties them all together.
          </p>
          <p>
            <strong>Key insight:</strong> The product formula |q|<sub>&#8734;</sub> &middot; &prod;<sub>p</sub> |q|<sub>p</sub> = 1
            is not a coincidence -- it is a deep reflection of the fact that a rational number
            is completely determined by its behavior at every prime and at infinity. Information
            is conserved: what the real absolute value sees as &quot;large,&quot; the p-adic
            absolute values must compensate for.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: p-adic Fractal Dynamics */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          p-adic Fractal Dynamics
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a prime and adjust c to iterate z &rarr; z&sup2; + c over the p-adic integers.
          Each leaf of the tree is colored by how its orbit behaves.
        </p>
        <PAdicFractalDynamics />
        <DeepDive title="p-adic Fractal Dynamics" accentColor="amber">
          <p>
            In the complex numbers, iterating z &rarr; z&sup2; + c produces the famous
            Mandelbrot set and Julia sets -- fractals in the plane. We can run the same
            iteration in the p-adic world, but since p-adic space is a tree rather than a
            plane, the &quot;fractal&quot; takes the form of a colored tree. Each leaf
            represents a residue class, colored by how the orbit behaves under iteration.
          </p>
          <p>
            <strong>Key insight:</strong> p-adic dynamics is actively studied in number
            theory and mathematical physics. The tree structure of the p-adic integers
            means that dynamical behavior is organized hierarchically: if two starting
            points share many initial p-adic digits, their orbits stay close together
            (at least initially), reflecting the ultrametric topology.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Local-Global Principle */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Local-Global Principle
        </h2>
        <p className="text-foreground/80 mb-4">
          Enter coefficients for a quadratic form, or pick a preset, and watch it get checked in
          the reals and in each Q<sub>p</sub>. A single failing place rules out a rational
          solution.
        </p>
        <LocalGlobalPrinciple />
        <DeepDive title="The Local-Global Principle" accentColor="amber">
          <p>
            The Hasse-Minkowski theorem states that a quadratic form (like ax&sup2; + by&sup2; = c)
            has a rational solution if and only if it has a solution in every completion of Q:
            in the reals and in Q<sub>p</sub> for every prime p. This is the local-global
            principle in action -- checking infinitely many &quot;local&quot; conditions
            determines the &quot;global&quot; answer over Q.
          </p>
          <p>
            <strong>Key insight:</strong> The local-global principle does not hold for
            all equations -- it can fail for cubic curves and higher-degree forms. When
            it fails, the obstruction is often measured by the <em>Tate-Shafarevich
            group</em>, one of the most mysterious objects in arithmetic geometry. But for
            quadratic forms, the Hasse-Minkowski theorem guarantees a perfect
            correspondence between local and global solvability.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Ostrowski&apos;s theorem</strong> -- the real and p-adic absolute values are
            the only ones on Q
          </li>
          <li>
            <strong>The product formula</strong> -- a nonzero rational&apos;s absolute values
            multiply to 1
          </li>
          <li>
            <strong>p-adic dynamics</strong> -- iterating maps on the p-adic integers makes
            tree-shaped fractals
          </li>
          <li>
            <strong>The local-global principle</strong> -- local solutions everywhere can decide
            global ones
          </li>
        </ul>
      </section>
    </PAdicNumbersPageLayout>
  );
}
