'use client';

import { TDAPageLayout } from '@/components/TDA/TDAPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { VietorisRipsBuilder } from '@/components/TDA/VietorisRips/VietorisRipsBuilder';

export default function VietorisRipsPage() {
  return (
    <TDAPageLayout slug="vietoris-rips">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Building Complexes from Point Clouds
        </h2>
        <p className="text-foreground/80">
          Connect every pair of points closer than a distance ε, and fill in every triangle whose
          sides are all short. That simple recipe, the <strong>Vietoris-Rips complex</strong>,
          turns a point cloud into a shape.
        </p>
      </section>

      {/* Hero Demo: VR Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Vietoris-Rips Construction
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the ε slider, or press Play to animate it. Watch components (β₀) merge, and loops
          (β₁) appear and then fill in.
        </p>
        <VietorisRipsBuilder />
        <DeepDive title="Building Complexes from Point Clouds" accentColor="cyan">
          <p>
            Given a point cloud, how do we construct a simplicial complex that captures its
            topology? The key insight is to use <strong>distance</strong>: points that are close
            together should be connected. The <strong>Vietoris-Rips complex</strong> is the most
            computationally tractable way to do this.
          </p>
          <p>
            For a distance threshold ε (epsilon), the Vietoris-Rips complex VR(ε) includes a
            simplex [v₀, v₁, ..., vₖ] whenever <em>all pairs</em> of vertices are within distance ε.
            As ε increases, more simplices appear, and we can track how topological features
            emerge and disappear.
          </p>
        </DeepDive>
        <DeepDive title="The Vietoris-Rips Complex" accentColor="cyan">
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
            <div className="text-cyan-400">
              VR(P, ε) = &#123; σ = [v₀, ..., vₖ] : d(vᵢ, vⱼ) ≤ ε for all i, j &#125;
            </div>
          </div>
          <p>
            In words: a simplex is included if and only if <strong>every pair</strong> of its
            vertices is within distance ε. This is equivalent to saying that the simplex is a
            <strong>clique</strong> in the graph where vertices are connected if they&apos;re within
            distance ε.
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-module font-medium mb-2">
                Advantages
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc ml-4">
                <li>Only requires pairwise distances</li>
                <li>Flag complex: determined by 1-skeleton</li>
                <li>Efficient incremental construction</li>
                <li>Well-studied theoretical properties</li>
              </ul>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-purple-600 dark:text-purple-400 font-medium mb-2">
                Drawbacks
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc ml-4">
                <li>Can be very large (exponential in n)</li>
                <li>May have spurious high-dimensional simplices</li>
                <li>Not a nerve of balls (unlike Čech)</li>
              </ul>
            </div>
          </div>
        </DeepDive>
        <DeepDive title="Čech vs Vietoris-Rips" accentColor="cyan">
          <p>
            The <strong>Čech complex</strong> Č(ε) includes a simplex [v₀, ..., vₖ] if the
            balls of radius ε/2 centered at each vertex have a common intersection. This is
            geometrically natural — it&apos;s the nerve of the ball covering — but harder to compute.
          </p>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
            <div className="text-purple-400 mb-2">
              Č(P, ε) ⊆ VR(P, ε) ⊆ Č(P, 2ε)
            </div>
            <div className="text-gray-500 text-xs">
              The Vietoris-Rips complex is sandwiched between two Čech complexes
            </div>
          </div>
          <p>
            This interleaving theorem guarantees that VR and Čech have similar persistent homology.
            In practice, we usually compute VR because it only requires pairwise distances (no
            intersection tests), making it much more efficient.
          </p>
        </DeepDive>
        <DeepDive title="The VR Filtration" accentColor="cyan">
          <p>
            As ε increases from 0 to ∞, we get a nested sequence of complexes:
          </p>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
            <div className="text-cyan-400">
              P = VR(0) ⊆ VR(ε₁) ⊆ VR(ε₂) ⊆ ... ⊆ VR(∞)
            </div>
          </div>
          <p>
            This nested sequence is called a <strong>filtration</strong>. Each simplex has a
            <strong>birth time</strong> — the smallest ε at which it appears. For the VR complex:
          </p>
          <ul className="space-y-2 ml-6 list-disc">
            <li>Vertices are born at ε = 0 (they&apos;re always present)</li>
            <li>An edge [vᵢ, vⱼ] is born at ε = d(vᵢ, vⱼ)</li>
            <li>A triangle [vᵢ, vⱼ, vₖ] is born at ε = max(d(vᵢ,vⱼ), d(vᵢ,vₖ), d(vⱼ,vₖ))</li>
            <li>Higher simplices follow the same pattern: birth = max pairwise distance</li>
          </ul>
        </DeepDive>
        <DeepDive title="Computational Considerations" accentColor="cyan">
          <p>
            The VR complex can grow exponentially with the number of points. For n points,
            the number of k-simplices is bounded by C(n, k+1), which is O(nᵏ⁺¹). In practice,
            we limit computation to low dimensions (typically k ≤ 2 or 3) and use sparse
            representations.
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-cyan-500 mb-1">O(n²)</div>
              <div className="text-sm text-gray-500">Distance matrix</div>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-purple-500 mb-1">O(n³)</div>
              <div className="text-sm text-gray-500">All triangles</div>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-pink-500 mb-1">O(2ⁿ)</div>
              <div className="text-sm text-gray-500">Worst case (all simplices)</div>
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
          <li><strong>Vietoris-Rips VR(ε)</strong> — include simplex if all pairs within distance ε</li>
          <li><strong>VR is easier to compute</strong> than Čech — only needs pairwise distances</li>
          <li><strong>Filtration</strong> — nested sequence as ε increases from 0 to ∞</li>
          <li><strong>Birth time</strong> — smallest ε at which a simplex appears</li>
        </ul>
      </section>
    </TDAPageLayout>
  );
}
