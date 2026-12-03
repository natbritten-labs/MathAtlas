import type { Metadata } from 'next';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ErdosRenyiGenerator } from '@/components/GraphTheory/ErdosRenyiGenerator';
import { SmallWorldDemo } from '@/components/GraphTheory/SmallWorldDemo';
import { ScaleFreeDemo } from '@/components/GraphTheory/ScaleFreeDemo';
import { NetworkProperties } from '@/components/GraphTheory/NetworkProperties';

export const metadata: Metadata = {
  title: 'Random Graphs & Networks | Graph Theory',
  description:
    'Explore random graph models through interactive demos: Erdos-Renyi random graphs, Watts-Strogatz small-world networks, and Barabasi-Albert scale-free networks.',
};

export default function RandomNetworksPage() {
  return (
    <GraphTheoryPageLayout slug="random-networks">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Random Graphs and Networks
        </h2>
        <p className="text-foreground/80">
          Flip a coin for every possible edge, rewire a ring, or let the rich get richer. Each
          simple rule grows a network with its own character.
        </p>
      </section>

      {/* Demo 1: Erdos-Renyi Generator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Erdos-Renyi Random Graphs
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the vertex and probability sliders and generate new graphs. Watch the graph snap to
          connected near the threshold p = ln(n)/n.
        </p>
        <ErdosRenyiGenerator />
        <DeepDive title="Erdos-Renyi Random Graphs" accentColor="teal">
          <p>
            <strong>Random graphs</strong> are fundamental models for understanding complex networks
            in the real world. From social networks to the internet, random graph theory helps us
            understand how networks form and what properties emerge from simple generative rules.
          </p>
          <p>
            The Erdos-Renyi model G(n,p) creates a random graph on n vertices where each possible
            edge exists independently with probability p. There is a sharp phase transition at p =
            ln(n)/n where the graph almost surely becomes connected &mdash; below this threshold it
            is almost surely disconnected.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Small-World Networks */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Small-World Networks
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the rewiring probability up from 0 and watch average path length fall much faster
          than clustering.
        </p>
        <SmallWorldDemo />
        <DeepDive title="Small-World Networks" accentColor="teal">
          <p>
            The Watts-Strogatz model demonstrates how adding a few random shortcut edges to a
            regular lattice dramatically reduces average path length while maintaining high
            clustering. This explains the &ldquo;six degrees of separation&rdquo; phenomenon. Even a
            small rewiring probability creates short paths across the network while preserving local
            structure &mdash; the defining property of small-world networks found in social, neural,
            and power systems.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Scale-Free Networks */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Scale-Free Networks
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play or Step to add vertices one at a time. Watch new vertices favor the hubs, so
          the biggest ones keep growing.
        </p>
        <ScaleFreeDemo />
        <DeepDive title="Scale-Free Networks" accentColor="teal">
          <p>
            The Barabasi-Albert model demonstrates preferential attachment: new vertices connect to
            existing vertices with probability proportional to their degree. This &ldquo;rich get
            richer&rdquo; mechanism produces hub vertices and power-law degree distributions.
            Preferential attachment creates a power-law degree distribution P(k) ~ k<sup>−γ</sup>,
            making the network robust to random failures but vulnerable to targeted attacks on hub
            vertices.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Network Properties */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Network Properties Comparison
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Generate All Networks and compare clustering, average path length, and degree range
          across the four models.
        </p>
        <NetworkProperties />
        <DeepDive title="Network Properties Comparison" accentColor="teal">
          <p>
            Different network models have characteristic clustering coefficients, average path
            lengths, and degree distributions. Watts-Strogatz achieves the small-world sweet spot
            with both high clustering (like regular lattices) and short paths (like random graphs),
            while Barabasi-Albert stands out for its wide degree range.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Erdos-Renyi graphs snap to connected near p = ln(n)/n.</li>
          <li>A few random shortcuts turn a lattice into a small world.</li>
          <li>Preferential attachment grows hubs and power-law degrees.</li>
          <li>Clustering, path length, and degree spread tell the models apart.</li>
        </ul>
      </section>
    </GraphTheoryPageLayout>
  );
}
