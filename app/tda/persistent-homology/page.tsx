'use client';

import { TDAPageLayout } from '@/components/TDA/TDAPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PersistenceComputation } from '@/components/TDA/PersistentHomology/PersistenceComputation';

export default function PersistentHomologyPage() {
  return (
    <TDAPageLayout slug="persistent-homology">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Tracking Features Across Scales
        </h2>
        <p className="text-foreground/80">
          As ε grows, holes are born and later die. <strong>Persistent homology</strong> records
          each one&apos;s lifespan: features that last are real shape, and fleeting ones are noise.
        </p>
      </section>

      {/* Demo: Matrix Reduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Matrix Reduction Algorithm
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Next to step through the column reduction of the boundary matrix, and watch
          birth-death pairs appear as each column&apos;s lowest 1 becomes unique. Tick &quot;Show
          explanation&quot; for a running commentary.
        </p>
        <PersistenceComputation />
        <DeepDive title="Tracking Features Across Scales" accentColor="cyan">
          <p>
            <strong>Persistent homology</strong> extends ordinary homology to filtrations.
            Instead of computing homology at a single scale, we track how topological features
            are <strong>born</strong> and <strong>die</strong> as we move through the filtration.
          </p>
          <p>
            Each feature has a <strong>birth time</strong> (when it first appears) and a
            <strong>death time</strong> (when it merges or fills in). The difference is the
            <strong>persistence</strong> — a measure of how significant the feature is.
            Features with high persistence are signal; low persistence is noise.
          </p>
        </DeepDive>
        <DeepDive title="Birth, Death, and Persistence" accentColor="cyan">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 dark:from-cyan-900/30 dark:to-cyan-800/30 rounded-lg p-4">
              <h4 className="text-module font-medium mb-2">Birth</h4>
              <p className="text-sm text-muted-foreground">
                A feature is <strong>born</strong> when a cycle appears that wasn&apos;t a boundary
                at any earlier stage. For H₀, birth happens when a vertex appears (new component).
                For H₁, birth happens when a cycle of edges forms without bounding a triangle.
              </p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 rounded-lg p-4">
              <h4 className="text-purple-600 dark:text-purple-400 font-medium mb-2">Death</h4>
              <p className="text-sm text-muted-foreground">
                A feature <strong>dies</strong> when it becomes a boundary. For H₀, death happens
                when an edge connects two components (they merge). For H₁, death happens when
                triangles fill in a loop, making it bound a surface.
              </p>
            </div>
          </div>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
            <div className="text-amber-400">
              persistence = death - birth
            </div>
            <div className="text-gray-500 text-xs mt-2">
              High persistence = significant feature, Low persistence = noise
            </div>
          </div>
        </DeepDive>
        <DeepDive title="The Standard Algorithm" accentColor="cyan">
          <p>
            Persistent homology is computed by reducing the boundary matrix using column operations.
            Step through the algorithm to see how birth-death pairs are extracted from the
            reduced matrix.
          </p>
          <p>
            The algorithm processes the boundary matrix column by column, reducing it to
            a form where birth-death pairs can be read off directly.
          </p>
          <ol className="space-y-3 list-decimal list-inside">
            <li>
              <strong>Build boundary matrix D</strong> — columns are simplices in filtration
              order; entry D[i,j] = 1 if simplex i is in the boundary of simplex j.
            </li>
            <li>
              <strong>Process columns left to right</strong> — for each column j, find the
              lowest row with a 1 (the &quot;low&quot; of column j).
            </li>
            <li>
              <strong>Reduce</strong> — if another column i has the same low, add column i
              to column j (mod 2). Repeat until the low is unique or the column is zero.
            </li>
            <li>
              <strong>Extract pairs</strong> — if low(j) = i and column j is non-zero,
              then (simplex i, simplex j) is a birth-death pair.
            </li>
          </ol>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
            <div className="text-cyan-400">
              Time complexity: O(n³) where n = number of simplices
            </div>
            <div className="text-gray-500 text-xs mt-1">
              Space: O(n²) for the boundary matrix
            </div>
          </div>
        </DeepDive>
        <DeepDive title="The Elder Rule" accentColor="cyan">
          <p>
            When two components merge in H₀, which one &quot;survives&quot; and which one &quot;dies&quot;?
            The <strong>elder rule</strong> says the older component (born earlier) survives,
            and the younger one dies at the merge time.
          </p>
          <div className="bg-muted/50 rounded-lg p-4">
            <h4 className="text-foreground font-medium mb-2">Example</h4>
            <p className="text-sm text-muted-foreground">
              Suppose vertex v₀ is born at ε=0, vertex v₃ is born at ε=0, and edge (v₀, v₃)
              appears at ε=0.5. The two components merge. Since both were born at the same time,
              one arbitrarily survives (say v₀), and v₃ dies at ε=0.5. This creates the pair
              (birth=0, death=0.5).
            </p>
          </div>
        </DeepDive>
        <DeepDive title="Essential Features" accentColor="cyan">
          <p>
            Some features never die — they persist to infinity. These are called
            <strong>essential features</strong> and represent the homology of the full complex
            at the end of the filtration.
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-module font-medium mb-2">
                Essential H₀
              </h4>
              <p className="text-sm text-muted-foreground">
                At least one connected component survives forever — the final complex is
                connected. If there are multiple essential H₀ classes, the final complex
                has multiple components.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-purple-600 dark:text-purple-400 font-medium mb-2">
                Essential H₁
              </h4>
              <p className="text-sm text-muted-foreground">
                An essential loop never gets filled in by triangles. This happens when the
                underlying space has a genuine 1-dimensional hole (like a torus or annulus).
              </p>
            </div>
          </div>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Birth</strong> — when a feature first appears in the filtration</li>
          <li><strong>Death</strong> — when a feature becomes a boundary (merges or fills in)</li>
          <li><strong>Persistence = death - birth</strong> — measures significance</li>
          <li><strong>Essential features</strong> — never die, persist to infinity</li>
        </ul>
      </section>
    </TDAPageLayout>
  );
}
