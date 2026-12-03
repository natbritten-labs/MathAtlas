'use client';

import { TDAPageLayout } from '@/components/TDA/TDAPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BettiNumberCalculator } from '@/components/TDA/Homology/BettiNumberCalculator';

export default function HomologyBasicsPage() {
  return (
    <TDAPageLayout slug="homology-basics">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Counting Holes with Homology
        </h2>
        <p className="text-foreground/80">
          A loop around a donut hole can&apos;t be shrunk away; a loop on a sphere can.
          <strong> Homology</strong> turns that difference into numbers, the Betti numbers, that
          count the holes in each dimension.
        </p>
      </section>

      {/* Demo: Betti Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Betti Number Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a shape and slide ε up from zero. Watch β₀ fall as components merge, and β₁ tick
          up when a loop closes, then drop when triangles fill it in.
        </p>
        <BettiNumberCalculator />
        <DeepDive title="Counting Holes with Homology" accentColor="cyan">
          <p>
            <strong>Homology</strong> is an algebraic tool for measuring the &quot;holes&quot; in a space.
            The key insight is that holes are cycles that don&apos;t bound anything: a loop around
            a donut hole can&apos;t be filled in, but a loop on a sphere can be contracted to a point.
          </p>
          <p>
            The <strong>Betti numbers</strong> count these holes in each dimension:
            β₀ counts connected components, β₁ counts loops/tunnels, and β₂ counts voids/cavities.
            These are topological invariants — they don&apos;t change under continuous deformation.
          </p>
        </DeepDive>
        <DeepDive title="Cycles, Boundaries, and Homology" accentColor="cyan">
          <p>
            The formal definition of homology involves three concepts:
          </p>
          <div className="space-y-4">
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-module font-medium mb-2">
                Chains (Cₖ)
              </h4>
              <p className="text-sm text-muted-foreground">
                Formal sums of k-simplices with coefficients in Z/2Z (or Z). A 1-chain is a
                collection of edges; a 2-chain is a collection of triangles.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-purple-600 dark:text-purple-400 font-medium mb-2">
                Cycles (Zₖ = ker ∂ₖ)
              </h4>
              <p className="text-sm text-muted-foreground">
                Chains with zero boundary. A 1-cycle is a closed loop of edges. Every boundary
                is a cycle (∂² = 0), but not every cycle is a boundary.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-pink-600 dark:text-pink-400 font-medium mb-2">
                Boundaries (Bₖ = im ∂ₖ₊₁)
              </h4>
              <p className="text-sm text-muted-foreground">
                Chains that are the boundary of a (k+1)-chain. The boundary of a triangle is
                a 1-cycle consisting of its three edges.
              </p>
            </div>
          </div>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
            <div className="text-cyan-400">
              Hₖ = Zₖ / Bₖ = (cycles) / (boundaries)
            </div>
            <div className="text-gray-500 text-xs mt-2">
              Homology = cycles that aren&apos;t boundaries = genuine holes
            </div>
          </div>
        </DeepDive>
        <DeepDive title="Holes in Each Dimension" accentColor="cyan">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 dark:from-cyan-900/30 dark:to-cyan-800/30 rounded-lg p-4">
              <div className="text-3xl font-bold text-module mb-2">H₀</div>
              <h4 className="font-medium text-foreground mb-2">
                Connected Components
              </h4>
              <p className="text-sm text-muted-foreground">
                Every 0-chain is a 0-cycle (there are no (-1)-chains to map to); the
                0-boundaries are differences of edge endpoints. Quotienting identifies
                vertices joined by edge paths, so H₀ counts the separate pieces of the space.
              </p>
              <div className="mt-2 text-xs text-gray-500">
                Example: 3 disjoint points → β₀ = 3
              </div>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 rounded-lg p-4">
              <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-2">H₁</div>
              <h4 className="font-medium text-foreground mb-2">
                Loops / Tunnels
              </h4>
              <p className="text-sm text-muted-foreground">
                1-cycles are closed loops; 1-boundaries are loops that bound a surface.
                H₁ counts loops that can&apos;t be filled in.
              </p>
              <div className="mt-2 text-xs text-gray-500">
                Example: Circle → β₁ = 1, Torus → β₁ = 2
              </div>
            </div>
            <div className="bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-900/30 dark:to-pink-800/30 rounded-lg p-4">
              <div className="text-3xl font-bold text-pink-600 dark:text-pink-400 mb-2">H₂</div>
              <h4 className="font-medium text-foreground mb-2">
                Voids / Cavities
              </h4>
              <p className="text-sm text-muted-foreground">
                2-cycles are closed surfaces; 2-boundaries are surfaces that bound a volume.
                H₂ counts enclosed cavities.
              </p>
              <div className="mt-2 text-xs text-gray-500">
                Example: Sphere → β₂ = 1, Torus → β₂ = 1
              </div>
            </div>
          </div>
        </DeepDive>
        <DeepDive title="The Euler Characteristic" accentColor="cyan">
          <p>
            The <strong>Euler characteristic</strong> χ is a fundamental topological invariant
            that relates the simplex counts to the Betti numbers:
          </p>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
            <div className="text-cyan-400">
              χ = V - E + T - ... = β₀ - β₁ + β₂ - ...
            </div>
          </div>
          <p>
            This is a powerful constraint: if you know any three of {'{'}V, E, T, χ{'}'},
            you can compute the fourth. For a connected planar graph:
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-foreground">χ = 2</div>
              <div className="text-sm text-gray-500">Sphere</div>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-foreground">χ = 0</div>
              <div className="text-sm text-gray-500">Torus</div>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-foreground">χ = 1</div>
              <div className="text-sm text-gray-500">Disk</div>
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
          <li><strong>Homology Hₖ = Zₖ/Bₖ</strong> — cycles modulo boundaries</li>
          <li><strong>Betti numbers βₖ = rank(Hₖ)</strong> — count k-dimensional holes</li>
          <li><strong>β₀</strong> = connected components, <strong>β₁</strong> = loops, <strong>β₂</strong> = voids</li>
          <li><strong>Euler characteristic χ = Σ(-1)ᵏβₖ</strong> — topological invariant</li>
        </ul>
      </section>
    </TDAPageLayout>
  );
}
