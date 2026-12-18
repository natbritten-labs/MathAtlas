import React from 'react';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { EditGraphDemo } from '@/components/DataStructures/Graphs/EditGraphDemo';
import { MemoryDemo } from '@/components/DataStructures/Graphs/MemoryDemo';
import { WordGraphDemo } from '@/components/DataStructures/Graphs/WordGraphDemo';

export default function GraphsAsDataPage() {
  return (
    <DataStructuresPageLayout slug="graphs-as-data">
      <PageHeader title="Graphs as Data">
        <p>
          Friendships, roads, web links and the wires of a chip are all graphs: things, and connections between pairs of them. A drawing of a graph is for people. A program needs the
          connections in memory, and there are two main ways to put them there. One is a table with a cell for every possible pair. The other is a list, for each thing, of what it is
          joined to. They hold the same facts, yet the cost of a question can differ by a factor of a thousand.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="One Graph, Two Forms">
          <p>Add and remove edges and watch the matrix and the lists follow. Then ask about a pair of vertices and compare what each form has to read.</p>
        </SectionHeader>
        <ClientOnly minHeight={820}>
          <EditGraphDemo />
        </ClientOnly>
        <Prose>
          <p>
            An <strong>adjacency matrix</strong> has a row and a column for every vertex, with a 1 where an edge is. Asking whether two vertices are joined takes one look, but listing a
            vertex’s neighbours means scanning its whole row. <strong>Adjacency lists</strong> keep only the edges that exist. Listing neighbours costs exactly as many reads as there are
            neighbours, while testing a particular pair means searching a list. If both questions are common, each list can be a hash table.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Sparse and Dense">
          <p>
            A graph with n vertices can have up to n(n − 1)/2 edges. Most real graphs have nowhere near that many. Set the size and the average number of neighbours, and compare the memory
            each form takes.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={680}>
          <MemoryDemo />
        </ClientOnly>
        <Prose>
          <p>
            The matrix grows with n² whatever the graph contains. The lists grow with n + 2m, where m is the number of edges. For a sparse graph such as a road map the matrix is out of
            the question. For a small or dense graph it is compact and fast, and it has a use of its own: entry (i, j) of the matrix multiplied by itself k times counts the walks of k steps
            from i to j.
          </p>
        </Prose>
        <DeepDive title="Packing the lists: compressed sparse rows" accentColor="cyan">
          <p>
            Thousands of separate lists are scattered through memory. If the graph no longer changes, join them end to end in one array, and keep a second array saying where each vertex’s
            part begins. The neighbours of u are then the slots from start[u] up to start[u + 1], one contiguous run that a processor reads quickly.
          </p>
          <p>
            This is the compressed sparse row format. It comes from numerical work on large matrices that are mostly zeros, and a graph is such a matrix. The price is that adding one edge
            means shifting everything after it. Libraries for large graphs and for machine learning on graphs commonly use it.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="The Same Search, Counted">
          <p>
            Join two words if they stand next to each other somewhere in the first chapter of Alice’s Adventures in Wonderland. Breadth-first search then finds the shortest chain between any
            two words, and the demo counts what it reads in each form.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={640}>
          <WordGraphDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="cost of a search"
          statement={<>Breadth-first search of a connected graph with n vertices and m edges reads 2m entries of adjacency lists, and n² cells of an adjacency matrix.</>}
        >
          <p>
            The search handles each vertex once, when it leaves the queue, and then looks at everything that might be a neighbour. With lists it reads that vertex’s list. Each edge {'{u, v}'} is
            in the list of u and the list of v, so the lists have 2m entries together. With a matrix it reads a full row of n cells, for each of the n vertices.
          </p>
        </TheoremProof>
        <Prose>
          <p>
            Counting the vertices too, the search takes O(n + m) time with lists, which is as good as reading the input once. The algorithm is the same in both cases. Only the data structure
            changed, and it decides the running time. The searches themselves are in{' '}
            <ModuleLink href="/algorithms/graph-search">Algorithms: Graph Search</ModuleLink>.
          </p>
        </Prose>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>An adjacency matrix tests an edge in one step and needs n² cells; adjacency lists need space for n + 2m entries and list neighbours directly.</li>
          <li>Most large graphs are sparse, and lists are the usual choice; a bit matrix wins for small or dense graphs.</li>
          <li>Breadth-first search reads 2m list entries, or n² matrix cells.</li>
          <li>Packing the lists into two arrays saves memory and time when the graph does not change.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also: <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> and <ModuleLink href="/algorithms/shortest-paths">Algorithms: Shortest Paths</ModuleLink>.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
