'use client';

import dynamic from 'next/dynamic';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const SpacetimeCurvatureMesh = dynamic(() => import('@/components/Relativity/CurvedSpacetime/SpacetimeCurvatureMesh').then(m => m.SpacetimeCurvatureMesh), { ssr: false });
import { MetricTensorVisualizer } from '@/components/Relativity/CurvedSpacetime/MetricTensorVisualizer';
import { ParallelTransportCurved } from '@/components/Relativity/CurvedSpacetime/ParallelTransportCurved';
import { RiemannCurvatureDemo } from '@/components/Relativity/CurvedSpacetime/RiemannCurvatureDemo';
const EmbeddingDiagram = dynamic(() => import('@/components/Relativity/CurvedSpacetime/EmbeddingDiagram').then(m => m.EmbeddingDiagram), { ssr: false });

export default function CurvedSpacetimePage() {
  return (
    <RelativityPageLayout slug="curved-spacetime">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Geometry of Gravity
        </h2>
        <p className="text-foreground/80">
          Gravity isn&apos;t a force here. Mass curves spacetime, and objects simply follow the
          straightest paths through the curves.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Spacetime Curvature Mesh
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the grid to place masses and drag them around. Then press Launch Particle, click
          a start point and then a direction, and watch it orbit, scatter, or plunge with no
          force acting on it.
        </p>
        <SpacetimeCurvatureMesh />
        <DeepDive title="The Geometry of Gravity" accentColor="amber">
          <p>
            Einstein&apos;s revolutionary insight: gravity is not a force — it is the
            curvature of spacetime. Mass and energy tell spacetime how to curve, and
            curved spacetime tells objects how to move. A falling apple follows the
            straightest possible path (a geodesic) through curved spacetime.
          </p>
          <p>
            This page builds the geometric machinery: the metric tensor that
            measures distances, the Riemann tensor that quantifies curvature, and
            the visual intuition of spacetime bending under mass.
          </p>
        </DeepDive>
        <DeepDive title="Spacetime Curvature Mesh" accentColor="amber">
          <p>
            Place masses on a 3D grid and watch spacetime deform. The grid represents
            two spatial dimensions — the depression around each mass shows how
            spacetime curves. Glowing particles follow geodesics (the &quot;straightest&quot;
            paths in curved space), showing how gravity emerges from geometry.
          </p>
          <p>
            <strong>Try it:</strong> Click to place masses, drag to move them.
            Launch particles and watch them orbit, scatter, or plunge —
            all without any &quot;force&quot; acting on them. They&apos;re simply
            following the straightest path through curved spacetime.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Metric Tensor
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the flat, polar, and Schwarzschild-like metrics. The shading shows how
          much each one distorts area compared with flat space.
        </p>
        <MetricTensorVisualizer />
        <DeepDive title="The Metric Tensor" accentColor="amber">
          <p>
            The metric tensor g<sub>μν</sub> is the fundamental object of general relativity.
            It tells you how to measure distances in curved spacetime. In flat
            spacetime, it&apos;s the Minkowski metric. Near a massive object, the
            metric components change — clocks run slower and rulers stretch.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Parallel Transport & Curvature
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play to carry a vector around a loop on the curved surface, then change the loop
          size. Bigger loops enclose more curvature, so the vector comes back rotated further.
        </p>
        <ParallelTransportCurved />
        <DeepDive title="Parallel Transport & Curvature" accentColor="amber">
          <p>
            Curvature has a precise mathematical meaning: when you parallel-transport
            a vector around a closed loop on a curved surface, it comes back rotated.
            The amount of rotation tells you the curvature enclosed by the loop.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Geodesic Deviation
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick positive, negative, or zero curvature and press Play. Paths that start parallel
          converge, spread apart, or stay parallel.
        </p>
        <RiemannCurvatureDemo />
        <DeepDive title="Geodesic Deviation" accentColor="amber">
          <p>
            Two nearby geodesics that start parallel will converge or diverge in
            curved spacetime. This <strong>geodesic deviation</strong> is governed
            by the Riemann curvature tensor — the mathematical object that fully
            encodes the curvature of spacetime.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Embedding Diagram
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the mass and watch Flamm&apos;s paraboloid deepen; drag to rotate it. The depth
          shows how much spatial distances stretch near the mass.
        </p>
        <EmbeddingDiagram />
        <DeepDive title="Embedding Diagram" accentColor="amber">
          <p>
            The classic &quot;well in a rubber sheet&quot; — but done properly.
            This is Flamm&apos;s paraboloid: a mathematically exact embedding of the
            Schwarzschild spatial geometry into 3D Euclidean space. The depth
            represents how much spatial distances are stretched near the mass.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Gravity = curvature</strong> — Mass-energy curves spacetime;
            free objects follow geodesics through that curvature
          </li>
          <li>
            <strong>Metric tensor</strong> — The fundamental object that encodes
            distances, angles, and gravitational effects
          </li>
          <li>
            <strong>Parallel transport</strong> — Reveals curvature through the
            rotation of vectors on closed loops
          </li>
          <li>
            <strong>Riemann tensor</strong> — The complete description of
            curvature; drives geodesic deviation
          </li>
        </ul>
      </section>
    </RelativityPageLayout>
  );
}
