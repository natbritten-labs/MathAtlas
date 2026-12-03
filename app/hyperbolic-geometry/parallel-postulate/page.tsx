'use client';

import { HyperbolicGeometryPageLayout } from '@/components/HyperbolicGeometry/HyperbolicGeometryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ParallelPostulateExplorer } from '@/components/HyperbolicGeometry/ParallelPostulate/ParallelPostulateExplorer';
import { TriangleAngleSumDemo } from '@/components/HyperbolicGeometry/ParallelPostulate/TriangleAngleSumDemo';
import { AngleOfParallelismVisualizer } from '@/components/HyperbolicGeometry/ParallelPostulate/AngleOfParallelismVisualizer';
import { CurvatureSpectrumMorpher } from '@/components/HyperbolicGeometry/ParallelPostulate/CurvatureSpectrumMorpher';

export default function ParallelPostulatePage() {
  return (
    <HyperbolicGeometryPageLayout slug="parallel-postulate">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Breaking Euclid&apos;s Fifth Postulate
        </h2>
        <p className="text-foreground/80 mb-4">
          Euclid said a point off a line has exactly one parallel through it. Deny
          that, and you get a whole new geometry with <em>infinitely many</em>.
        </p>
      </section>

      {/* Demo 1: Parallel Postulate Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Euclidean vs. Hyperbolic Parallels
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch to hyperbolic mode and drag the curvature slider toward K = -1.
          Watch more and more lines through P miss line L entirely.
        </p>
        <ParallelPostulateExplorer />
        <DeepDive title="Breaking Euclid&apos;s Fifth Postulate" accentColor="indigo">
          <p>
            For over two thousand years, mathematicians tried to prove Euclid&apos;s
            parallel postulate from his other axioms. The postulate states that through
            a point not on a given line, there is <em>exactly one</em> line parallel to
            the given line. In the early 19th century, Bolyai, Lobachevsky, and Gauss
            independently discovered that denying this postulate leads not to contradiction,
            but to an entirely consistent <strong>hyperbolic geometry</strong>.
          </p>
          <p>
            In hyperbolic space, through a point not on a line, there are <em>infinitely
            many</em> lines that never intersect the given line. This single change
            cascades through all of geometry: triangles have angle sums less than 180&deg;,
            circles grow exponentially, and the space itself has constant negative curvature.
          </p>
        </DeepDive>
        <DeepDive title="Euclidean vs. Hyperbolic Parallels" accentColor="indigo">
          <p>
            Toggle between Euclidean and hyperbolic geometry to see the fundamental
            difference. In Euclidean space, exactly one parallel exists through any
            external point. In hyperbolic space, infinitely many non-intersecting
            lines pass through the same point, fanning out between two
            <strong> asymptotic parallels</strong> that approach the original line
            at infinity.
          </p>
          <p>
            The two outermost lines are the asymptotic parallels &mdash; they share an ideal
            point at infinity with line L.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Triangle Angle Sum */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Triangles and Angle Deficit
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the vertices toward the edge of the disk and watch the angles shrink.
          Compare with the Euclidean triangle, whose angles always sum to 180&deg;.
        </p>
        <TriangleAngleSumDemo />
        <DeepDive title="Hyperbolic Triangles and Angle Deficit" accentColor="indigo">
          <p>
            One of the most striking consequences of the parallel postulate&apos;s
            failure is that <strong>triangle angle sums are always less than
            &pi;</strong> (180&deg;). The deficit &pi; - (&alpha; + &beta; + &gamma;)
            is not just a curiosity &mdash; by the Gauss-Bonnet theorem, it equals
            the triangle&apos;s hyperbolic area. Larger triangles have more deficit,
            while tiny triangles approach the Euclidean limit.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Angle of Parallelism */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Angle of Parallelism
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the distance d from the point to the line. Close in, the parallel
          angle is nearly 90&deg;; far away, it shrinks toward 0&deg;.
        </p>
        <AngleOfParallelismVisualizer />
        <DeepDive title="The Angle of Parallelism" accentColor="indigo">
          <p>
            In hyperbolic geometry, the angle that an asymptotic parallel makes with the
            perpendicular to a line depends on the distance from the point to the line.
            This relationship is given by Lobachevsky&apos;s formula:
            <strong> &Pi;(d) = 2 arctan(e<sup>-d</sup>)</strong>. When d is small,
            &Pi;(d) &asymp; 90&deg; (the Euclidean limit). As d grows, &Pi;(d) shrinks
            toward 0&deg;, and the asymptotic parallels nearly coincide with the
            perpendicular&apos;s extension.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Curvature Spectrum */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Curvature Spectrum
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag K from +1 to -1, or press &ldquo;Animate K&rdquo;, and watch the grid
          squeeze into a sphere, flatten, then stretch toward the edge.
        </p>
        <CurvatureSpectrumMorpher />
        <DeepDive title="The Curvature Spectrum" accentColor="indigo">
          <p>
            Geometry comes in three flavors, determined by the sign of the Gaussian
            curvature K. Positive curvature gives spherical geometry (where parallel
            lines don&apos;t exist at all), zero curvature gives Euclidean geometry
            (exactly one parallel), and negative curvature gives hyperbolic geometry
            (infinitely many parallels). This GPU-rendered visualization lets you
            smoothly morph between all three.
          </p>
          <p>
            For K &gt; 0, the grid compresses (spherical &mdash;
            finite area). For K &lt; 0, the grid stretches toward the boundary
            (hyperbolic &mdash; infinite area crammed into a finite disk).
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Through a point off a line pass infinitely many parallels.</li>
          <li>Triangle angles sum to less than &pi;, and the deficit is the area.</li>
          <li>The angle of parallelism &Pi;(d) = 2 arctan(e<sup>-d</sup>) shrinks with distance.</li>
          <li>The sign of the curvature decides the geometry: sphere, plane, or hyperbolic.</li>
        </ul>
      </section>
    </HyperbolicGeometryPageLayout>
  );
}
