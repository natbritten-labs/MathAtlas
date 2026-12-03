'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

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

interface Preset {
  name: string;
  vertices: Vertex[];
  edges: FlowEdge[];
}

const PRESETS: Preset[] = [
  {
    name: 'Simple Path',
    vertices: [
      { id: 's', x: 60, y: 140, label: 'S', type: 'source' },
      { id: 'a', x: 200, y: 140, label: 'A', type: 'intermediate' },
      { id: 't', x: 340, y: 140, label: 'T', type: 'sink' },
    ],
    edges: [
      { id: 'e1', source: 's', target: 'a', capacity: 10, flow: 0 },
      { id: 'e2', source: 'a', target: 't', capacity: 8, flow: 0 },
    ],
  },
  {
    name: 'Diamond',
    vertices: [
      { id: 's', x: 60, y: 140, label: 'S', type: 'source' },
      { id: 'a', x: 200, y: 60, label: 'A', type: 'intermediate' },
      { id: 'b', x: 200, y: 220, label: 'B', type: 'intermediate' },
      { id: 't', x: 340, y: 140, label: 'T', type: 'sink' },
    ],
    edges: [
      { id: 'e1', source: 's', target: 'a', capacity: 10, flow: 0 },
      { id: 'e2', source: 's', target: 'b', capacity: 10, flow: 0 },
      { id: 'e3', source: 'a', target: 't', capacity: 10, flow: 0 },
      { id: 'e4', source: 'b', target: 't', capacity: 10, flow: 0 },
      { id: 'e5', source: 'a', target: 'b', capacity: 5, flow: 0 },
    ],
  },
  {
    name: 'Complex',
    vertices: [
      { id: 's', x: 50, y: 140, label: 'S', type: 'source' },
      { id: 'a', x: 140, y: 60, label: 'A', type: 'intermediate' },
      { id: 'b', x: 140, y: 220, label: 'B', type: 'intermediate' },
      { id: 'c', x: 260, y: 60, label: 'C', type: 'intermediate' },
      { id: 'd', x: 260, y: 220, label: 'D', type: 'intermediate' },
      { id: 't', x: 350, y: 140, label: 'T', type: 'sink' },
    ],
    edges: [
      { id: 'e1', source: 's', target: 'a', capacity: 10, flow: 0 },
      { id: 'e2', source: 's', target: 'b', capacity: 8, flow: 0 },
      { id: 'e3', source: 'a', target: 'c', capacity: 5, flow: 0 },
      { id: 'e4', source: 'a', target: 'd', capacity: 7, flow: 0 },
      { id: 'e5', source: 'b', target: 'd', capacity: 10, flow: 0 },
      { id: 'e6', source: 'c', target: 't', capacity: 8, flow: 0 },
      { id: 'e7', source: 'd', target: 't', capacity: 12, flow: 0 },
      { id: 'e8', source: 'c', target: 'd', capacity: 3, flow: 0 },
    ],
  },
];

/**
 * Demo 1: Flow Network Basics
 * Introduction to flow networks with source, sink, capacities
 */
export function FlowNetworkBasics() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices, setVertices] = useState<Vertex[]>(PRESETS[1].vertices);
  const [edges, setEdges] = useState<FlowEdge[]>(PRESETS[1].edges);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const [currentPreset, setCurrentPreset] = useState(1);

  const canvasWidth = 400;
  const canvasHeight = 280;
  const vertexRadius = 22;

  // Calculate total flow (flow out of source)
  const totalFlow = edges
    .filter((e) => e.source === 's')
    .reduce((sum, e) => sum + e.flow, 0);

  // Check flow conservation at intermediate nodes
  const checkConservation = useCallback((): {
    valid: boolean;
    violations: string[];
  } => {
    const violations: string[] = [];

    vertices.forEach((v) => {
      if (v.type !== 'intermediate') return;

      const inFlow = edges
        .filter((e) => e.target === v.id)
        .reduce((sum, e) => sum + e.flow, 0);
      const outFlow = edges
        .filter((e) => e.source === v.id)
        .reduce((sum, e) => sum + e.flow, 0);

      if (inFlow !== outFlow) {
        violations.push(`${v.label}: in=${inFlow}, out=${outFlow}`);
      }
    });

    return { valid: violations.length === 0, violations };
  }, [vertices, edges]);

  // Check capacity constraints
  const checkCapacity = useCallback((): { valid: boolean; violations: string[] } => {
    const violations: string[] = [];

    edges.forEach((e) => {
      if (e.flow > e.capacity) {
        const source = vertices.find((v) => v.id === e.source);
        const target = vertices.find((v) => v.id === e.target);
        violations.push(`${source?.label}→${target?.label}: ${e.flow}/${e.capacity}`);
      }
    });

    return { valid: violations.length === 0, violations };
  }, [vertices, edges]);

  const conservation = checkConservation();
  const capacity = checkCapacity();
  const isValidFlow = conservation.valid && capacity.valid;

  // Adjust flow on edge
  const adjustFlow = (edgeId: string, delta: number) => {
    setEdges(
      edges.map((e) => {
        if (e.id === edgeId) {
          const newFlow = Math.max(0, Math.min(e.capacity, e.flow + delta));
          return { ...e, flow: newFlow };
        }
        return e;
      })
    );
  };

  // Load preset
  const loadPreset = (index: number) => {
    setVertices(PRESETS[index].vertices);
    setEdges(PRESETS[index].edges.map((e) => ({ ...e, flow: 0 })));
    setSelectedEdge(null);
    setCurrentPreset(index);
  };

  // Reset flows
  const handleReset = () => {
    setEdges(edges.map((e) => ({ ...e, flow: 0 })));
    setSelectedEdge(null);
  };

  // Find edge at position
  const findEdgeAt = useCallback(
    (x: number, y: number): FlowEdge | undefined => {
      for (const edge of edges) {
        const source = vertices.find((v) => v.id === edge.source);
        const target = vertices.find((v) => v.id === edge.target);
        if (!source || !target) continue;

        // Calculate distance to line segment
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const length = Math.sqrt(dx * dx + dy * dy);

        // Point relative to source
        const px = x - source.x;
        const py = y - source.y;

        // Project onto edge
        const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (length * length)));
        const projX = source.x + t * dx;
        const projY = source.y + t * dy;

        const dist = Math.sqrt((x - projX) ** 2 + (y - projY) ** 2);

        if (dist < 15) return edge;
      }
      return undefined;
    },
    [vertices, edges]
  );

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvasWidth / rect.width);
    const y = (e.clientY - rect.top) * (canvasHeight / rect.height);

    const edge = findEdgeAt(x, y);
    setSelectedEdge(edge?.id || null);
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

    const arrowLength = 12;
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

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      const isSelected = edge.id === selectedEdge;
      const isSaturated = edge.flow === edge.capacity && edge.flow > 0;
      const isOverCapacity = edge.flow > edge.capacity;

      // Edge line
      const startX = source.x + vertexRadius * Math.cos(Math.atan2(target.y - source.y, target.x - source.x));
      const startY = source.y + vertexRadius * Math.sin(Math.atan2(target.y - source.y, target.x - source.x));

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isOverCapacity
        ? '#EF4444'
        : isSaturated
          ? '#10B981'
          : isSelected
            ? '#F59E0B'
            : '#94A3B8';
      ctx.lineWidth = isSelected ? 4 : 3;
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = ctx.strokeStyle;
      drawArrow(ctx, source.x, source.y, target.x, target.y, vertexRadius);

      // Flow/capacity label
      const midX = (source.x + target.x) / 2;
      const midY = (source.y + target.y) / 2;
      const angle = Math.atan2(target.y - source.y, target.x - source.x);
      const offsetX = -15 * Math.sin(angle);
      const offsetY = 15 * Math.cos(angle);

      // Background for label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(midX + offsetX - 20, midY + offsetY - 10, 40, 20);

      ctx.fillStyle = isOverCapacity
        ? '#EF4444'
        : isSaturated
          ? '#10B981'
          : '#64748B';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${edge.flow}/${edge.capacity}`, midX + offsetX, midY + offsetY);
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      // Vertex circle
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (vertex.type === 'source') {
        ctx.fillStyle = '#0EA5E9';
      } else if (vertex.type === 'sink') {
        ctx.fillStyle = '#8B5CF6';
      } else {
        ctx.fillStyle = '#F59E0B';
      }
      ctx.fill();

      ctx.strokeStyle =
        vertex.type === 'source'
          ? '#0369A1'
          : vertex.type === 'sink'
            ? '#6D28D9'
            : '#D97706';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 16px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, selectedEdge]);

  const selectedEdgeData = edges.find((e) => e.id === selectedEdge);

  return (
    <div>
      {/* Preset selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((preset, i) => (
          <ToggleButton
            pressed={currentPreset === i}
            onPressedChange={() => loadPreset(i)}
            tone="amber"
            size="default"
            key={i}
          >
            {preset.name}
          </ToggleButton>
        ))}
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950 rounded-lg p-3 border-2 border-amber-200 dark:border-amber-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Flow network visualization"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click an edge to select it, then use controls below to adjust flow
        </p>
      </div>

      {/* Edge controls */}
      {selectedEdgeData && (
        <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-lg border border-amber-200 dark:border-amber-800 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold text-amber-900 dark:text-amber-200">
                Selected Edge:{' '}
                {vertices.find((v) => v.id === selectedEdgeData.source)?.label} →{' '}
                {vertices.find((v) => v.id === selectedEdgeData.target)?.label}
              </span>
              <span className="ml-3 text-amber-700 dark:text-amber-400">
                Flow: {selectedEdgeData.flow} / Capacity: {selectedEdgeData.capacity}
              </span>
            </div>
            <div className="flex gap-2">
              <ActionButton
                primary
                tone="amber"
                size="default"
                onClick={() => adjustFlow(selectedEdgeData.id, -1)}
                className="font-bold"
              >
                -1
              </ActionButton>
              <ActionButton
                primary
                tone="amber"
                size="default"
                onClick={() => adjustFlow(selectedEdgeData.id, 1)}
                className="font-bold"
              >
                +1
              </ActionButton>
              <ActionButton
                primary
                tone="emerald"
                size="default"
                onClick={() => adjustFlow(selectedEdgeData.id, selectedEdgeData.capacity - selectedEdgeData.flow)}
                className="font-semibold"
              >
                Max
              </ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-sky-50 dark:bg-sky-900/30 rounded-lg text-center">
          <div className="text-2xl font-bold text-sky-600 dark:text-sky-400">{totalFlow}</div>
          <div className="text-xs text-sky-700 dark:text-sky-300">Total Flow</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            conservation.valid
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <div
            className={`text-lg font-bold ${
              conservation.valid
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {conservation.valid ? 'Valid' : 'Violated'}
          </div>
          <div className="text-xs text-muted-foreground">Conservation</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            capacity.valid
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <div
            className={`text-lg font-bold ${
              capacity.valid
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {capacity.valid ? 'Valid' : 'Exceeded'}
          </div>
          <div className="text-xs text-muted-foreground">Capacity</div>
        </div>
      </div>

      {/* Validation result */}
      {isValidFlow && totalFlow > 0 && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6 text-center">
          <div className="font-bold text-emerald-700 dark:text-emerald-300">
            Valid flow of {totalFlow} units from S to T!
          </div>
        </div>
      )}

      {!conservation.valid && (
        <div className="p-4 bg-red-50 dark:bg-red-900/30 rounded-lg border border-red-200 dark:border-red-800 mb-6">
          <div className="font-semibold text-red-700 dark:text-red-300">
            Flow conservation violated
          </div>
          <div className="text-sm text-red-600 dark:text-red-400">
            {conservation.violations.join(', ')}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex justify-center mb-6">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Flows
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-sky-500"></div>
          <span className="text-muted-foreground">Source</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-violet-500"></div>
          <span className="text-muted-foreground">Sink</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-amber-500"></div>
          <span className="text-muted-foreground">Intermediate</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-emerald-500"></div>
          <span className="text-muted-foreground">Saturated</span>
        </div>
      </div>
    </div>
  );
}
