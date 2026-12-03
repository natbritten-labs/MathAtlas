/**
 * Cayley diagram layout algorithms
 */

import { compose, generateGroup, toCycleNotation, type Permutation } from '@/lib/galois/groups';
import type { CayleyDiagram, CayleyDiagramNode, CayleyDiagramEdge } from './types';

const GENERATOR_COLORS = [
  '#0d9488', // teal-600
  '#f59e0b', // amber-500
  '#ef4444', // red-500
  '#8b5cf6', // violet-500
  '#3b82f6', // blue-500
  '#ec4899', // pink-500
];

/**
 * Build a Cayley diagram using BFS from identity with circular layout
 */
export function buildCayleyDiagram(
  generators: Permutation[],
  generatorLabels?: string[],
): CayleyDiagram {
  const elements = generateGroup(generators);
  const indexOf = new Map<string, number>();
  elements.forEach((el, i) => indexOf.set(el.join(','), i));

  const labels = generatorLabels || generators.map((_, i) => String.fromCharCode(97 + i));

  // Circular layout
  const nodes: CayleyDiagramNode[] = elements.map((el, i) => {
    const angle = (2 * Math.PI * i) / elements.length - Math.PI / 2;
    const radius = 150;
    return {
      id: i,
      label: i === 0 ? 'e' : toCycleNotation(el),
      x: 200 + radius * Math.cos(angle),
      y: 200 + radius * Math.sin(angle),
      element: el,
    };
  });

  const edges: CayleyDiagramEdge[] = [];
  for (let i = 0; i < elements.length; i++) {
    for (let g = 0; g < generators.length; g++) {
      const product = compose(elements[i], generators[g]);
      const targetIdx = indexOf.get(product.join(','));
      if (targetIdx !== undefined) {
        edges.push({
          from: i,
          to: targetIdx,
          generator: g,
          label: labels[g],
        });
      }
    }
  }

  return {
    nodes,
    edges,
    generators: labels.map((label, i) => ({
      label,
      color: GENERATOR_COLORS[i % GENERATOR_COLORS.length],
    })),
  };
}

/**
 * BFS traversal order for animated diagram building
 * Returns edges in BFS discovery order
 */
export function bfsTraversalOrder(diagram: CayleyDiagram): { nodeOrder: number[]; edgeOrder: number[] } {
  const visited = new Set<number>();
  const nodeOrder: number[] = [0];
  const edgeOrder: number[] = [];
  visited.add(0);

  const queue = [0];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (let i = 0; i < diagram.edges.length; i++) {
      const edge = diagram.edges[i];
      if (edge.from === current && !visited.has(edge.to)) {
        visited.add(edge.to);
        nodeOrder.push(edge.to);
        edgeOrder.push(i);
        queue.push(edge.to);
      }
    }
  }

  // Add remaining edges (non-tree edges)
  for (let i = 0; i < diagram.edges.length; i++) {
    if (!edgeOrder.includes(i)) {
      edgeOrder.push(i);
    }
  }

  return { nodeOrder, edgeOrder };
}

/**
 * Apply force-directed layout to improve node positions
 */
export function forceDirectedLayout(
  diagram: CayleyDiagram,
  iterations: number = 100,
  width: number = 400,
  height: number = 400,
): CayleyDiagram {
  const nodes = diagram.nodes.map(n => ({ ...n }));
  const k = Math.sqrt((width * height) / nodes.length);

  for (let iter = 0; iter < iterations; iter++) {
    const temp = (1 - iter / iterations) * 10;
    const dx = new Float64Array(nodes.length);
    const dy = new Float64Array(nodes.length);

    // Repulsive forces
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const ddx = nodes[i].x - nodes[j].x;
        const ddy = nodes[i].y - nodes[j].y;
        const dist = Math.max(Math.sqrt(ddx * ddx + ddy * ddy), 1);
        const force = (k * k) / dist;
        const fx = (ddx / dist) * force;
        const fy = (ddy / dist) * force;
        dx[i] += fx;
        dy[i] += fy;
        dx[j] -= fx;
        dy[j] -= fy;
      }
    }

    // Attractive forces (edges)
    for (const edge of diagram.edges) {
      const ddx = nodes[edge.to].x - nodes[edge.from].x;
      const ddy = nodes[edge.to].y - nodes[edge.from].y;
      const dist = Math.max(Math.sqrt(ddx * ddx + ddy * ddy), 1);
      const force = (dist * dist) / k;
      const fx = (ddx / dist) * force;
      const fy = (ddy / dist) * force;
      dx[edge.from] += fx;
      dy[edge.from] += fy;
      dx[edge.to] -= fx;
      dy[edge.to] -= fy;
    }

    // Apply with temperature
    for (let i = 0; i < nodes.length; i++) {
      const dlen = Math.max(Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]), 1);
      nodes[i].x += (dx[i] / dlen) * Math.min(dlen, temp);
      nodes[i].y += (dy[i] / dlen) * Math.min(dlen, temp);
      // Keep in bounds
      nodes[i].x = Math.max(30, Math.min(width - 30, nodes[i].x));
      nodes[i].y = Math.max(30, Math.min(height - 30, nodes[i].y));
    }
  }

  return { ...diagram, nodes };
}
