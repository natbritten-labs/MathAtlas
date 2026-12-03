import type { Metadata } from 'next';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TreePropertiesExplorer } from '@/components/GraphTheory/TreePropertiesExplorer';
import { SpanningTreeFinder } from '@/components/GraphTheory/SpanningTreeFinder';
import { TreeTraversalDemo } from '@/components/GraphTheory/TreeTraversalDemo';
import { BinaryTreeExplorer } from '@/components/GraphTheory/BinaryTreeExplorer';

export const metadata: Metadata = {
  title: 'Trees & Forests | Graph Theory',
  description:
    'Explore trees and forests through interactive demos: tree properties, spanning trees, BFS/DFS traversals, and binary trees.',
};

export default function TreesPage() {
  return (
    <GraphTheoryPageLayout slug="trees">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Acyclic Connected Graphs
        </h2>
        <p className="text-foreground/80">
          A tree connects every vertex with no cycles and not one spare edge. Build one, grow the
          cheapest one, and watch searches sweep through it.
        </p>
      </section>

      {/* Demo 1: Tree Properties */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Tree Properties Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click two vertices to toggle an edge and watch the three tree conditions update. Make all
          three true at once, then add one more edge and see what breaks.
        </p>
        <TreePropertiesExplorer />
        <DeepDive title="Tree Properties Explorer" accentColor="teal">
          <p>
            A <strong>tree</strong> is a connected graph with no cycles -- there is exactly one path
            between any two vertices. Trees appear everywhere in computer science: file systems,
            HTML documents, decision trees, and search indices.
          </p>
          <p>
            A tree with n vertices always has exactly n - 1 edges. Any two of the three properties
            -- connected, acyclic, |E| = |V| - 1 -- imply the third. Adding any edge to a tree
            creates exactly one cycle; removing any edge disconnects it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Spanning Tree */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Spanning Tree Finder
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Run Prim&apos;s Algorithm and watch the tree grow one edge at a time, always taking
          the cheapest edge that reaches a new vertex.
        </p>
        <SpanningTreeFinder />
        <DeepDive title="Spanning Tree Finder" accentColor="teal">
          <p>
            A spanning tree connects all vertices with exactly |V| - 1 edges. Prim&apos;s greedy
            strategy -- always pick the minimum-weight crossing edge -- is guaranteed to produce an
            optimal spanning tree. This is a cornerstone algorithm in network design.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Tree Traversals */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Tree Traversal Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick BFS or DFS and run the animation. Watch the queue or stack fill and empty, and
          compare the two visit orders.
        </p>
        <TreeTraversalDemo />
        <DeepDive title="Tree Traversal Visualizer" accentColor="teal">
          <p>
            BFS (Breadth-First Search) visits nodes level by level using a queue, while DFS
            (Depth-First Search) goes deep before backtracking using a stack. BFS finds shortest
            paths in unweighted graphs, while DFS is better for exploring all paths or detecting
            cycles. Both visit every node exactly once in O(V + E) time.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Binary Trees */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Binary Tree Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a node to select it, then use Add Left, Add Right, or Remove. Watch the height
          change and whether the tree stays full.
        </p>
        <BinaryTreeExplorer />
        <DeepDive title="Binary Tree Explorer" accentColor="teal">
          <p>
            A binary tree is a tree where each node has at most two children: a left child and a
            right child. A full binary tree has every node with 0 or 2 children. The height
            determines the worst-case search time, making balanced binary trees fundamental to
            efficient data structures like BSTs and heaps.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Connected, acyclic, n - 1 edges: any two imply the third.</li>
          <li>Prim&apos;s algorithm builds a minimum spanning tree greedily.</li>
          <li>BFS goes level by level with a queue; DFS goes deep with a stack.</li>
          <li>A binary tree&apos;s height sets its worst-case search time.</li>
        </ul>
      </section>
    </GraphTheoryPageLayout>
  );
}
