'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface ProofNode {
  id: number;
  label: string;
  explanation: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Arrow {
  from: number;
  to: number;
}

const NODES: ProofNode[] = [
  {
    id: 0,
    label: 'Start: Assume a minimal\ncounterexample G exists',
    explanation:
      'Suppose the four color theorem is false. Then there exists a smallest planar graph (fewest vertices) that cannot be 4-colored. We call this the minimal counterexample G.',
    x: 300,
    y: 40,
    width: 260,
    height: 56,
  },
  {
    id: 1,
    label: 'G must contain one configuration\nfrom the unavoidable set',
    explanation:
      'By the theory of discharging (a clever counting argument based on Euler\'s formula), every planar graph must contain at least one configuration from a specific finite set. There is no way for G to avoid all of them.',
    x: 300,
    y: 140,
    width: 280,
    height: 56,
  },
  {
    id: 2,
    label: 'Find unavoidable set of 1,936\nconfigurations (discharging)',
    explanation:
      'The discharging method assigns "charges" to vertices and faces, then redistributes them according to rules. Appel and Haken designed 487 discharging rules to prove that 1,936 specific configurations form an unavoidable set.',
    x: 150,
    y: 250,
    width: 250,
    height: 56,
  },
  {
    id: 3,
    label: 'Verify each is reducible\n(computer check)',
    explanation:
      'For each of the 1,936 configurations, the computer verified that any 4-coloring of the surrounding ring can be extended to the interior. This means no configuration can appear in a minimal counterexample -- it could always be "reduced."',
    x: 450,
    y: 250,
    width: 230,
    height: 56,
  },
  {
    id: 4,
    label: 'Every configuration is reducible\n\u2192 coloring extends \u2192 contradiction',
    explanation:
      'Since G must contain one of these configurations, and each one is reducible, we can always find a smaller graph that is also a counterexample. But G was supposed to be the smallest! This is a contradiction.',
    x: 300,
    y: 360,
    width: 280,
    height: 56,
  },
  {
    id: 5,
    label: 'No minimal counterexample exists\n\u2192 Four Color Theorem is proved',
    explanation:
      'The contradiction means our assumption was wrong: there is no minimal counterexample. Therefore every planar graph can be 4-colored. The four color theorem is true.',
    x: 300,
    y: 460,
    width: 280,
    height: 56,
  },
];

const ARROWS: Arrow[] = [
  { from: 0, to: 1 },
  { from: 1, to: 2 },
  { from: 1, to: 3 },
  { from: 2, to: 4 },
  { from: 3, to: 4 },
  { from: 4, to: 5 },
];

function wrapText(text: string): string[] {
  return text.split('\n');
}

export function ProofStrategyOverview() {
  const [selectedNode, setSelectedNode] = useState<number | null>(null);
  const [visitedNodes, setVisitedNodes] = useState<Set<number>>(new Set());
  const [isWalking, setIsWalking] = useState(false);
  const walkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleNodeClick = useCallback((id: number) => {
    setSelectedNode((prev) => (prev === id ? null : id));
    setVisitedNodes((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const walkThroughAll = useCallback(() => {
    if (isWalking) {
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
      setIsWalking(false);
      return;
    }
    setIsWalking(true);
    setSelectedNode(null);
    setVisitedNodes(new Set());

    const order = [0, 1, 2, 3, 4, 5];
    order.forEach((nodeId, idx) => {
      walkTimerRef.current = setTimeout(() => {
        setSelectedNode(nodeId);
        setVisitedNodes((prev) => {
          const next = new Set(prev);
          next.add(nodeId);
          return next;
        });
        if (idx === order.length - 1) {
          setTimeout(() => setIsWalking(false), 500);
        }
      }, idx * 2000);
    });
  }, [isWalking]);

  useEffect(() => {
    return () => {
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
    };
  }, []);

  const getArrowPath = (arrow: Arrow): string => {
    const from = NODES[arrow.from];
    const to = NODES[arrow.to];
    const startX = from.x;
    const startY = from.y + from.height / 2;
    const endX = to.x;
    const endY = to.y - to.height / 2;
    const midY = (startY + endY) / 2;
    return `M${startX},${startY} C${startX},${midY} ${endX},${midY} ${endX},${endY}`;
  };

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h3 className="text-lg font-semibold text-foreground">
          Proof by Contradiction Flowchart
        </h3>
        <ActionButton
          primary
          tone={isWalking ? 'rose' : undefined}
          size="default"
          onClick={walkThroughAll}
        >
          {isWalking ? 'Stop' : 'Walk Through All'}
        </ActionButton>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Click each node to expand its explanation. Nodes you have visited will be
        fully highlighted.
      </p>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 600 530"
          className="w-full h-auto min-w-[400px]"
          role="img"
          aria-label="Flowchart of the Appel-Haken proof strategy"
        >
          <defs>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="10"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#6b7280" />
            </marker>
            <marker
              id="arrowhead-dark"
              markerWidth="10"
              markerHeight="7"
              refX="10"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#9ca3af" />
            </marker>
          </defs>

          {/* Arrows */}
          {ARROWS.map((arrow, idx) => (
            <path
              key={`arrow-${idx}`}
              d={getArrowPath(arrow)}
              fill="none"
              stroke="#6b7280"
              strokeWidth={2}
              markerEnd="url(#arrowhead)"
              className="dark:stroke-gray-400"
            />
          ))}

          {/* Nodes */}
          {NODES.map((node) => {
            const isSelected = selectedNode === node.id;
            const isVisited = visitedNodes.has(node.id);
            const lines = wrapText(node.label);

            let fillClass = 'fill-gray-100 dark:fill-gray-700';
            let strokeClass = 'stroke-gray-300 dark:stroke-gray-600';
            let textClass = 'fill-gray-400 dark:fill-gray-500';
            let opacity = 0.6;

            if (isVisited) {
              fillClass = 'fill-blue-50 dark:fill-blue-900/40';
              strokeClass = 'stroke-blue-300 dark:stroke-blue-700';
              textClass = 'fill-gray-700 dark:fill-gray-200';
              opacity = 1;
            }
            if (isSelected) {
              fillClass = 'fill-blue-100 dark:fill-blue-900/60';
              strokeClass = 'stroke-blue-500 dark:stroke-blue-400';
              textClass = 'fill-gray-800 dark:fill-gray-100';
              opacity = 1;
            }

            return (
              <g
                key={`node-${node.id}`}
                onClick={() => handleNodeClick(node.id)}
                className="cursor-pointer"
                opacity={opacity}
              >
                <rect
                  x={node.x - node.width / 2}
                  y={node.y - node.height / 2}
                  width={node.width}
                  height={node.height}
                  rx={8}
                  ry={8}
                  className={`${fillClass} ${strokeClass}`}
                  strokeWidth={isSelected ? 3 : 2}
                />
                {lines.map((line, lineIdx) => (
                  <text
                    key={`text-${node.id}-${lineIdx}`}
                    x={node.x}
                    y={
                      node.y +
                      (lineIdx - (lines.length - 1) / 2) * 16
                    }
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={`text-[10px] font-medium pointer-events-none select-none ${textClass}`}
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Expanded explanation */}
      {selectedNode !== null && (
        <div className="mt-4 p-4 bg-primary/10 border border-primary/30 rounded-lg animate-in fade-in duration-200">
          <h4 className="font-semibold text-foreground mb-2 text-sm">
            Step {selectedNode + 1}:{' '}
            {NODES[selectedNode].label.replace('\n', ' ')}
          </h4>
          <p className="text-sm text-foreground/80">
            {NODES[selectedNode].explanation}
          </p>
        </div>
      )}

      <p className="mt-3 text-xs text-muted-foreground">
        {visitedNodes.size} of {NODES.length} steps explored.
        {visitedNodes.size === NODES.length &&
          ' You have seen the complete proof structure!'}
      </p>
    </div>
  );
}
