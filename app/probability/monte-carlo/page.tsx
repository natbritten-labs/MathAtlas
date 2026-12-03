'use client';

import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { EstimatePiDemo } from '@/components/Probability/MonteCarlo/EstimatePiDemo';
import { MonteCarloIntegrationDemo } from '@/components/Probability/MonteCarlo/MonteCarloIntegrationDemo';
import { BuffonsNeedleDemo } from '@/components/Probability/MonteCarlo/BuffonsNeedleDemo';

export default function MonteCarloPage() {
  return (
    <ProbabilityPageLayout slug="monte-carlo">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Monte Carlo Methods
        </h2>
        <p className="text-foreground/80">
          Throw enough random darts and you can measure almost anything &mdash; even &pi;. Monte
          Carlo methods turn randomness into answers.
        </p>
      </section>

      {/* Demo 1: Estimate Pi */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Estimating Pi with Random Points
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Start to scatter random points in the square. Four times the fraction landing inside
          the circle estimates &pi;; watch it creep toward 3.14159.
        </p>
        <EstimatePiDemo />
        <DeepDive title="Estimating Pi with Random Points" accentColor="amber">
          <p>
            Monte Carlo methods use <strong>random sampling</strong> to solve problems that
            might be deterministic in principle but intractable in practice. The core idea
            is simple: generate many random samples, use them to compute some quantity of
            interest, and rely on the law of large numbers to guarantee convergence to the
            true answer as the number of samples grows.
          </p>
          <p>
            Named after the Monte Carlo Casino in Monaco, these methods were formalized
            during the Manhattan Project by Stanislaw Ulam and John von Neumann. Today they
            are indispensable in physics, finance, machine learning, and computational
            biology. In this lesson, you will estimate pi two different ways and explore
            how Monte Carlo integration approximates definite integrals.
          </p>
          <p>
            Inscribe a circle of radius 1 inside a 2x2 square. The ratio of the
            circle&apos;s area (<strong>&pi;</strong>) to the square&apos;s area (4) equals
            &pi;/4. By generating uniform random points in the square and counting how many
            fall inside the circle, we estimate this ratio -- and hence &pi; itself. Press
            Start and watch the estimate converge.
          </p>
          <p>
            <strong>Key insight:</strong> The estimate converges at a rate of
            O(1/&radic;N) -- to halve the error, you need four times as many samples.
            This slow convergence is a fundamental limitation of basic Monte Carlo, but
            the method works in any number of dimensions where traditional numerical
            integration becomes impractical.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Monte Carlo Integration */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Monte Carlo Integration
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a function and throw darts into its bounding box. The fraction below the curve
          estimates the area; the chart on the right tracks the error against 1/&radic;N.
        </p>
        <MonteCarloIntegrationDemo />
        <DeepDive title="Monte Carlo Integration" accentColor="amber">
          <p>
            To estimate <strong>&int; f(x) dx</strong>, enclose the function in a bounding
            box and throw random darts. The fraction landing below the curve, multiplied by
            the box area, approximates the integral. Try different functions and observe how
            the error decreases with more samples. The convergence chart on the right
            compares actual error against the theoretical 1/&radic;N rate.
          </p>
          <p>
            <strong>Key insight:</strong> Unlike deterministic quadrature rules (trapezoid,
            Simpson&apos;s), Monte Carlo integration does not suffer from the curse of
            dimensionality. Its convergence rate of O(1/&radic;N) is independent of the
            number of dimensions, making it the method of choice for high-dimensional
            integrals in physics and finance.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Buffon's Needle */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Buffon&apos;s Needle
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the needle-to-spacing ratio and drop needles onto the lined floor. Crossings show
          in amber, and their rate gives another estimate of &pi;.
        </p>
        <BuffonsNeedleDemo />
        <DeepDive title="Buffon's Needle" accentColor="amber">
          <p>
            One of the oldest problems in geometric probability: drop a needle of
            length <em>L</em> onto a floor with parallel lines spaced <em>t</em> apart.
            The probability of the needle crossing a line
            is <strong>P = 2L / (&pi;t)</strong>. Rearranging gives an estimate of &pi;.
            Adjust the needle-to-spacing ratio and watch needles accumulate. Crossing
            needles are highlighted in amber.
          </p>
          <p>
            <strong>Key insight:</strong> Buffon&apos;s Needle (1777) was one of the
            first connections between probability and geometry. The crossing probability
            depends on &pi; because it involves the projection of a randomly oriented
            line segment -- an inherently circular (angular) calculation. When
            L/t = 1, the crossing probability is exactly 2/&pi; &asymp; 0.6366.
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
            <strong>Random sampling</strong> -- turn a hard calculation into an average over random
            samples.
          </li>
          <li>
            <strong>Convergence rate</strong> -- error falls as 1/&radic;N in any number of
            dimensions.
          </li>
          <li>
            <strong>Dimensional advantage</strong> -- grid methods blow up exponentially in high
            dimensions; Monte Carlo does not.
          </li>
          <li>
            <strong>Geometric probability</strong> -- Buffon&apos;s Needle finds &pi; with random
            drops.
          </li>
        </ul>
      </section>
    </ProbabilityPageLayout>
  );
}
