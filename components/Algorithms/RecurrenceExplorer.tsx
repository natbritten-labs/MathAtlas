'use client';

import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type RecurrenceType = 'fibonacci' | 'catalan' | 'binomial';

interface DagNode {
  id: string;
  value: number;
  x: number;
  y: number;
  computed: boolean;
  computeOrder?: number;
}

interface DagEdge {
  from: string;
  to: string;
}

export function RecurrenceExplorer() {
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>('fibonacci');
  const [n, setN] = useState(6);
  const [playing, setPlaying] = useState(false);
  const [computeStep, setComputeStep] = useState(-1);
  const [speed, setSpeed] = useState(500);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Compute the DAG structure and values
  const { nodes, edges, computeOrder, finalValue } = useMemo(() => {
    const nodesMap = new Map<string, DagNode>();
    const edgesList: DagEdge[] = [];
    const computeOrderList: string[] = [];

    // Memoized computation that tracks call order
    const memo = new Map<string, number>();

    function fib(k: number): number {
      const id = `fib(${k})`;
      if (memo.has(id)) return memo.get(id)!;

      let value: number;
      if (k <= 1) {
        value = k;
      } else {
        const left = fib(k - 1);
        const right = fib(k - 2);
        edgesList.push({ from: id, to: `fib(${k - 1})` });
        edgesList.push({ from: id, to: `fib(${k - 2})` });
        value = left + right;
      }

      memo.set(id, value);
      computeOrderList.push(id);
      return value;
    }

    function cat(k: number): number {
      const id = `C(${k})`;
      if (memo.has(id)) return memo.get(id)!;

      let value: number;
      if (k <= 1) {
        value = 1;
      } else {
        value = 0;
        for (let i = 0; i < k; i++) {
          const left = cat(i);
          const right = cat(k - 1 - i);
          edgesList.push({ from: id, to: `C(${i})` });
          edgesList.push({ from: id, to: `C(${k - 1 - i})` });
          value += left * right;
        }
      }

      memo.set(id, value);
      computeOrderList.push(id);
      return value;
    }

    function binom(nVal: number, k: number): number {
      const id = `C(${nVal},${k})`;
      if (memo.has(id)) return memo.get(id)!;

      let value: number;
      if (k === 0 || k === nVal) {
        value = 1;
      } else {
        const left = binom(nVal - 1, k - 1);
        const right = binom(nVal - 1, k);
        edgesList.push({ from: id, to: `C(${nVal - 1},${k - 1})` });
        edgesList.push({ from: id, to: `C(${nVal - 1},${k})` });
        value = left + right;
      }

      memo.set(id, value);
      computeOrderList.push(id);
      return value;
    }

    let result: number;
    if (recurrenceType === 'fibonacci') {
      result = fib(n);
    } else if (recurrenceType === 'catalan') {
      result = cat(n);
    } else {
      const k = Math.floor(n / 2);
      result = binom(n, k);
    }

    // Layout nodes
    const nodeIds = Array.from(memo.keys());
    const levelMap = new Map<string, number>();

    // Compute levels (depth from leaves)
    function computeLevel(id: string): number {
      if (levelMap.has(id)) return levelMap.get(id)!;

      const deps = edgesList.filter((e) => e.from === id);
      if (deps.length === 0) {
        levelMap.set(id, 0);
        return 0;
      }

      const maxChildLevel = Math.max(...deps.map((e) => computeLevel(e.to)));
      const level = maxChildLevel + 1;
      levelMap.set(id, level);
      return level;
    }

    nodeIds.forEach(computeLevel);

    // Group by level
    const levels = new Map<number, string[]>();
    nodeIds.forEach((id) => {
      const level = levelMap.get(id)!;
      if (!levels.has(level)) levels.set(level, []);
      levels.get(level)!.push(id);
    });

    const maxLevel = Math.max(...Array.from(levels.keys()));
    const width = 600;
    const height = Math.max(200, (maxLevel + 1) * 60 + 40);

    nodeIds.forEach((id) => {
      const level = levelMap.get(id)!;
      const nodesAtLevel = levels.get(level)!;
      const index = nodesAtLevel.indexOf(id);
      const levelWidth = width / (nodesAtLevel.length + 1);

      nodesMap.set(id, {
        id,
        value: memo.get(id)!,
        x: levelWidth * (index + 1),
        y: height - 30 - level * 55,
        computed: false,
      });
    });

    // Mark compute order
    computeOrderList.forEach((id, i) => {
      const node = nodesMap.get(id);
      if (node) node.computeOrder = i;
    });

    return {
      nodes: Array.from(nodesMap.values()),
      edges: edgesList,
      computeOrder: computeOrderList,
      finalValue: result,
    };
  }, [recurrenceType, n]);

  // Animation
  const advance = useCallback(() => {
    setComputeStep((prev) => {
      if (prev >= computeOrder.length - 1) {
        setPlaying(false);
        return prev;
      }
      return prev + 1;
    });
  }, [computeOrder.length]);

  useEffect(() => {
    if (!playing) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(advance, speed);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [playing, speed, advance]);

  const reset = () => {
    setPlaying(false);
    setComputeStep(-1);
  };

  // Get node by ID
  const getNode = (id: string) => nodes.find((n) => n.id === id);

  // Check if node is computed at current step
  const isComputed = (node: DagNode) =>
    node.computeOrder !== undefined && node.computeOrder <= computeStep;

  const isCurrentlyComputing = (node: DagNode) =>
    node.computeOrder === computeStep;

  return (
    <div className="bg-card rounded-lg p-6 border border-border">
      {/* Recurrence Selection */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Recurrence Type
          </label>
          <div className="flex gap-2">
            {(['fibonacci', 'catalan', 'binomial'] as RecurrenceType[]).map((type) => (
              <ToggleButton
                pressed={type === recurrenceType}
                onPressedChange={() => {
                  setRecurrenceType(type);
                  reset();
                  setN(type === 'fibonacci' ? 6 : type === 'catalan' ? 4 : 5);
                }}
                tone="emerald"
                size="default"
                key={type}
              >
                {type === 'fibonacci' && 'Fibonacci'}
                {type === 'catalan' && 'Catalan'}
                {type === 'binomial' && 'Binomial'}
              </ToggleButton>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            n = {n}
          </label>
          <RangeInput
            min={recurrenceType === 'catalan' ? 1 : 2}
            max={recurrenceType === 'catalan' ? 5 : recurrenceType === 'fibonacci' ? 10 : 8}
            value={n}
            onChange={(e) => {
              setN(Number(e.target.value));
              reset();
            }}
            className="w-32"
          />
        </div>
      </div>

      {/* Recurrence Definition */}
      <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg">
        <div className="font-mono text-sm text-emerald-800 dark:text-emerald-200">
          {recurrenceType === 'fibonacci' && (
            <>F(n) = F(n-1) + F(n-2), F(0)=0, F(1)=1</>
          )}
          {recurrenceType === 'catalan' && (
            <>C(n) = Σ<sub>i=0</sub><sup>n-1</sup> C(i)·C(n-1-i), C(0)=C(1)=1</>
          )}
          {recurrenceType === 'binomial' && (
            <>C(n,k) = C(n-1,k-1) + C(n-1,k), C(n,0)=C(n,n)=1</>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 mb-6 items-center">
        <ActionButton
          onClick={() => setComputeStep(Math.max(-1, computeStep - 1))}
          size="default"
          disabled={computeStep <= -1}
        >
          ← Prev
        </ActionButton>
        <ActionButton
          primary
          tone={playing ? 'rose' : 'emerald'}
          size="default"
          onClick={() => setPlaying(!playing)}
        >
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={advance}
          size="default"
          disabled={computeStep >= computeOrder.length - 1}
        >
          Next →
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
        <div className="flex items-center gap-2 ml-4">
          <label className="text-xs text-gray-500">Speed:</label>
          <RangeInput
            min={100}
            max={1000}
            step={100}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-20"
          />
        </div>
        <div className="text-sm text-muted-foreground">
          Step {computeStep + 1} / {computeOrder.length}
        </div>
      </div>

      {/* DAG Visualization */}
      <div className="mb-6 overflow-x-auto">
        <svg width={600} height={Math.max(200, nodes.length * 25)} className="bg-muted/50 rounded-lg">
          {/* Edges */}
          {edges.map((edge, i) => {
            const from = getNode(edge.from);
            const to = getNode(edge.to);
            if (!from || !to) return null;

            const isActive = isComputed(from);

            return (
              <line
                key={i}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={isActive ? '#10b981' : '#d1d5db'}
                strokeWidth={isActive ? 2 : 1}
                opacity={isActive ? 1 : 0.5}
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const computed = isComputed(node);
            const current = isCurrentlyComputing(node);

            return (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={current ? 22 : 18}
                  className={
                    current
                      ? 'fill-amber-400'
                      : computed
                        ? 'fill-emerald-500'
                        : 'fill-gray-300 dark:fill-gray-600'
                  }
                  stroke={current ? '#f59e0b' : 'none'}
                  strokeWidth={3}
                />
                <text
                  x={node.x}
                  y={node.y - 5}
                  textAnchor="middle"
                  className={`text-[9px] font-mono ${computed ? 'fill-white' : 'fill-gray-600 dark:fill-gray-300'}`}
                >
                  {node.id.length > 10 ? node.id.slice(0, 8) + '...' : node.id}
                </text>
                {computed && (
                  <text
                    x={node.x}
                    y={node.y + 7}
                    textAnchor="middle"
                    className="text-[11px] font-bold fill-white"
                  >
                    {node.value}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="p-3 bg-muted/50 rounded-lg text-center">
          <div className="text-xs text-muted-foreground">Unique Subproblems</div>
          <div className="text-xl font-bold text-foreground">
            {nodes.length}
          </div>
        </div>
        <div className="p-3 bg-muted/50 rounded-lg text-center">
          <div className="text-xs text-muted-foreground">Dependencies</div>
          <div className="text-xl font-bold text-foreground">
            {edges.length}
          </div>
        </div>
        <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-center">
          <div className="text-xs text-emerald-600 dark:text-emerald-400">Final Value</div>
          <div className="text-xl font-bold text-emerald-700 dark:text-emerald-300">
            {computeStep >= computeOrder.length - 1 ? finalValue : '?'}
          </div>
        </div>
      </div>

      {/* Key Insight */}
      <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-1">
          Memoization = DAG, Not Tree
        </h4>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Without memoization, recursive calls form a tree with exponential nodes. With memoization,
          we only compute each unique subproblem once. The call structure becomes a <strong>DAG</strong>{' '}
          (Directed Acyclic Graph), reducing exponential time to polynomial time.
        </p>
      </div>
    </div>
  );
}
