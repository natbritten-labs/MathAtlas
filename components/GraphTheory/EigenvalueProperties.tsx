'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';


interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface Edge {
  source: string;
  target: string;
}

interface Preset {
  name: string;
  vertices: Vertex[];
  edges: Edge[];
  eigenvalues: number[];
}

const PRESETS: Preset[] = [
  {
    name: 'Path P₄',
    vertices: [
      { id: 'a', x: 50, y: 80, label: '1' },
      { id: 'b', x: 150, y: 80, label: '2' },
      { id: 'c', x: 250, y: 80, label: '3' },
      { id: 'd', x: 350, y: 80, label: '4' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'd' },
    ],
    eigenvalues: [0, 0.586, 2, 3.414],
  },
  {
    name: 'Cycle C₄',
    vertices: [
      { id: 'a', x: 100, y: 40, label: '1' },
      { id: 'b', x: 300, y: 40, label: '2' },
      { id: 'c', x: 300, y: 120, label: '3' },
      { id: 'd', x: 100, y: 120, label: '4' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'd' },
      { source: 'd', target: 'a' },
    ],
    eigenvalues: [0, 2, 2, 4],
  },
  {
    name: 'Complete K₄',
    vertices: [
      { id: 'a', x: 200, y: 20, label: '1' },
      { id: 'b', x: 100, y: 100, label: '2' },
      { id: 'c', x: 200, y: 140, label: '3' },
      { id: 'd', x: 300, y: 100, label: '4' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'a', target: 'c' },
      { source: 'a', target: 'd' },
      { source: 'b', target: 'c' },
      { source: 'b', target: 'd' },
      { source: 'c', target: 'd' },
    ],
    eigenvalues: [0, 4, 4, 4],
  },
  {
    name: 'Star S₄',
    vertices: [
      { id: 'a', x: 200, y: 80, label: '1' },
      { id: 'b', x: 100, y: 40, label: '2' },
      { id: 'c', x: 300, y: 40, label: '3' },
      { id: 'd', x: 200, y: 140, label: '4' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'a', target: 'c' },
      { source: 'a', target: 'd' },
    ],
    eigenvalues: [0, 1, 1, 4],
  },
  {
    name: 'Disconnected',
    vertices: [
      { id: 'a', x: 80, y: 60, label: '1' },
      { id: 'b', x: 160, y: 100, label: '2' },
      { id: 'c', x: 280, y: 60, label: '3' },
      { id: 'd', x: 320, y: 120, label: '4' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'c', target: 'd' },
    ],
    eigenvalues: [0, 0, 2, 2],
  },
];

/**
 * Demo 2: Eigenvalue Properties
 * Visualize Laplacian spectrum and algebraic connectivity
 */
export function EigenvalueProperties() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [currentPreset, setCurrentPreset] = useState(0);

  const preset = PRESETS[currentPreset];

  const canvasWidth = 400;
  const canvasHeight = 160;
  const vertexRadius = 16;

  // Count zero eigenvalues (number of components)
  const zeroCount = preset.eigenvalues.filter((e) => Math.abs(e) < 0.001).length;

  // Get λ₂ (algebraic connectivity)
  const sortedEigenvalues = [...preset.eigenvalues].sort((a, b) => a - b);
  const lambda2 = sortedEigenvalues[1];
  const isConnected = lambda2 > 0.001;

  // Load preset
  const loadPreset = (index: number) => {
    setCurrentPreset(index);
  };

  // Draw graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const currentVertices = preset.vertices;
    const currentEdges = preset.edges;

    // Draw edges
    currentEdges.forEach((edge) => {
      const source = currentVertices.find((v) => v.id === edge.source);
      const target = currentVertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = '#6366F1';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Draw vertices
    currentVertices.forEach((vertex) => {
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = isConnected ? '#6366F1' : '#94A3B8';
      ctx.fill();
      ctx.strokeStyle = isConnected ? '#4338CA' : '#64748B';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [preset, isConnected]);

  return (
    <div>
      {/* Preset selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={currentPreset === i}
            onPressedChange={() => loadPreset(i)}
            tone="indigo"
            size="default"
            key={i}
          >
            {p.name}
          </ToggleButton>
        ))}
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-3 border-2 border-indigo-200 dark:border-indigo-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Graph visualization"
          />
        </div>
      </div>

      {/* Spectrum visualization */}
      <div className="p-4 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg border border-indigo-200 dark:border-indigo-800 mb-6">
        <div className="text-center font-semibold text-indigo-900 dark:text-indigo-200 mb-4">
          Laplacian Spectrum
        </div>

        {/* Number line */}
        <div className="relative h-16 mx-4">
          {/* Axis */}
          <div className="absolute top-8 left-0 right-0 h-0.5 bg-gray-400 dark:bg-gray-600"></div>

          {/* Tick marks */}
          {[0, 1, 2, 3, 4, 5].map((tick) => (
            <div
              key={tick}
              className="absolute top-6"
              style={{ left: `${(tick / 5) * 100}%`, transform: 'translateX(-50%)' }}
            >
              <div className="w-0.5 h-4 bg-gray-400 dark:bg-gray-600 mx-auto"></div>
              <div className="text-xs text-muted-foreground mt-1 text-center">
                {tick}
              </div>
            </div>
          ))}

          {/* Eigenvalue markers */}
          {sortedEigenvalues.map((ev, i) => {
            const isLambda2 = i === 1;
            const isZero = Math.abs(ev) < 0.001;
            return (
              <div
                key={i}
                className="absolute top-4"
                style={{
                  left: `${(ev / 5) * 100}%`,
                  transform: 'translateX(-50%)',
                }}
              >
                <div
                  className={`w-4 h-4 rounded-full border-2 ${
                    isLambda2
                      ? 'bg-amber-400 border-amber-600'
                      : isZero
                        ? 'bg-rose-400 border-rose-600'
                        : 'bg-indigo-400 border-indigo-600'
                  }`}
                  title={`λ${i + 1} = ${ev.toFixed(3)}`}
                ></div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex justify-center gap-6 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-rose-400 border border-rose-600"></div>
            <span className="text-muted-foreground">Zero (λ = 0)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber-400 border border-amber-600"></div>
            <span className="text-muted-foreground">λ₂ (Fiedler)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-indigo-400 border border-indigo-600"></div>
            <span className="text-muted-foreground">Other</span>
          </div>
        </div>
      </div>

      {/* Eigenvalue list */}
      <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg mb-6">
        <div className="font-semibold text-foreground mb-2">
          Eigenvalues of L:
        </div>
        <div className="flex flex-wrap gap-2">
          {sortedEigenvalues.map((ev, i) => {
            const isLambda2 = i === 1;
            const isZero = Math.abs(ev) < 0.001;
            return (
              <div
                key={i}
                className={`px-3 py-1 rounded font-mono text-sm ${
                  isLambda2
                    ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200'
                    : isZero
                      ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200'
                      : 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200'
                }`}
              >
                λ{i + 1} = {ev.toFixed(3)}
              </div>
            );
          })}
        </div>
      </div>

      {/* Key properties */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div
          className={`p-4 rounded-lg text-center border-2 ${
            isConnected
              ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800'
          }`}
        >
          <div
            className={`text-2xl font-bold ${
              isConnected
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            λ₂ = {lambda2.toFixed(3)}
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            Algebraic Connectivity
          </div>
          <div
            className={`text-xs mt-2 font-semibold ${
              isConnected
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-rose-700 dark:text-rose-300'
            }`}
          >
            {isConnected ? 'Graph is CONNECTED' : 'Graph is DISCONNECTED'}
          </div>
        </div>

        <div className="p-4 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg text-center border-2 border-indigo-200 dark:border-indigo-800">
          <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {zeroCount}
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            Zero Eigenvalues
          </div>
          <div className="text-xs mt-2 text-indigo-700 dark:text-indigo-300 font-semibold">
            = {zeroCount} Connected Component{zeroCount !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Key insight */}
      <div
        className={`p-4 rounded-lg border mb-6 ${
          isConnected
            ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800'
            : 'bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800'
        }`}
      >
        <div
          className={`font-semibold ${
            isConnected
              ? 'text-emerald-900 dark:text-emerald-200'
              : 'text-rose-900 dark:text-rose-200'
          }`}
        >
          {isConnected
            ? '✓ λ₂ > 0 confirms the graph is connected!'
            : '✗ λ₂ = 0 means the graph has multiple components'}
        </div>
        <div
          className={`text-sm mt-1 ${
            isConnected
              ? 'text-emerald-700 dark:text-emerald-300'
              : 'text-rose-700 dark:text-rose-300'
          }`}
        >
          {isConnected
            ? `The larger λ₂ is, the more "well-connected" the graph. K₄ has λ₂ = 4!`
            : `With ${zeroCount} zero eigenvalues, the graph has ${zeroCount} separate components.`}
        </div>
      </div>

    </div>
  );
}
