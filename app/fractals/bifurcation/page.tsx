'use client';

import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BifurcationDiagram } from '@/components/Fractals/Bifurcation/BifurcationDiagram';
import { CobwebPlot } from '@/components/Fractals/Bifurcation/CobwebPlot';

export default function BifurcationPage() {
  return (
    <FractalsPageLayout slug="bifurcation">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Route to Chaos
        </h2>
        <p className="text-foreground/80">
          One equation, x<sub>n+1</sub> = r·x<sub>n</sub>(1 - x<sub>n</sub>), and one dial,
          r. Turn the dial up and a steady value splits in two, then four, then eight, until
          chaos takes over.
        </p>
      </section>

      {/* Bifurcation Diagram */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Bifurcation Diagram
        </h2>
        <p className="text-foreground/80 mb-6">
          Click anywhere to read off the period and Lyapunov exponent at that r. Use the zoom
          buttons to see the doublings close up and find the period-3 window near r = 3.83.
        </p>
        <BifurcationDiagram />
        <DeepDive title="The Route to Chaos" accentColor="teal">
          <p>
            The <strong>logistic map</strong> is perhaps the simplest equation that
            produces chaos. Starting from a population model, it reveals how order
            can give way to complete unpredictability through a process called
            <strong> period doubling</strong>.
          </p>
          <p>
            The equation is deceptively simple: x<sub>n+1</sub> = r·x<sub>n</sub>(1 - x<sub>n</sub>).
            Starting with any x between 0 and 1, we iterate. What happens depends entirely
            on the parameter <strong>r</strong>.
          </p>
          <p>
            This diagram shows all stable values of x for each value of r. Watch
            how a single stable point splits into two, then four, then eight...
            until chaos erupts.
          </p>
        </DeepDive>
        <DeepDive title="Period Doubling Cascade" accentColor="teal">
          <p>
            <strong>r &lt; 3: Stable Fixed Point.</strong> The system settles to a single value.
            No matter where you start, you always end up at the same point.
          </p>
          <p>
            <strong>3 &lt; r &lt; 3.45: Period 2.</strong> The system oscillates between two
            values. It never settles, but it&apos;s still perfectly predictable.
          </p>
          <p>
            <strong>r ≈ 3.54: Period 4, 8, 16...</strong> The period keeps doubling. The gaps
            between doublings get smaller and smaller, following the Feigenbaum constant.
          </p>
          <p>
            <strong>r &gt; 3.57: Chaos.</strong> After the infinite cascade of period doublings,
            we enter chaos. The system never repeats - but windows of order still appear!
          </p>
        </DeepDive>
        <DeepDive title="The Feigenbaum Constant" accentColor="teal">
          <p>
            Mitchell Feigenbaum discovered something remarkable: the ratio of the
            gaps between successive period-doubling points approaches a universal
            constant:
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-center text-xl">
            δ = 4.669201609...
          </div>
          <p>
            This constant appears in a vast class of systems with period-doubling
            routes to chaos - not just the logistic map. Every map with a
            quadratic maximum shares the same δ, no matter its other details.
          </p>
        </DeepDive>
        <DeepDive title="The Lyapunov Exponent" accentColor="teal">
          <p>
            How do we measure chaos? The <strong>Lyapunov exponent</strong> (λ)
            quantifies how fast nearby trajectories diverge:
          </p>
          <p>
            <strong>λ &lt; 0: Stable.</strong> Nearby points converge. Small errors shrink. The
            system is predictable.
          </p>
          <p>
            <strong>λ &gt; 0: Chaotic.</strong> Nearby points diverge exponentially. Small errors
            grow. Prediction becomes impossible over time.
          </p>
        </DeepDive>
        <DeepDive title="Windows of Order in Chaos" accentColor="teal">
          <p>
            Look carefully at the bifurcation diagram around r = 3.83. You&apos;ll
            see a window where order suddenly returns - a period-3 cycle appears
            in the midst of chaos! These &quot;periodic windows&quot; are everywhere,
            infinitely many of them, creating a fractal structure within the chaos.
          </p>
          <p>
            The period-3 window is special: mathematicians Tien-Yien Li and James
            Yorke proved that &quot;Period 3 implies chaos&quot; - if a system has a period-3 orbit,
            it must also have orbits of every other period, and chaotic behavior.
          </p>
        </DeepDive>
      </section>

      {/* Cobweb Plot */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Cobweb Plot: Visualizing Iteration
        </h2>
        <p className="text-foreground/80 mb-6">
          Set r and a starting point x₀, then press Animate. Each step goes up to the parabola, across to
          the diagonal, and repeats: watch the web close in on a point, a cycle, or never settle.
        </p>
        <CobwebPlot />
        <DeepDive title="Cobweb Plot: Visualizing Iteration" accentColor="teal">
          <p>
            The cobweb plot shows exactly how iteration works. Starting at x₀ on
            the x-axis, go up to the parabola (apply f), then across to the
            diagonal (copy the y-value to x), and repeat.
          </p>
        </DeepDive>
      </section>
    </FractalsPageLayout>
  );
}
