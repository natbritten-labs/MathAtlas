'use client';

import { OptimizationPageLayout } from '@/components/Optimization/OptimizationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ConvexSetTesterDemo } from '@/components/Optimization/ConvexSetTesterDemo';
import { ConvexFunctionDemo } from '@/components/Optimization/ConvexFunctionDemo';
import { JensensInequalityDemo } from '@/components/Optimization/JensensInequalityDemo';

export default function ConvexSetsPage() {
  return (
    <OptimizationPageLayout slug="convex-sets">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Convex Sets and Functions</h2>
        <p className="text-foreground/80 mb-4">A shape is convex if you can never step outside it by walking straight from one of its points to another. That simple idea decides which optimization problems are easy.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Convex Set Tester</h2>
        <p className="text-foreground/80 mb-4">Pick a shape and press Test Again to draw random segments between interior points. On the star or L-shape, watch for segments that escape.</p>
        <ConvexSetTesterDemo />
        <DeepDive title="Convex Set Tester" accentColor="indigo">
          <p>
          <strong>Convexity</strong> is the single most important structural property in
          optimization. A set is convex if the line segment between any two points in the set
          stays entirely inside. A function is convex if the chord between any two points on
          its graph lies above the graph. These simple definitions have profound consequences:
          convex optimization problems have no local minima traps.
          </p>
          <p>Test whether various 2D shapes are convex by sampling random line segments. A circle and a square are convex. A star and an L-shape are not -- some line segments escape.</p>
          <p><strong>Key insight:</strong> The intersection of any collection of convex sets is convex. This is why feasible regions of linear programs (intersections of half-planes) are always convex.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Convex Function Explorer</h2>
        <p className="text-foreground/80 mb-4">Pick a function and move the a and b sliders. If the chord always stays above the graph, the function is convex.</p>
        <ConvexFunctionDemo />
        <DeepDive title="Convex Function Explorer" accentColor="indigo">
          <p>A function is convex if the chord between any two points lies above the graph. Equivalently, f&apos;&apos;(x) &ge; 0 everywhere. Drag the sample points to verify convexity visually.</p>
          <p><strong>Key insight:</strong> For differentiable functions, convexity means the tangent line always lies below the graph. For twice-differentiable functions, convexity is equivalent to a non-negative second derivative.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Jensen&apos;s Inequality</h2>
        <p className="text-foreground/80 mb-4">Pick a function, then move the points x<sub>1</sub>&ndash;x<sub>3</sub> and the weights. Compare f of the average with the average of f, and watch the gap flip for the concave functions.</p>
        <JensensInequalityDemo />
        <DeepDive title="Jensen&apos;s Inequality" accentColor="indigo">
          <p><strong>Jensen&apos;s inequality</strong> says that for a convex function f, f(E[X]) &le; E[f(X)]. The function of the average is at most the average of the function. Drag the points and weights to see the gap.</p>
          <p><strong>Key insight:</strong> Jensen&apos;s inequality underlies many results in information theory, statistics, and finance. It explains why diversification reduces risk and why the AM-GM inequality holds.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Convex sets contain all line segments between their points; intersections of convex sets are convex.</li>
          <li>Convex functions have chords above the graph; equivalently, f&apos;&apos; &ge; 0.</li>
          <li>Jensen&apos;s inequality: f(E[X]) &le; E[f(X)] for convex f; for strictly convex f, equality holds iff X is constant.</li>
        </ul>
      </section>
    </OptimizationPageLayout>
  );
}
