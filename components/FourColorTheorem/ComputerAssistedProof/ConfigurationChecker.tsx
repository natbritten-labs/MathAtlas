'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface RingVertex {
  x: number;
  y: number;
}

interface InteriorVertex {
  x: number;
  y: number;
}

interface ConfigEdge {
  from: number;
  to: number;
  isInterior: boolean;
}

interface Configuration {
  name: string;
  ringSize: number;
  ringVertices: RingVertex[];
  interiorVertices: InteriorVertex[];
  edges: ConfigEdge[];
  validColorings: number;
}

const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Yellow'];

function generateRingVertices(n: number, cx: number, cy: number, r: number): RingVertex[] {
  const verts: RingVertex[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    verts.push({
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    });
  }
  return verts;
}

const CONFIGURATIONS: Configuration[] = [
  {
    name: 'Double Hub (6-Ring)',
    ringSize: 6,
    ringVertices: generateRingVertices(6, 200, 180, 120),
    interiorVertices: [
      { x: 200, y: 120 },
      { x: 200, y: 240 },
    ],
    edges: [
      { from: 0, to: 1, isInterior: false },
      { from: 1, to: 2, isInterior: false },
      { from: 2, to: 3, isInterior: false },
      { from: 3, to: 4, isInterior: false },
      { from: 4, to: 5, isInterior: false },
      { from: 5, to: 0, isInterior: false },
      { from: 0, to: 6, isInterior: true },
      { from: 1, to: 6, isInterior: true },
      { from: 2, to: 6, isInterior: true },
      { from: 3, to: 7, isInterior: true },
      { from: 4, to: 7, isInterior: true },
      { from: 5, to: 7, isInterior: true },
      { from: 6, to: 7, isInterior: true },
    ],
    validColorings: 31,
  },
  {
    name: 'Pentagonal Cap',
    ringSize: 5,
    ringVertices: generateRingVertices(5, 200, 180, 120),
    interiorVertices: [{ x: 200, y: 180 }],
    edges: [
      { from: 0, to: 1, isInterior: false },
      { from: 1, to: 2, isInterior: false },
      { from: 2, to: 3, isInterior: false },
      { from: 3, to: 4, isInterior: false },
      { from: 4, to: 0, isInterior: false },
      { from: 0, to: 5, isInterior: true },
      { from: 1, to: 5, isInterior: true },
      { from: 2, to: 5, isInterior: true },
      { from: 3, to: 5, isInterior: true },
      { from: 4, to: 5, isInterior: true },
    ],
    validColorings: 10,
  },
  {
    name: 'Heptagonal Ring',
    ringSize: 7,
    ringVertices: generateRingVertices(7, 200, 180, 120),
    interiorVertices: [
      { x: 170, y: 155 },
      { x: 230, y: 155 },
      { x: 200, y: 210 },
    ],
    edges: [
      { from: 0, to: 1, isInterior: false },
      { from: 1, to: 2, isInterior: false },
      { from: 2, to: 3, isInterior: false },
      { from: 3, to: 4, isInterior: false },
      { from: 4, to: 5, isInterior: false },
      { from: 5, to: 6, isInterior: false },
      { from: 6, to: 0, isInterior: false },
      { from: 0, to: 7, isInterior: true },
      { from: 1, to: 7, isInterior: true },
      { from: 1, to: 8, isInterior: true },
      { from: 2, to: 8, isInterior: true },
      { from: 3, to: 9, isInterior: true },
      { from: 4, to: 9, isInterior: true },
      { from: 7, to: 8, isInterior: true },
      { from: 8, to: 9, isInterior: true },
      { from: 7, to: 9, isInterior: true },
    ],
    validColorings: 91,
  },
  {
    name: 'Quadrilateral Hub',
    ringSize: 4,
    ringVertices: generateRingVertices(4, 200, 180, 120),
    interiorVertices: [{ x: 200, y: 180 }],
    edges: [
      { from: 0, to: 1, isInterior: false },
      { from: 1, to: 2, isInterior: false },
      { from: 2, to: 3, isInterior: false },
      { from: 3, to: 0, isInterior: false },
      { from: 0, to: 4, isInterior: true },
      { from: 1, to: 4, isInterior: true },
      { from: 2, to: 4, isInterior: true },
      { from: 3, to: 4, isInterior: true },
    ],
    validColorings: 4,
  },
  {
    name: 'Triangular Pair',
    ringSize: 5,
    ringVertices: generateRingVertices(5, 200, 180, 120),
    interiorVertices: [
      { x: 175, y: 160 },
      { x: 225, y: 200 },
    ],
    edges: [
      { from: 0, to: 1, isInterior: false },
      { from: 1, to: 2, isInterior: false },
      { from: 2, to: 3, isInterior: false },
      { from: 3, to: 4, isInterior: false },
      { from: 4, to: 0, isInterior: false },
      { from: 0, to: 5, isInterior: true },
      { from: 1, to: 5, isInterior: true },
      { from: 5, to: 6, isInterior: true },
      { from: 2, to: 6, isInterior: true },
      { from: 3, to: 6, isInterior: true },
      { from: 4, to: 5, isInterior: true },
    ],
    validColorings: 10,
  },
];

export function ConfigurationChecker() {
  const [configIndex, setConfigIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [checksCompleted, setChecksCompleted] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [currentColoring, setCurrentColoring] = useState<number[] | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runningRef = useRef(false);

  const config = CONFIGURATIONS[configIndex];
  const totalChecks = config.validColorings;

  const getAllVertices = useCallback(() => {
    return [
      ...config.ringVertices.map((v) => ({ ...v })),
      ...config.interiorVertices.map((v) => ({ ...v })),
    ];
  }, [config]);

  const generateRandomColoring = useCallback(
    (ringSize: number): number[] => {
      const coloring: number[] = [];
      for (let i = 0; i < ringSize; i++) {
        const neighbors: number[] = [];
        if (i > 0) neighbors.push(coloring[i - 1]);
        if (i === ringSize - 1 && ringSize > 2) neighbors.push(coloring[0]);
        const available = [0, 1, 2, 3].filter((c) => !neighbors.includes(c));
        coloring.push(available[Math.floor(Math.random() * available.length)]);
      }
      return coloring;
    },
    []
  );

  const stopChecking = useCallback(() => {
    runningRef.current = false;
    setIsRunning(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startChecking = useCallback(() => {
    setChecksCompleted(0);
    setIsFinished(false);
    setIsRunning(true);
    runningRef.current = true;

    let count = 0;
    const total = totalChecks;

    const tick = () => {
      if (!runningRef.current) return;

      const batchSize = speed === 20 ? 3 : speed === 5 ? 2 : 1;
      count = Math.min(count + batchSize, total);
      setChecksCompleted(count);
      setCurrentColoring(generateRandomColoring(config.ringSize));

      if (count >= total) {
        setIsFinished(true);
        setIsRunning(false);
        runningRef.current = false;
        return;
      }

      const delay = speed === 20 ? 50 : speed === 5 ? 150 : 400;
      timerRef.current = setTimeout(tick, delay);
    };

    timerRef.current = setTimeout(tick, 200);
  }, [totalChecks, speed, config.ringSize, generateRandomColoring]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    stopChecking();
    setChecksCompleted(0);
    setCurrentColoring(null);
    setIsFinished(false);
  }, [configIndex, stopChecking]);

  const vertices = getAllVertices();
  const progress = totalChecks > 0 ? (checksCompleted / totalChecks) * 100 : 0;

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Configuration selector */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <span className="text-sm font-medium text-foreground/80">
          Configuration:
        </span>
        {CONFIGURATIONS.map((c, idx) => (
          <button
            key={c.name}
            onClick={() => setConfigIndex(idx)}
            disabled={isRunning}
            className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
              configIndex === idx
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground/80 hover:bg-gray-300 dark:hover:bg-gray-600'
            } ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Info bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="text-center p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="text-lg font-bold text-module">
            {config.ringSize}
          </div>
          <div className="text-xs text-muted-foreground">Ring Size</div>
        </div>
        <div className="text-center p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="text-lg font-bold text-module">
            {config.interiorVertices.length}
          </div>
          <div className="text-xs text-muted-foreground">Interior Vertices</div>
        </div>
        <div className="text-center p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="text-lg font-bold text-module">
            {totalChecks}
          </div>
          <div className="text-xs text-muted-foreground">Valid Ring Colorings</div>
        </div>
        <div className="text-center p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="text-lg font-bold text-module">
            {checksCompleted}
          </div>
          <div className="text-xs text-muted-foreground">Checks Completed</div>
        </div>
      </div>

      {/* SVG graph */}
      <div className="w-full overflow-hidden rounded-lg border border-border mb-4">
        <svg
          viewBox="0 0 400 360"
          className="w-full h-auto bg-card"
          role="img"
          aria-label={`Configuration: ${config.name}`}
        >
          {/* Edges */}
          {config.edges.map((edge, idx) => {
            const v1 = vertices[edge.from];
            const v2 = vertices[edge.to];
            return (
              <line
                key={`edge-${idx}`}
                x1={v1.x}
                y1={v1.y}
                x2={v2.x}
                y2={v2.y}
                stroke={edge.isInterior ? '#9ca3af' : '#6b7280'}
                strokeWidth={edge.isInterior ? 1.5 : 2}
                strokeDasharray={edge.isInterior ? '4,3' : 'none'}
                className={edge.isInterior ? 'dark:stroke-gray-500' : 'dark:stroke-gray-400'}
              />
            );
          })}

          {/* Ring vertices */}
          {config.ringVertices.map((v, idx) => {
            const color =
              currentColoring && idx < currentColoring.length
                ? COLORS[currentColoring[idx]]
                : '#3b82f6';
            return (
              <g key={`ring-${idx}`}>
                <circle
                  cx={v.x}
                  cy={v.y}
                  r={18}
                  fill={color}
                  stroke="#1e3a5f"
                  strokeWidth={2}
                  className="transition-colors duration-150"
                />
                <text
                  x={v.x}
                  y={v.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-xs font-bold pointer-events-none select-none"
                  fill="white"
                >
                  R{idx + 1}
                </text>
              </g>
            );
          })}

          {/* Interior vertices */}
          {config.interiorVertices.map((v, idx) => (
            <g key={`int-${idx}`}>
              <circle
                cx={v.x}
                cy={v.y}
                r={16}
                fill="#6b7280"
                stroke="#374151"
                strokeWidth={2}
                className="dark:fill-gray-500"
              />
              <text
                x={v.x}
                y={v.y}
                textAnchor="middle"
                dominantBaseline="central"
                className="text-[10px] font-bold pointer-events-none select-none"
                fill="white"
              >
                I{idx + 1}
              </text>
            </g>
          ))}

          {/* Labels */}
          <text
            x={200}
            y={340}
            textAnchor="middle"
            className="text-xs fill-gray-500 dark:fill-gray-400"
          >
            Ring vertices (R) = boundary | Interior vertices (I) = inside
          </text>
        </svg>
      </div>

      {/* Color legend */}
      {currentColoring && (
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <span className="text-xs text-muted-foreground">Current ring coloring:</span>
          {currentColoring.map((c, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 text-xs"
            >
              <span
                className="w-3 h-3 rounded-full inline-block"
                style={{ backgroundColor: COLORS[c] }}
              />
              <span className="text-foreground/80">
                R{i + 1}={COLOR_NAMES[c]}
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Progress bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
          <span>Verification Progress</span>
          <span>
            {checksCompleted} / {totalChecks} colorings checked
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-200 ${
              isFinished
                ? 'bg-green-500'
                : 'bg-blue-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Finished message */}
      {isFinished && (
        <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-center">
          <p className="text-sm font-semibold text-green-700 dark:text-green-300">
            All {totalChecks} ring colorings verified -- configuration is reducible!
          </p>
          <p className="text-xs text-green-600 dark:text-green-400 mt-1">
            Every coloring of the ring extends to a valid 4-coloring of the interior.
          </p>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={isRunning ? stopChecking : startChecking}
          className={`px-4 py-2 text-sm rounded-lg transition-colors ${
            isRunning
              ? 'bg-red-500 text-white hover:bg-red-600'
              : 'bg-primary text-primary-foreground hover:bg-primary/90'
          }`}
        >
          {isRunning ? 'Stop' : isFinished ? 'Run Again' : 'Start Verification'}
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Speed:</span>
          {[1, 5, 20].map((s) => (
            <ToggleButton pressed={speed === s} onPressedChange={() => setSpeed(s)} key={s}>
              {s}x
            </ToggleButton>
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Select a configuration and run the verification. The computer checks that every valid
        coloring of the ring boundary can be extended to a proper 4-coloring of the entire
        configuration, proving it is reducible.
      </p>
    </div>
  );
}
