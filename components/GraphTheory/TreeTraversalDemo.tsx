'use client';

import React, { useState, useRef, useEffect } from 'react';
import { RotateCcw, Play } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface TreeNode {
  id: string;
  label: string;
  x: number;
  y: number;
  children: string[];
}

/**
 * Demo 3: Tree Traversal Visualizer
 * Animate BFS and DFS traversals
 */
export function TreeTraversalDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Tree structure (stored as adjacency)
  const [nodes] = useState<TreeNode[]>([
    { id: 'a', label: 'A', x: 200, y: 40, children: ['b', 'c'] },
    { id: 'b', label: 'B', x: 120, y: 100, children: ['d', 'e'] },
    { id: 'c', label: 'C', x: 280, y: 100, children: ['f'] },
    { id: 'd', label: 'D', x: 70, y: 160, children: [] },
    { id: 'e', label: 'E', x: 150, y: 160, children: [] },
    { id: 'f', label: 'F', x: 280, y: 160, children: ['g'] },
    { id: 'g', label: 'G', x: 280, y: 220, children: [] },
  ]);

  const [visitedOrder, setVisitedOrder] = useState<string[]>([]);
  const [currentNode, setCurrentNode] = useState<string | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [traversalType, setTraversalType] = useState<'bfs' | 'dfs'>('bfs');

  const canvasWidth = 400;
  const canvasHeight = 260;
  const nodeRadius = 22;

  // BFS traversal
  const runBFS = async () => {
    setIsAnimating(true);
    setVisitedOrder([]);
    setQueue([]);

    const visited: string[] = [];
    const q = ['a'];
    setQueue([...q]);

    await new Promise((r) => setTimeout(r, 400));

    while (q.length > 0) {
      const current = q.shift()!;
      setCurrentNode(current);
      setQueue([...q]);
      await new Promise((r) => setTimeout(r, 500));

      visited.push(current);
      setVisitedOrder([...visited]);

      const node = nodes.find((n) => n.id === current);
      if (node) {
        for (const child of node.children) {
          q.push(child);
        }
        setQueue([...q]);
      }

      await new Promise((r) => setTimeout(r, 300));
    }

    setCurrentNode(null);
    setIsAnimating(false);
  };

  // DFS traversal (pre-order)
  const runDFS = async () => {
    setIsAnimating(true);
    setVisitedOrder([]);
    setQueue([]);

    const visited: string[] = [];
    const stack = ['a'];
    setQueue([...stack]);

    await new Promise((r) => setTimeout(r, 400));

    while (stack.length > 0) {
      const current = stack.pop()!;
      setCurrentNode(current);
      setQueue([...stack]);
      await new Promise((r) => setTimeout(r, 500));

      visited.push(current);
      setVisitedOrder([...visited]);

      const node = nodes.find((n) => n.id === current);
      if (node) {
        // Push children in reverse order so leftmost is processed first
        for (let i = node.children.length - 1; i >= 0; i--) {
          stack.push(node.children[i]);
        }
        setQueue([...stack]);
      }

      await new Promise((r) => setTimeout(r, 300));
    }

    setCurrentNode(null);
    setIsAnimating(false);
  };

  // Run selected traversal
  const runTraversal = () => {
    if (traversalType === 'bfs') {
      runBFS();
    } else {
      runDFS();
    }
  };

  // Reset
  const handleReset = () => {
    setVisitedOrder([]);
    setCurrentNode(null);
    setQueue([]);
    setIsAnimating(false);
  };

  // Draw tree
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw edges
    nodes.forEach((node) => {
      node.children.forEach((childId) => {
        const child = nodes.find((n) => n.id === childId);
        if (!child) return;

        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(child.x, child.y);
        ctx.strokeStyle = '#0D9488';
        ctx.lineWidth = 3;
        ctx.stroke();
      });
    });

    // Draw nodes
    nodes.forEach((node, _index) => {
      const visitIndex = visitedOrder.indexOf(node.id);
      const isVisited = visitIndex !== -1;
      const isCurrent = node.id === currentNode;
      const isInQueue = queue.includes(node.id);

      ctx.beginPath();
      ctx.arc(node.x, node.y, nodeRadius, 0, Math.PI * 2);

      if (isCurrent) {
        ctx.fillStyle = '#F59E0B';
      } else if (isVisited) {
        ctx.fillStyle = '#10B981';
      } else if (isInQueue) {
        ctx.fillStyle = '#06B6D4';
      } else {
        ctx.fillStyle = '#94A3B8';
      }
      ctx.fill();

      ctx.strokeStyle = isCurrent ? '#D97706' : isVisited ? '#059669' : '#64748B';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.label, node.x, node.y);

      // Visit order number
      if (isVisited) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px system-ui';
        ctx.fillText(String(visitIndex + 1), node.x + nodeRadius - 5, node.y - nodeRadius + 5);
      }
    });
  }, [nodes, visitedOrder, currentNode, queue]);

  return (
    <div>
      {/* Traversal Type Selector */}
      <div className="flex gap-2 mb-6 justify-center">
        <ToggleButton
          pressed={traversalType === 'bfs'}
          onPressedChange={() => {
            setTraversalType('bfs');
            handleReset();
          }}
          size="default"
          disabled={isAnimating}
        >
          BFS (Level Order)
        </ToggleButton>
        <ToggleButton
          pressed={traversalType === 'dfs'}
          onPressedChange={() => {
            setTraversalType('dfs');
            handleReset();
          }}
          size="default"
          disabled={isAnimating}
        >
          DFS (Pre-order)
        </ToggleButton>
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Tree traversal visualization"
          />
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 justify-center mb-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-amber-500" />
          <span className="text-muted-foreground">Current</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-cyan-500" />
          <span className="text-muted-foreground">
            In {traversalType === 'bfs' ? 'Queue' : 'Stack'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-emerald-500" />
          <span className="text-muted-foreground">Visited</span>
        </div>
      </div>

      {/* Visit Order */}
      {visitedOrder.length > 0 && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6">
          <h4 className="font-semibold text-emerald-900 dark:text-emerald-200 mb-2">
            Visit Order
          </h4>
          <div className="flex gap-2 flex-wrap">
            {visitedOrder.map((id, i) => {
              const node = nodes.find((n) => n.id === id);
              return (
                <span
                  key={i}
                  className="px-3 py-1 bg-emerald-100 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-full font-mono"
                >
                  {node?.label}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Queue/Stack Display */}
      {queue.length > 0 && (
        <div className="p-4 bg-cyan-50 dark:bg-cyan-900/30 rounded-lg border border-cyan-200 dark:border-cyan-800 mb-6">
          <h4 className="font-semibold text-cyan-900 dark:text-cyan-200 mb-2">
            {traversalType === 'bfs' ? 'Queue' : 'Stack'} (next to visit)
          </h4>
          <div className="flex gap-2 flex-wrap">
            {queue.map((id, i) => {
              const node = nodes.find((n) => n.id === id);
              return (
                <span
                  key={i}
                  className="px-3 py-1 bg-cyan-100 dark:bg-cyan-800 text-cyan-800 dark:text-cyan-200 rounded-full font-mono"
                >
                  {node?.label}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        <button
          onClick={runTraversal}
          disabled={isAnimating}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          Run {traversalType.toUpperCase()}
        </button>
        <button
          onClick={handleReset}
          disabled={isAnimating}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 disabled:opacity-50 rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>

    </div>
  );
}
