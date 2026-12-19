'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

/**
 * Dynkin Diagram Builder. Add nodes, drag edges between them,
 * cycle bond multiplicity (single/double/triple). Real-time classification
 * engine. Particle burst celebration on valid Dynkin diagram recognition.
 */
type DynkinNode = { x: number; y: number; id: number };
type DynkinEdge = { from: number; to: number; multiplicity: 1 | 2 | 3 };

const PRESETS: Record<string, { nodes: [number, number][]; edges: [number, number, 1 | 2 | 3][] }> = {
  'A\u2081': { nodes: [[200, 210]], edges: [] },
  'A\u2082': { nodes: [[200, 210], [350, 210]], edges: [[0, 1, 1]] },
  'A\u2083': { nodes: [[150, 210], [300, 210], [450, 210]], edges: [[0, 1, 1], [1, 2, 1]] },
  'B\u2082': { nodes: [[200, 210], [400, 210]], edges: [[0, 1, 2]] },
  'G\u2082': { nodes: [[200, 210], [400, 210]], edges: [[0, 1, 3]] },
  'D\u2084': {
    nodes: [[150, 210], [300, 210], [450, 140], [450, 280]],
    edges: [[0, 1, 1], [1, 2, 1], [1, 3, 1]],
  },
  'E\u2086': {
    nodes: [[100, 210], [200, 210], [300, 210], [400, 210], [500, 210], [300, 120]],
    edges: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [2, 5, 1]],
  },
  'F\u2084': {
    nodes: [[120, 210], [250, 210], [380, 210], [510, 210]],
    edges: [[0, 1, 1], [1, 2, 2], [2, 3, 1]],
  },
};

export function DynkinDiagramBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const nextId = useRef(0);
  const [nodes, setNodes] = useState<DynkinNode[]>([]);
  const [edges, setEdges] = useState<DynkinEdge[]>([]);
  const [draggingNode, setDraggingNode] = useState<number | null>(null);
  const [edgeStart, setEdgeStart] = useState<number | null>(null);
  const [classification, setClassification] = useState<string>('(empty)');
  const [particles, setParticles] = useState<{ x: number; y: number; vx: number; vy: number; life: number }[]>([]);
  const prevClassRef = useRef<string>('(empty)');
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const WIDTH = 650;
  const HEIGHT = 420;
  const NODE_RADIUS = 16;

  const classify = useCallback((ns: DynkinNode[], es: DynkinEdge[]): string => {
    const n = ns.length;
    if (n === 0) return '(empty)';
    if (n === 1 && es.length === 0) return 'A\u2081';

    // Build adjacency
    const adj: Map<number, { to: number; mult: number }[]> = new Map();
    for (const node of ns) adj.set(node.id, []);
    for (const e of es) {
      adj.get(e.from)?.push({ to: e.to, mult: e.multiplicity });
      adj.get(e.to)?.push({ to: e.from, mult: e.multiplicity });
    }

    // Check connected
    const visited = new Set<number>();
    const queue = [ns[0].id];
    visited.add(ns[0].id);
    while (queue.length) {
      const cur = queue.shift()!;
      for (const nb of adj.get(cur) || []) {
        if (!visited.has(nb.to)) {
          visited.add(nb.to);
          queue.push(nb.to);
        }
      }
    }
    if (visited.size !== n) return 'Disconnected';

    // Degree analysis
    const degrees = ns.map((nd) => (adj.get(nd.id) || []).length);
    const maxDeg = Math.max(...degrees);
    const allSingle = es.every((e) => e.multiplicity === 1);
    const hasDouble = es.some((e) => e.multiplicity === 2);
    const hasTriple = es.some((e) => e.multiplicity === 3);
    const branchNodes = degrees.filter((d) => d >= 3).length;

    // Simple chain (all degree <= 2, no branching)
    if (maxDeg <= 2 && branchNodes === 0) {
      if (allSingle) return `A\u2099 (n=${n})`;
      if (hasTriple && n === 2) return 'G\u2082';
      if (hasDouble && n === 2) return 'B\u2082 / C\u2082';
      if (hasDouble) {
        const doubleEdges = es.filter((e) => e.multiplicity === 2);
        if (doubleEdges.length > 1) return 'Unknown type';
        const doubleEdge = doubleEdges[0];
        const fromDeg = (adj.get(doubleEdge.from) || []).length;
        const toDeg = (adj.get(doubleEdge.to) || []).length;
        // F4: the double bond joins the two middle nodes of a 4-chain
        if (n === 4 && fromDeg === 2 && toDeg === 2) return 'F\u2084';
        // B_n and C_n share the same undirected diagram: double bond at the end
        if (fromDeg === 1 || toDeg === 1) return `B\u2099 / C\u2099 (n=${n})`;
        // A double bond in the interior of a longer chain is not a finite type
        return 'Unknown type';
      }
    }

    // Branching
    if (branchNodes === 1 && allSingle) {
      const branchNode = ns.find((_, i) => degrees[i] === 3);
      if (branchNode && maxDeg === 3) {
        const neighbors = adj.get(branchNode.id) || [];
        // Compute arm lengths via BFS from branch node
        const arms: number[] = [];
        for (const nb of neighbors) {
          let len = 1;
          let cur = nb.to;
          let prev = branchNode.id;
          while (true) {
            const next = (adj.get(cur) || []).find((x) => x.to !== prev);
            if (!next) break;
            prev = cur;
            cur = next.to;
            len++;
          }
          arms.push(len);
        }
        arms.sort((a, b) => a - b);

        if (arms[0] === 1 && arms[1] === 1) return `D\u2099 (n=${n})`;
        if (arms[0] === 1 && arms[1] === 2 && arms[2] === 2 && n === 6) return 'E\u2086';
        if (arms[0] === 1 && arms[1] === 2 && arms[2] === 3 && n === 7) return 'E\u2087';
        if (arms[0] === 1 && arms[1] === 2 && arms[2] === 4 && n === 8) return 'E\u2088';
      }
    }

    return 'Unknown type';
  }, []);

  // Classify whenever nodes/edges change
  useEffect(() => {
    const result = classify(nodes, edges);
    setClassification(result);

    // Fire celebration particles for valid types
    const validTypes = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const isValid = validTypes.some((t) => result.startsWith(t)) && result !== 'Unknown type' && result !== 'Disconnected';

    if (isValid && result !== prevClassRef.current) {
      const cx = WIDTH / 2;
      const cy = HEIGHT / 2;
      const newParticles = Array.from({ length: 30 }, () => {
        const angle = Math.random() * 2 * Math.PI;
        const speed = 1 + Math.random() * 3;
        return { x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1 };
      });
      setParticles(newParticles);
    }
    prevClassRef.current = result;
  }, [nodes, edges, classify]);

  const findNodeAt = useCallback(
    (mx: number, my: number): number | null => {
      for (const n of nodes) {
        if (Math.hypot(mx - n.x, my - n.y) < NODE_RADIUS + 4) return n.id;
      }
      return null;
    },
    [nodes]
  );

  const findEdge = useCallback(
    (fromId: number, toId: number): DynkinEdge | undefined => {
      return edges.find(
        (e) => (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId)
      );
    },
    [edges]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;

      const nodeId = findNodeAt(mx, my);

      if (e.shiftKey && nodeId !== null) {
        // Start edge creation
        setEdgeStart(nodeId);
        return;
      }

      if (nodeId !== null) {
        setDraggingNode(nodeId);
        return;
      }

      // Click empty space: add new node
      const newNode: DynkinNode = { x: mx, y: my, id: nextId.current++ };
      setNodes((prev) => [...prev, newNode]);
    },
    [findNodeAt]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;
      mouseRef.current = { x: mx, y: my };

      if (draggingNode !== null) {
        setNodes((prev) => prev.map((n) => (n.id === draggingNode ? { ...n, x: mx, y: my } : n)));
      }
    },
    [draggingNode]
  );

  useTouchAsMouse(canvasRef, {
    grabs: (at) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      return findNodeAt(((at.clientX - rect.left) * WIDTH) / rect.width, ((at.clientY - rect.top) * HEIGHT) / rect.height) !== null;
    },
  });

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;

      if (edgeStart !== null) {
        const targetId = findNodeAt(mx, my);
        if (targetId !== null && targetId !== edgeStart) {
          const existing = findEdge(edgeStart, targetId);
          if (existing) {
            // Cycle multiplicity
            setEdges((prev) =>
              prev.map((ed) => {
                if ((ed.from === edgeStart && ed.to === targetId) || (ed.from === targetId && ed.to === edgeStart)) {
                  const nextMult = ed.multiplicity === 3 ? 1 : ((ed.multiplicity + 1) as 1 | 2 | 3);
                  return { ...ed, multiplicity: nextMult };
                }
                return ed;
              })
            );
          } else {
            setEdges((prev) => [...prev, { from: edgeStart, to: targetId, multiplicity: 1 }]);
          }
        }
        setEdgeStart(null);
      }

      setDraggingNode(null);
    },
    [edgeStart, findNodeAt, findEdge]
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;

      const nodeId = findNodeAt(mx, my);
      if (nodeId !== null) {
        setNodes((prev) => prev.filter((n) => n.id !== nodeId));
        setEdges((prev) => prev.filter((ed) => ed.from !== nodeId && ed.to !== nodeId));
      }
    },
    [findNodeAt]
  );

  const loadPreset = useCallback((name: string) => {
    const p = PRESETS[name];
    if (!p) return;
    const newNodes = p.nodes.map(([x, y], i) => ({ x, y, id: i }));
    nextId.current = newNodes.length;
    const newEdges = p.edges.map(([from, to, mult]) => ({ from, to, multiplicity: mult }));
    setNodes(newNodes);
    setEdges(newEdges);
    setEdgeStart(null);
    setDraggingNode(null);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Dynkin Diagram Builder', 16, 28);

      // Classification
      const validTypes = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
      const isValid = validTypes.some((t) => classification.startsWith(t)) && classification !== 'Unknown type' && classification !== 'Disconnected';
      ctx.fillStyle = isValid ? '#4ade80' : 'rgba(255, 255, 255, 0.5)';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`Classification: ${classification}`, 16, 52);
      if (isValid) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.7)';
        ctx.font = '12px sans-serif';
        ctx.fillText('Valid!', 16, 70);
      }

      // Instructions
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Click: add node | Drag: move | Shift+drag: edge | Right-click: delete', 16, HEIGHT - 12);

      // Draw edges
      for (const edge of edges) {
        const fromNode = nodes.find((n) => n.id === edge.from);
        const toNode = nodes.find((n) => n.id === edge.to);
        if (!fromNode || !toNode) continue;

        const dx = toNode.x - fromNode.x;
        const dy = toNode.y - fromNode.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const nx = -dy / len;
        const ny = dx / len;

        if (edge.multiplicity === 1) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fromNode.x, fromNode.y);
          ctx.lineTo(toNode.x, toNode.y);
          ctx.stroke();
        } else if (edge.multiplicity === 2) {
          const offset = 4;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fromNode.x + nx * offset, fromNode.y + ny * offset);
          ctx.lineTo(toNode.x + nx * offset, toNode.y + ny * offset);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(fromNode.x - nx * offset, fromNode.y - ny * offset);
          ctx.lineTo(toNode.x - nx * offset, toNode.y - ny * offset);
          ctx.stroke();
        } else {
          for (let k = -1; k <= 1; k++) {
            const offset = k * 5;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(fromNode.x + nx * offset, fromNode.y + ny * offset);
            ctx.lineTo(toNode.x + nx * offset, toNode.y + ny * offset);
            ctx.stroke();
          }
        }

        // Bond label
        if (edge.multiplicity > 1) {
          const midX = (fromNode.x + toNode.x) / 2;
          const midY = (fromNode.y + toNode.y) / 2;
          ctx.fillStyle = 'rgba(255, 255, 100, 0.6)';
          ctx.font = '10px monospace';
          ctx.fillText(`x${edge.multiplicity}`, midX + nx * 14 - 6, midY + ny * 14 + 3);
        }
      }

      // Draw edge-in-progress
      if (edgeStart !== null) {
        const startNode = nodes.find((n) => n.id === edgeStart);
        if (startNode) {
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.5)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(startNode.x, startNode.y);
          ctx.lineTo(mouseRef.current.x, mouseRef.current.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Draw nodes
      for (const node of nodes) {
        // Glow
        const grd = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, NODE_RADIUS + 8);
        grd.addColorStop(0, 'rgba(244, 63, 94, 0.25)');
        grd.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(node.x, node.y, NODE_RADIUS + 8, 0, 2 * Math.PI);
        ctx.fill();

        // Node circle
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.arc(node.x, node.y, NODE_RADIUS, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner dot
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(node.x, node.y, 4, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Draw celebration particles
      setParticles((prev) =>
        prev
          .map((p) => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            vy: p.vy + 0.05,
            life: p.life - 0.02,
          }))
          .filter((p) => p.life > 0)
      );

      for (const p of particles) {
        ctx.fillStyle = `rgba(74, 222, 128, ${p.life * 0.8})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3 * p.life, 0, 2 * Math.PI);
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [nodes, edges, edgeStart, classification, particles]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          setDraggingNode(null);
          setEdgeStart(null);
        }}
        onContextMenu={handleContextMenu}
      />
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-gray-400 text-xs">Presets:</span>
          {Object.keys(PRESETS).map((name) => (
            <ActionButton onClick={() => loadPreset(name)} key={name}>
              {name}
            </ActionButton>
          ))}
          <span className="text-gray-600">|</span>
          <ActionButton
            onClick={() => {
              setNodes([]);
              setEdges([]);
              nextId.current = 0;
            }}
          >
            Clear All
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
