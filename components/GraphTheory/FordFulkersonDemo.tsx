'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, RotateCcw, Pause, SkipForward } from 'lucide-react';
import { RangeInput } from '@/components/shared/DemoControls';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
  type: 'source' | 'sink' | 'intermediate';
}

interface FlowEdge {
  id: string;
  source: string;
  target: string;
  capacity: number;
  flow: number;
}

interface AlgorithmState {
  phase: 'idle' | 'finding-path' | 'found-path' | 'augmenting' | 'complete';
  currentPath: string[];
  bottleneck: number;
  visited: Set<string>;
  iteration: number;
}

const INITIAL_VERTICES: Vertex[] = [
  { id: 's', x: 50, y: 140, label: 'S', type: 'source' },
  { id: 'a', x: 150, y: 60, label: 'A', type: 'intermediate' },
  { id: 'b', x: 150, y: 220, label: 'B', type: 'intermediate' },
  { id: 'c', x: 280, y: 60, label: 'C', type: 'intermediate' },
  { id: 'd', x: 280, y: 220, label: 'D', type: 'intermediate' },
  { id: 't', x: 350, y: 140, label: 'T', type: 'sink' },
];

const INITIAL_EDGES: FlowEdge[] = [
  { id: 'e1', source: 's', target: 'a', capacity: 10, flow: 0 },
  { id: 'e2', source: 's', target: 'b', capacity: 10, flow: 0 },
  { id: 'e3', source: 'a', target: 'c', capacity: 4, flow: 0 },
  { id: 'e4', source: 'a', target: 'b', capacity: 2, flow: 0 },
  { id: 'e5', source: 'a', target: 'd', capacity: 8, flow: 0 },
  { id: 'e6', source: 'b', target: 'd', capacity: 9, flow: 0 },
  { id: 'e7', source: 'c', target: 't', capacity: 10, flow: 0 },
  { id: 'e8', source: 'd', target: 'c', capacity: 6, flow: 0 },
  { id: 'e9', source: 'd', target: 't', capacity: 10, flow: 0 },
];

/**
 * Demo 2: Ford-Fulkerson Algorithm
 * Animated step-by-step demonstration
 */
export function FordFulkersonDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  const [vertices] = useState<Vertex[]>(INITIAL_VERTICES);
  const [edges, setEdges] = useState<FlowEdge[]>(INITIAL_EDGES);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(1000);

  const [state, setState] = useState<AlgorithmState>({
    phase: 'idle',
    currentPath: [],
    bottleneck: 0,
    visited: new Set(),
    iteration: 0,
  });

  const [history, setHistory] = useState<
    { path: string[]; bottleneck: number; flowAfter: number }[]
  >([]);

  const canvasWidth = 400;
  const canvasHeight = 280;
  const vertexRadius = 22;

  // Calculate total flow
  const totalFlow = edges
    .filter((e) => e.source === 's')
    .reduce((sum, e) => sum + e.flow, 0);

  // Build residual graph
  const buildResidualGraph = useCallback((): Map<string, Map<string, number>> => {
    const residual = new Map<string, Map<string, number>>();

    // Initialize
    vertices.forEach((v) => residual.set(v.id, new Map()));

    // Add forward edges (capacity - flow) and backward edges (flow)
    edges.forEach((edge) => {
      const forward = edge.capacity - edge.flow;
      const backward = edge.flow;

      if (forward > 0) {
        residual.get(edge.source)!.set(edge.target, forward);
      }
      if (backward > 0) {
        residual.get(edge.target)!.set(edge.source, backward);
      }
    });

    return residual;
  }, [vertices, edges]);

  // Find augmenting path using BFS
  const findAugmentingPath = useCallback((): {
    path: string[];
    bottleneck: number;
  } | null => {
    const residual = buildResidualGraph();
    const parent = new Map<string, string>();
    const visited = new Set<string>(['s']);
    const queue = ['s'];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === 't') break;

      const neighbors = residual.get(current);
      if (neighbors) {
        for (const [next, cap] of neighbors) {
          if (!visited.has(next) && cap > 0) {
            visited.add(next);
            parent.set(next, current);
            queue.push(next);
          }
        }
      }
    }

    if (!parent.has('t')) return null;

    // Reconstruct path
    const path: string[] = [];
    let current = 't';
    let bottleneck = Infinity;

    while (current !== 's') {
      path.unshift(current);
      const prev = parent.get(current)!;
      const cap = residual.get(prev)?.get(current) || 0;
      bottleneck = Math.min(bottleneck, cap);
      current = prev;
    }
    path.unshift('s');

    return { path, bottleneck };
  }, [buildResidualGraph]);

  // Augment flow along path
  const augmentFlow = useCallback(
    (path: string[], bottleneck: number) => {
      setEdges((prevEdges) => {
        const newEdges = [...prevEdges];

        for (let i = 0; i < path.length - 1; i++) {
          const from = path[i];
          const to = path[i + 1];

          // Check forward edge
          const forwardIdx = newEdges.findIndex(
            (e) => e.source === from && e.target === to
          );
          if (forwardIdx !== -1) {
            newEdges[forwardIdx] = {
              ...newEdges[forwardIdx],
              flow: newEdges[forwardIdx].flow + bottleneck,
            };
          } else {
            // Must be backward edge - reduce flow
            const backwardIdx = newEdges.findIndex(
              (e) => e.source === to && e.target === from
            );
            if (backwardIdx !== -1) {
              newEdges[backwardIdx] = {
                ...newEdges[backwardIdx],
                flow: newEdges[backwardIdx].flow - bottleneck,
              };
            }
          }
        }

        return newEdges;
      });
    },
    []
  );

  // Run algorithm step by step
  const runAlgorithm = useCallback(async () => {
    setIsAnimating(true);
    setIsPaused(false);
    let iteration = 0;

    const delay = () =>
      new Promise<void>((resolve) => {
        const checkPause = () => {
          if (!isPaused) {
            animationRef.current = window.setTimeout(resolve, speed);
          } else {
            animationRef.current = window.setTimeout(checkPause, 100);
          }
        };
        checkPause();
      });

    while (true) {
      // Phase 1: Finding path
      setState((prev) => ({
        ...prev,
        phase: 'finding-path',
        currentPath: [],
        visited: new Set(['s']),
        iteration: iteration + 1,
      }));

      await delay();

      const result = findAugmentingPath();

      if (!result) {
        // No more augmenting paths
        setState((prev) => ({
          ...prev,
          phase: 'complete',
          currentPath: [],
        }));
        break;
      }

      // Phase 2: Show found path
      setState((prev) => ({
        ...prev,
        phase: 'found-path',
        currentPath: result.path,
        bottleneck: result.bottleneck,
      }));

      await delay();

      // Phase 3: Augment flow
      setState((prev) => ({
        ...prev,
        phase: 'augmenting',
      }));

      augmentFlow(result.path, result.bottleneck);

      // Record history
      const newFlow = edges
        .filter((e) => e.source === 's')
        .reduce((sum, e) => sum + e.flow, 0) + result.bottleneck;

      setHistory((prev) => [
        ...prev,
        { path: result.path, bottleneck: result.bottleneck, flowAfter: newFlow },
      ]);

      await delay();

      iteration++;
    }

    setIsAnimating(false);
  }, [findAugmentingPath, augmentFlow, speed, isPaused, edges]);

  // Step through one iteration
  const stepOnce = useCallback(() => {
    if (state.phase === 'complete') return;

    const result = findAugmentingPath();

    if (!result) {
      setState((prev) => ({
        ...prev,
        phase: 'complete',
        currentPath: [],
      }));
      return;
    }

    setState((prev) => ({
      ...prev,
      phase: 'found-path',
      currentPath: result.path,
      bottleneck: result.bottleneck,
      iteration: prev.iteration + 1,
    }));

    // Augment after showing path
    setTimeout(() => {
      augmentFlow(result.path, result.bottleneck);

      const newFlow =
        edges
          .filter((e) => e.source === 's')
          .reduce((sum, e) => sum + e.flow, 0) + result.bottleneck;

      setHistory((prev) => [
        ...prev,
        { path: result.path, bottleneck: result.bottleneck, flowAfter: newFlow },
      ]);

      setState((prev) => ({
        ...prev,
        phase: 'idle',
        currentPath: [],
      }));
    }, 500);
  }, [state.phase, findAugmentingPath, augmentFlow, edges]);

  // Reset
  const handleReset = () => {
    if (animationRef.current) {
      clearTimeout(animationRef.current);
    }
    setEdges(INITIAL_EDGES);
    setState({
      phase: 'idle',
      currentPath: [],
      bottleneck: 0,
      visited: new Set(),
      iteration: 0,
    });
    setHistory([]);
    setIsAnimating(false);
    setIsPaused(false);
  };

  // Draw arrowhead
  const drawArrow = (
    ctx: CanvasRenderingContext2D,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    radius: number
  ) => {
    const angle = Math.atan2(toY - fromY, toX - fromX);
    const endX = toX - radius * Math.cos(angle);
    const endY = toY - radius * Math.sin(angle);

    const arrowLength = 10;
    const arrowAngle = Math.PI / 6;

    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX - arrowLength * Math.cos(angle - arrowAngle),
      endY - arrowLength * Math.sin(angle - arrowAngle)
    );
    ctx.lineTo(
      endX - arrowLength * Math.cos(angle + arrowAngle),
      endY - arrowLength * Math.sin(angle + arrowAngle)
    );
    ctx.closePath();
    ctx.fill();
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Check if edge is on current path
    const isOnPath = (source: string, target: string): boolean => {
      const path = state.currentPath;
      for (let i = 0; i < path.length - 1; i++) {
        if (path[i] === source && path[i + 1] === target) return true;
        // Also check reverse (for backward edges in residual)
        if (path[i] === target && path[i + 1] === source) return true;
      }
      return false;
    };

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      const onPath = isOnPath(edge.source, edge.target);
      const isSaturated = edge.flow === edge.capacity && edge.flow > 0;

      // Edge line
      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = onPath
        ? '#F59E0B'
        : isSaturated
          ? '#10B981'
          : '#94A3B8';
      ctx.lineWidth = onPath ? 5 : 3;
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = ctx.strokeStyle;
      drawArrow(ctx, source.x, source.y, target.x, target.y, vertexRadius);

      // Flow/capacity label
      const midX = (source.x + target.x) / 2;
      const midY = (source.y + target.y) / 2;
      const angle = Math.atan2(target.y - source.y, target.x - source.x);
      const offsetX = -12 * Math.sin(angle);
      const offsetY = 12 * Math.cos(angle);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(midX + offsetX - 18, midY + offsetY - 9, 36, 18);

      ctx.fillStyle = onPath
        ? '#D97706'
        : isSaturated
          ? '#059669'
          : '#64748B';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${edge.flow}/${edge.capacity}`, midX + offsetX, midY + offsetY);
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const onPath = state.currentPath.includes(vertex.id);

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (vertex.type === 'source') {
        ctx.fillStyle = '#0EA5E9';
      } else if (vertex.type === 'sink') {
        ctx.fillStyle = '#8B5CF6';
      } else {
        ctx.fillStyle = onPath ? '#F59E0B' : '#64748B';
      }
      ctx.fill();

      ctx.strokeStyle = onPath ? '#B45309' : '#374151';
      ctx.lineWidth = onPath ? 4 : 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, state]);

  return (
    <div>
      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950 rounded-lg p-3 border-2 border-amber-200 dark:border-amber-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Ford-Fulkerson algorithm visualization"
          />
        </div>
      </div>

      {/* Algorithm state */}
      <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-lg border border-amber-200 dark:border-amber-800 mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="font-semibold text-amber-900 dark:text-amber-200">
            Iteration: {state.iteration}
          </span>
          <span className="text-amber-700 dark:text-amber-400">
            Phase:{' '}
            {state.phase === 'idle'
              ? 'Ready'
              : state.phase === 'finding-path'
                ? 'Finding augmenting path...'
                : state.phase === 'found-path'
                  ? 'Path found!'
                  : state.phase === 'augmenting'
                    ? 'Augmenting flow...'
                    : 'Complete - Max flow found!'}
          </span>
        </div>
        {state.currentPath.length > 0 && (
          <div className="text-sm">
            <span className="text-amber-800 dark:text-amber-300">
              Path: {state.currentPath.map((id) => vertices.find((v) => v.id === id)?.label).join(' → ')}
            </span>
            <span className="ml-4 text-amber-700 dark:text-amber-400">
              Bottleneck: {state.bottleneck}
            </span>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-sky-50 dark:bg-sky-900/30 rounded-lg text-center">
          <div className="text-2xl font-bold text-sky-600 dark:text-sky-400">{totalFlow}</div>
          <div className="text-xs text-sky-700 dark:text-sky-300">Current Flow</div>
        </div>
        <div className="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-lg text-center">
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
            {state.iteration}
          </div>
          <div className="text-xs text-amber-700 dark:text-amber-300">Iterations</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            state.phase === 'complete'
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-gray-50 dark:bg-gray-700'
          }`}
        >
          <div
            className={`text-lg font-bold ${
              state.phase === 'complete'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-muted-foreground'
            }`}
          >
            {state.phase === 'complete' ? 'Max Flow!' : 'Running...'}
          </div>
          <div className="text-xs text-muted-foreground">Status</div>
        </div>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg max-h-32 overflow-y-auto">
          <div className="text-sm font-semibold text-foreground/80 mb-2">
            Augmentation History
          </div>
          {history.map((h, i) => (
            <div key={i} className="text-xs text-muted-foreground mb-1">
              {i + 1}. Path: {h.path.map((id) => vertices.find((v) => v.id === id)?.label).join('→')}{' '}
              | +{h.bottleneck} → Total: {h.flowAfter}
            </div>
          ))}
        </div>
      )}

      {/* Speed control */}
      <div className="flex items-center justify-center gap-4 mb-6">
        <span className="text-sm text-muted-foreground">Speed:</span>
        <RangeInput
          min={200}
          max={2000}
          step={200}
          value={2200 - speed}
          onChange={(e) => setSpeed(2200 - Number(e.target.value))}
          className="w-32"
          disabled={isAnimating}
        />
        <span className="text-sm text-muted-foreground w-12">
          {speed < 600 ? 'Fast' : speed < 1200 ? 'Med' : 'Slow'}
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        {!isAnimating ? (
          <button
            onClick={runAlgorithm}
            disabled={state.phase === 'complete'}
            className="flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
          >
            <Play className="w-5 h-5" />
            Run Algorithm
          </button>
        ) : (
          <button
            onClick={() => setIsPaused(!isPaused)}
            className="flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg transition-colors"
          >
            {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
            {isPaused ? 'Resume' : 'Pause'}
          </button>
        )}
        <button
          onClick={stepOnce}
          disabled={isAnimating || state.phase === 'complete'}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 disabled:opacity-50 text-foreground/80 font-semibold rounded-lg transition-colors"
        >
          <SkipForward className="w-5 h-5" />
          Step
        </button>
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 text-foreground/80 font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>

    </div>
  );
}
