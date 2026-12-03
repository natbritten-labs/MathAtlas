'use client';

import { TDAPageLayout } from '@/components/TDA/TDAPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PointCloudBuilder } from '@/components/TDA/PointClouds/PointCloudBuilder';
import { SimplexVisualizer } from '@/components/TDA/PointClouds/SimplexVisualizer';

export default function PointCloudsSimpicialPage() {
  return (
    <TDAPageLayout slug="point-clouds-simplicial">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From Points to Shapes
        </h2>
        <p className="text-foreground/80">
          A scatter of dots can hide a loop, a few clusters, or a hollow shell. Topological Data
          Analysis recovers that hidden shape by joining nearby dots into edges and
          triangles.
        </p>
      </section>

      {/* Demo 1: Point Cloud Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Point Cloud Generator
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between shapes: the circle has one loop (H₁ = 1), the figure-8 has two (H₁ = 2),
          and the three clusters are three pieces (H₀ = 3). In custom mode, click to draw your
          own cloud.
        </p>
        <PointCloudBuilder />
        <DeepDive title="From Points to Shapes" accentColor="cyan">
          <p>
            Topological Data Analysis begins with <strong>point clouds</strong> — collections of
            points sampled from some underlying space. The fundamental question is: can we recover
            the &quot;shape&quot; of the original space just from these discrete samples?
          </p>
          <p>
            The answer involves building <strong>simplicial complexes</strong> — combinatorial
            structures that approximate the continuous space. Just as a mesh of triangles can
            approximate a curved surface, simplicial complexes provide a discrete representation
            of topological features like connectivity, loops, and voids.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Simplex Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Simplex Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the dimensions from a point to a tetrahedron, then tick &quot;Boundary&quot;
          to see each shape&apos;s boundary as an alternating sum of its faces. The boundary of a
          boundary is always zero (∂² = 0).
        </p>
        <SimplexVisualizer />
        <DeepDive title="What is a Simplex?" accentColor="cyan">
          <p>
            A <strong>k-simplex</strong> is the simplest possible k-dimensional shape:
          </p>
          <ul className="space-y-2 ml-6 list-disc">
            <li><strong>0-simplex</strong>: A single point (vertex)</li>
            <li><strong>1-simplex</strong>: A line segment connecting two points (edge)</li>
            <li><strong>2-simplex</strong>: A filled triangle with three vertices</li>
            <li><strong>3-simplex</strong>: A solid tetrahedron with four vertices</li>
          </ul>
          <p>
            The key property is that every simplex includes all of its faces. A triangle includes
            its three edges and three vertices. A tetrahedron includes its four triangular faces,
            six edges, and four vertices. This nesting property is what makes simplicial complexes
            well-behaved for computing homology.
          </p>
        </DeepDive>
        <DeepDive title="Simplicial Complexes" accentColor="cyan">
          <p>
            A <strong>simplicial complex</strong> is a collection of simplices that fit together
            nicely: if a simplex is in the complex, all its faces must also be in the complex,
            and any two simplices can only intersect along a common face.
          </p>
          <div className="grid md:grid-cols-2 gap-6 mt-6">
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-module font-medium mb-2">
                Valid Complex
              </h4>
              <p className="text-sm text-muted-foreground">
                A triangle with all its edges and vertices included. Every face of every
                simplex is present.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-red-600 dark:text-red-400 font-medium mb-2">
                Invalid Complex
              </h4>
              <p className="text-sm text-muted-foreground">
                A triangle missing one edge, or two triangles that share only a vertex
                from the interior of an edge.
              </p>
            </div>
          </div>
        </DeepDive>
        <DeepDive title="The Boundary Operator" accentColor="cyan">
          <p>
            The <strong>boundary operator ∂</strong> maps each k-simplex to an alternating sum
            of its (k-1)-dimensional faces:
          </p>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm overflow-x-auto">
            <div className="text-gray-400">
              ∂[v₀, v₁] = v₁ - v₀
            </div>
            <div className="text-gray-400 mt-1">
              ∂[v₀, v₁, v₂] = [v₁, v₂] - [v₀, v₂] + [v₀, v₁]
            </div>
            <div className="text-gray-400 mt-1">
              ∂[v₀, v₁, v₂, v₃] = [v₁, v₂, v₃] - [v₀, v₂, v₃] + [v₀, v₁, v₃] - [v₀, v₁, v₂]
            </div>
          </div>
          <p>
            The crucial property is <strong>∂² = 0</strong>: the boundary of a boundary is empty.
            This is because each (k-2)-face appears twice with opposite signs and cancels out.
            This nilpotency is what allows us to define homology groups.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>k-simplices</strong> are the building blocks: points, edges, triangles, tetrahedra</li>
          <li><strong>Simplicial complexes</strong> are collections of simplices that fit together properly</li>
          <li><strong>The boundary operator ∂</strong> maps simplices to their faces, with ∂² = 0</li>
          <li><strong>Homology</strong> uses ∂ to detect holes: cycles that aren&apos;t boundaries</li>
        </ul>
      </section>
    </TDAPageLayout>
  );
}
