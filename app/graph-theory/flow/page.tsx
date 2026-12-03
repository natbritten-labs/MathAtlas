import type { Metadata } from 'next';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FlowNetworkBasics } from '@/components/GraphTheory/FlowNetworkBasics';
import { FordFulkersonDemo } from '@/components/GraphTheory/FordFulkersonDemo';
import { MaxFlowMinCutDemo } from '@/components/GraphTheory/MaxFlowMinCutDemo';
import { FlowApplications } from '@/components/GraphTheory/FlowApplications';

export const metadata: Metadata = {
  title: 'Network Flow | Graph Theory',
  description:
    'Explore network flow through interactive demos: flow networks, the Ford-Fulkerson algorithm, the max-flow min-cut theorem, and bipartite matching.',
};

export default function FlowPage() {
  return (
    <GraphTheoryPageLayout slug="flow">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Network Flow
        </h2>
        <p className="text-foreground/80">
          Push water through a network of pipes, each with its own limit. How much can reach the
          sink, and where is the bottleneck?
        </p>
      </section>

      {/* Demo 1: Flow Network Basics */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Flow Network Basics
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a network, click an edge, and raise or lower its flow. Watch the capacity and
          conservation checks flag any rule you break.
        </p>
        <FlowNetworkBasics />
        <DeepDive title="Flow Network Basics" accentColor="teal">
          <p>
            <strong>Network flow</strong> models the transportation of commodities through a network
            from a source to a sink. Each edge has a capacity limit, and we want to maximize the
            total flow while respecting these constraints.
          </p>
          <p>
            A flow network is a directed graph where each edge has a capacity. Flow travels from a
            source to a sink, obeying capacity constraints and conservation laws. A valid flow must
            satisfy two constraints at every node: capacity (flow cannot exceed edge capacity) and
            conservation (flow in equals flow out at intermediate nodes).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Ford-Fulkerson Algorithm */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Ford-Fulkerson Algorithm
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Step to push flow along one augmenting path at a time, or Run Algorithm to watch it
          finish. Watch the current flow climb with each path.
        </p>
        <FordFulkersonDemo />
        <DeepDive title="Ford-Fulkerson Algorithm" accentColor="teal">
          <p>
            The Ford-Fulkerson algorithm finds maximum flow by repeatedly discovering augmenting
            paths from source to sink in the residual graph and pushing flow along them. This
            implementation uses BFS (Edmonds-Karp variant), guaranteeing O(VE<sup>2</sup>) time. The residual
            graph includes backward edges that allow the algorithm to &ldquo;undo&rdquo; previous
            flow decisions, ensuring it always converges to the global optimum.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Max-Flow Min-Cut Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Max-Flow Min-Cut Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Find Max Flow &amp; Min Cut, then compare the max flow with the total capacity of
          the highlighted cut edges.
        </p>
        <MaxFlowMinCutDemo />
        <DeepDive title="Max-Flow Min-Cut Theorem" accentColor="teal">
          <p>
            The max-flow min-cut theorem states that the maximum flow from source to sink equals the
            minimum capacity of any cut separating them. A cut partitions vertices into two sets,
            with the source in one and the sink in the other. This duality between flow and cuts is
            a cornerstone of combinatorial optimization &mdash; the bottleneck of any network is
            determined by its weakest separating boundary.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Flow Applications */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Bipartite Matching via Flow
        </h2>
        <p className="text-foreground/80 mb-4">
          Click worker-job pairs to switch qualifications on or off, then press Find Maximum
          Matching. Green edges show the matched pairs.
        </p>
        <FlowApplications />
        <DeepDive title="Bipartite Matching via Flow" accentColor="teal">
          <p>
            Maximum bipartite matching reduces to a max-flow problem: connect a source to one
            partition, the other partition to a sink, and set all capacities to 1. The maximum flow
            equals the size of the largest matching. Reducing matching to flow demonstrates the
            power of network flow as a general framework &mdash; many optimization problems on
            bipartite structures can be solved this way.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A valid flow respects every capacity and is conserved at inner nodes.</li>
          <li>Ford-Fulkerson keeps pushing flow along augmenting paths.</li>
          <li>The maximum flow equals the capacity of the minimum cut.</li>
          <li>Bipartite matching is max flow with unit capacities.</li>
        </ul>
      </section>
    </GraphTheoryPageLayout>
  );
}
