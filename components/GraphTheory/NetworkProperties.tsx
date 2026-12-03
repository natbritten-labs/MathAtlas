'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { BarChart3, RefreshCw } from 'lucide-react';

interface Vertex {
  id: string;
}

interface Edge {
  source: string;
  target: string;
}

interface NetworkStats {
  name: string;
  vertexCount: number;
  edgeCount: number;
  avgDegree: number;
  clusteringCoeff: number;
  avgPathLength: number | null;
  maxDegree: number;
  minDegree: number;
}

type NetworkType = 'erdos-renyi' | 'watts-strogatz' | 'barabasi-albert' | 'regular';

/**
 * Demo 4: Network Properties Comparison
 * Analyze and compare properties of different network types
 */
export function NetworkProperties() {
  const n = 16;
  const [networks, setNetworks] = useState<Map<NetworkType, { vertices: Vertex[]; edges: Edge[] }>>(
    new Map()
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // Generate Erdős-Rényi G(n,p)
  const generateErdosRenyi = useCallback((): { vertices: Vertex[]; edges: Edge[] } => {
    const p = 0.3;
    const vertices: Vertex[] = [];
    const edges: Edge[] = [];

    for (let i = 0; i < n; i++) {
      vertices.push({ id: `v${i}` });
    }

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (Math.random() < p) {
          edges.push({ source: `v${i}`, target: `v${j}` });
        }
      }
    }

    return { vertices, edges };
  }, [n]);

  // Generate Watts-Strogatz
  const generateWattsStrogatz = useCallback((): { vertices: Vertex[]; edges: Edge[] } => {
    const k = 4;
    const beta = 0.2;
    const vertices: Vertex[] = [];
    const edges: Edge[] = [];

    for (let i = 0; i < n; i++) {
      vertices.push({ id: `v${i}` });
    }

    const edgeSet = new Set<string>();
    for (let i = 0; i < n; i++) {
      for (let j = 1; j <= k / 2; j++) {
        const neighbor = (i + j) % n;
        const key = `${Math.min(i, neighbor)}-${Math.max(i, neighbor)}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push({ source: `v${i}`, target: `v${neighbor}` });
        }
      }
    }

    // Rewire
    for (let i = 0; i < edges.length; i++) {
      if (Math.random() < beta) {
        const sourceIdx = parseInt(edges[i].source.slice(1));
        const oldTargetIdx = parseInt(edges[i].target.slice(1));

        let attempts = 0;
        let newTargetIdx: number;
        do {
          newTargetIdx = Math.floor(Math.random() * n);
          attempts++;
        } while (
          attempts < 100 &&
          (newTargetIdx === sourceIdx ||
            edgeSet.has(`${Math.min(sourceIdx, newTargetIdx)}-${Math.max(sourceIdx, newTargetIdx)}`))
        );

        if (attempts < 100) {
          edgeSet.delete(`${Math.min(sourceIdx, oldTargetIdx)}-${Math.max(sourceIdx, oldTargetIdx)}`);
          edgeSet.add(`${Math.min(sourceIdx, newTargetIdx)}-${Math.max(sourceIdx, newTargetIdx)}`);
          edges[i] = { source: `v${sourceIdx}`, target: `v${newTargetIdx}` };
        }
      }
    }

    return { vertices, edges };
  }, [n]);

  // Generate Barabási-Albert
  const generateBarabasiAlbert = useCallback((): { vertices: Vertex[]; edges: Edge[] } => {
    const m = 2;
    const vertices: Vertex[] = [];
    const edges: Edge[] = [];
    const degrees: number[] = [];

    // Start with m+1 fully connected vertices
    for (let i = 0; i <= m; i++) {
      vertices.push({ id: `v${i}` });
      degrees.push(m);
      for (let j = 0; j < i; j++) {
        edges.push({ source: `v${j}`, target: `v${i}` });
      }
    }

    // Add remaining vertices with preferential attachment
    for (let i = m + 1; i < n; i++) {
      vertices.push({ id: `v${i}` });
      degrees.push(0);

      const totalDegree = degrees.slice(0, i).reduce((a, b) => a + b, 0);
      const selected = new Set<number>();

      while (selected.size < m) {
        let r = Math.random() * totalDegree;
        for (let j = 0; j < i; j++) {
          r -= degrees[j];
          if (r <= 0 && !selected.has(j)) {
            selected.add(j);
            edges.push({ source: `v${j}`, target: `v${i}` });
            degrees[j]++;
            degrees[i]++;
            break;
          }
        }
      }
    }

    return { vertices, edges };
  }, [n]);

  // Generate Regular graph (ring lattice)
  const generateRegular = useCallback((): { vertices: Vertex[]; edges: Edge[] } => {
    const k = 4;
    const vertices: Vertex[] = [];
    const edges: Edge[] = [];

    for (let i = 0; i < n; i++) {
      vertices.push({ id: `v${i}` });
    }

    const edgeSet = new Set<string>();
    for (let i = 0; i < n; i++) {
      for (let j = 1; j <= k / 2; j++) {
        const neighbor = (i + j) % n;
        const key = `${Math.min(i, neighbor)}-${Math.max(i, neighbor)}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push({ source: `v${i}`, target: `v${neighbor}` });
        }
      }
    }

    return { vertices, edges };
  }, [n]);

  // Compute network statistics
  const computeStats = useCallback(
    (name: string, vertices: Vertex[], edges: Edge[]): NetworkStats => {
      const adj = new Map<string, Set<string>>();
      vertices.forEach((v) => adj.set(v.id, new Set()));
      edges.forEach((e) => {
        adj.get(e.source)?.add(e.target);
        adj.get(e.target)?.add(e.source);
      });

      const degrees = vertices.map((v) => adj.get(v.id)?.size || 0);
      const avgDegree = degrees.reduce((a, b) => a + b, 0) / vertices.length;
      const maxDegree = Math.max(...degrees);
      const minDegree = Math.min(...degrees);

      // Clustering coefficient
      let totalClustering = 0;
      let clusterCount = 0;
      vertices.forEach((v) => {
        const neighbors = Array.from(adj.get(v.id) || []);
        const k = neighbors.length;
        if (k < 2) return;

        let triangles = 0;
        for (let i = 0; i < k; i++) {
          for (let j = i + 1; j < k; j++) {
            if (adj.get(neighbors[i])?.has(neighbors[j])) triangles++;
          }
        }
        totalClustering += (2 * triangles) / (k * (k - 1));
        clusterCount++;
      });
      const clusteringCoeff = clusterCount > 0 ? totalClustering / clusterCount : 0;

      // Average path length (BFS)
      let totalDistance = 0;
      let pairs = 0;
      for (const start of vertices) {
        const dist = new Map<string, number>();
        dist.set(start.id, 0);
        const queue = [start.id];

        while (queue.length > 0) {
          const current = queue.shift()!;
          const currentDist = dist.get(current)!;

          adj.get(current)?.forEach((neighbor) => {
            if (!dist.has(neighbor)) {
              dist.set(neighbor, currentDist + 1);
              queue.push(neighbor);
            }
          });
        }

        dist.forEach((d, id) => {
          if (id !== start.id) {
            totalDistance += d;
            pairs++;
          }
        });
      }

      const avgPathLength = pairs > 0 ? totalDistance / pairs : null;

      return {
        name,
        vertexCount: vertices.length,
        edgeCount: edges.length,
        avgDegree,
        clusteringCoeff,
        avgPathLength,
        maxDegree,
        minDegree,
      };
    },
    []
  );

  // Generate all networks
  const generateAll = useCallback(() => {
    setIsGenerating(true);

    setTimeout(() => {
      const newNetworks = new Map<NetworkType, { vertices: Vertex[]; edges: Edge[] }>();
      newNetworks.set('erdos-renyi', generateErdosRenyi());
      newNetworks.set('watts-strogatz', generateWattsStrogatz());
      newNetworks.set('barabasi-albert', generateBarabasiAlbert());
      newNetworks.set('regular', generateRegular());
      setNetworks(newNetworks);
      setIsGenerating(false);
    }, 100);
  }, [generateErdosRenyi, generateWattsStrogatz, generateBarabasiAlbert, generateRegular]);

  // Initial generation
  React.useEffect(() => {
    generateAll();
  }, [generateAll]);

  // Compute stats for all networks
  const allStats = useMemo(() => {
    const stats: NetworkStats[] = [];
    const nameMap: Record<NetworkType, string> = {
      'erdos-renyi': 'Erdős-Rényi',
      'watts-strogatz': 'Watts-Strogatz',
      'barabasi-albert': 'Barabási-Albert',
      regular: 'Regular Lattice',
    };

    (['erdos-renyi', 'watts-strogatz', 'barabasi-albert', 'regular'] as NetworkType[]).forEach(
      (type) => {
        const network = networks.get(type);
        if (network) {
          stats.push(computeStats(nameMap[type], network.vertices, network.edges));
        }
      }
    );

    return stats;
  }, [networks, computeStats]);

  // Find max values for scaling bars
  const maxClustering = Math.max(...allStats.map((s) => s.clusteringCoeff), 0.001);
  const maxPath = Math.max(...allStats.map((s) => s.avgPathLength || 0), 0.001);
  const maxEdges = Math.max(...allStats.map((s) => s.edgeCount), 1);

  return (
    <div>
      {/* Generate button */}
      <div className="flex justify-center mb-6">
        <button
          onClick={generateAll}
          disabled={isGenerating}
          className="flex items-center gap-2 px-6 py-3 bg-fuchsia-600 hover:bg-fuchsia-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
        >
          <RefreshCw className={`w-5 h-5 ${isGenerating ? 'animate-spin' : ''}`} />
          Generate All Networks
        </button>
      </div>

      {/* Comparison table */}
      {allStats.length > 0 && (
        <div className="overflow-x-auto mb-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-2 text-foreground/80 font-semibold">
                  Network Type
                </th>
                <th className="text-center py-3 px-2 text-foreground/80 font-semibold">
                  Edges
                </th>
                <th className="text-center py-3 px-2 text-foreground/80 font-semibold">
                  Avg Degree
                </th>
                <th className="text-center py-3 px-2 text-foreground/80 font-semibold">
                  Clustering
                </th>
                <th className="text-center py-3 px-2 text-foreground/80 font-semibold">
                  Avg Path
                </th>
                <th className="text-center py-3 px-2 text-foreground/80 font-semibold">
                  Degree Range
                </th>
              </tr>
            </thead>
            <tbody>
              {allStats.map((stats, i) => (
                <tr
                  key={stats.name}
                  className={
                    i % 2 === 0 ? 'bg-gray-50 dark:bg-gray-700/50' : 'bg-card'
                  }
                >
                  <td className="py-3 px-2 font-medium text-foreground">
                    {stats.name}
                  </td>
                  <td className="py-3 px-2 text-center text-muted-foreground">
                    {stats.edgeCount}
                  </td>
                  <td className="py-3 px-2 text-center text-muted-foreground">
                    {stats.avgDegree.toFixed(2)}
                  </td>
                  <td className="py-3 px-2 text-center text-fuchsia-600 dark:text-fuchsia-400 font-semibold">
                    {stats.clusteringCoeff.toFixed(3)}
                  </td>
                  <td className="py-3 px-2 text-center text-indigo-600 dark:text-indigo-400 font-semibold">
                    {stats.avgPathLength?.toFixed(2) || '-'}
                  </td>
                  <td className="py-3 px-2 text-center text-muted-foreground">
                    {stats.minDegree} - {stats.maxDegree}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Visual comparison - Clustering */}
      {allStats.length > 0 && (
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div className="p-4 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg border border-fuchsia-200 dark:border-fuchsia-800">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-fuchsia-600 dark:text-fuchsia-400" />
              <span className="font-semibold text-fuchsia-900 dark:text-fuchsia-200">
                Clustering Coefficient
              </span>
            </div>
            <div className="space-y-3">
              {allStats.map((stats) => (
                <div key={stats.name} className="flex items-center gap-3">
                  <div className="w-28 text-xs text-muted-foreground truncate">
                    {stats.name}
                  </div>
                  <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-4 overflow-hidden">
                    <div
                      className="bg-fuchsia-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${(stats.clusteringCoeff / maxClustering) * 100}%` }}
                    ></div>
                  </div>
                  <div className="w-12 text-xs font-mono text-muted-foreground">
                    {stats.clusteringCoeff.toFixed(3)}
                  </div>
                </div>
              ))}
            </div>
            <div className="text-xs text-muted-foreground mt-3">
              Higher = more triangles (local connectivity)
            </div>
          </div>

          <div className="p-4 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg border border-indigo-200 dark:border-indigo-800">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span className="font-semibold text-indigo-900 dark:text-indigo-200">
                Average Path Length
              </span>
            </div>
            <div className="space-y-3">
              {allStats.map((stats) => (
                <div key={stats.name} className="flex items-center gap-3">
                  <div className="w-28 text-xs text-muted-foreground truncate">
                    {stats.name}
                  </div>
                  <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-4 overflow-hidden">
                    <div
                      className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${((stats.avgPathLength || 0) / maxPath) * 100}%`,
                      }}
                    ></div>
                  </div>
                  <div className="w-12 text-xs font-mono text-muted-foreground">
                    {stats.avgPathLength?.toFixed(2) || '-'}
                  </div>
                </div>
              ))}
            </div>
            <div className="text-xs text-muted-foreground mt-3">
              Lower = shorter distances between vertices
            </div>
          </div>
        </div>
      )}

      {/* Edge count comparison */}
      {allStats.length > 0 && (
        <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg mb-6">
          <div className="font-semibold text-foreground mb-3">
            Edge Count Comparison (n = {n})
          </div>
          <div className="space-y-2">
            {allStats.map((stats) => (
              <div key={stats.name} className="flex items-center gap-3">
                <div className="w-32 text-sm text-muted-foreground">{stats.name}</div>
                <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded h-5 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded transition-all duration-500"
                    style={{ width: `${(stats.edgeCount / maxEdges) * 100}%` }}
                  ></div>
                </div>
                <div className="w-10 text-sm font-mono text-muted-foreground">
                  {stats.edgeCount}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
