'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Vertex {
  x: number;
  y: number;
  label: string;
}

interface Edge {
  from: number;
  to: number;
}

interface ChallengeGraph {
  name: string;
  vertices: Vertex[];
  edges: Edge[];
  isPlanar: boolean;
  explanation: string;
  subdivisionType?: 'K5' | 'K3,3';
  highlightEdges?: number[];
  highlightVertices?: number[];
}

const CHALLENGES: ChallengeGraph[] = [
  {
    name: 'K4 (Complete on 4)',
    vertices: [
      { x: 200, y: 50, label: '1' },
      { x: 80, y: 250, label: '2' },
      { x: 320, y: 250, label: '3' },
      { x: 200, y: 160, label: '4' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 2, to: 3 },
    ],
    isPlanar: true,
    explanation:
      'K4 is planar. It can be drawn in the plane without edge crossings, as shown here. With only 4 vertices and 6 edges, it satisfies the bound E ≤ 3V - 6 = 6.',
  },
  {
    name: 'Cube Graph (Q3)',
    vertices: [
      { x: 140, y: 60, label: '1' },
      { x: 260, y: 60, label: '2' },
      { x: 300, y: 130, label: '3' },
      { x: 300, y: 220, label: '4' },
      { x: 260, y: 280, label: '5' },
      { x: 140, y: 280, label: '6' },
      { x: 100, y: 220, label: '7' },
      { x: 100, y: 130, label: '8' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
      { from: 5, to: 6 },
      { from: 6, to: 7 },
      { from: 7, to: 0 },
      { from: 0, to: 5 },
      { from: 1, to: 4 },
      { from: 2, to: 7 },
      { from: 3, to: 6 },
    ],
    isPlanar: true,
    explanation:
      'The cube graph Q3 is planar. It has 8 vertices and 12 edges, satisfying E = 12 ≤ 3(8) - 6 = 18. It can be drawn as a planar graph without crossings.',
  },
  {
    name: 'K5 (Complete on 5)',
    vertices: [
      { x: 200, y: 40, label: '1' },
      { x: 65, y: 145, label: '2' },
      { x: 115, y: 290, label: '3' },
      { x: 285, y: 290, label: '4' },
      { x: 335, y: 145, label: '5' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 0, to: 4 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 1, to: 4 },
      { from: 2, to: 3 },
      { from: 2, to: 4 },
      { from: 3, to: 4 },
    ],
    isPlanar: false,
    explanation:
      'K5 is NOT planar. With 5 vertices and 10 edges, it violates E ≤ 3V - 6 = 9. K5 is itself one of the two Kuratowski forbidden subgraphs. Any graph containing a K5 subdivision cannot be planar.',
    subdivisionType: 'K5',
    highlightEdges: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    highlightVertices: [0, 1, 2, 3, 4],
  },
  {
    name: 'K3,3 (Complete Bipartite)',
    vertices: [
      { x: 120, y: 70, label: 'a' },
      { x: 200, y: 70, label: 'b' },
      { x: 280, y: 70, label: 'c' },
      { x: 120, y: 260, label: 'x' },
      { x: 200, y: 260, label: 'y' },
      { x: 280, y: 260, label: 'z' },
    ],
    edges: [
      { from: 0, to: 3 },
      { from: 0, to: 4 },
      { from: 0, to: 5 },
      { from: 1, to: 3 },
      { from: 1, to: 4 },
      { from: 1, to: 5 },
      { from: 2, to: 3 },
      { from: 2, to: 4 },
      { from: 2, to: 5 },
    ],
    isPlanar: false,
    explanation:
      'K3,3 is NOT planar. It is triangle-free with 6 vertices and 9 edges, violating the triangle-free bound E ≤ 2V - 4 = 8. K3,3 is the second Kuratowski forbidden subgraph. It appears naturally in the "three utilities" puzzle.',
    subdivisionType: 'K3,3',
    highlightEdges: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    highlightVertices: [0, 1, 2, 3, 4, 5],
  },
  {
    name: 'Petersen Graph',
    vertices: [
      { x: 200, y: 30, label: '1' },
      { x: 330, y: 125, label: '2' },
      { x: 280, y: 280, label: '3' },
      { x: 120, y: 280, label: '4' },
      { x: 70, y: 125, label: '5' },
      { x: 200, y: 100, label: '6' },
      { x: 270, y: 170, label: '7' },
      { x: 240, y: 240, label: '8' },
      { x: 160, y: 240, label: '9' },
      { x: 130, y: 170, label: '10' },
    ],
    edges: [
      // Outer pentagon
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 0 },
      // Spokes
      { from: 0, to: 5 },
      { from: 1, to: 6 },
      { from: 2, to: 7 },
      { from: 3, to: 8 },
      { from: 4, to: 9 },
      // Inner pentagram
      { from: 5, to: 7 },
      { from: 7, to: 9 },
      { from: 9, to: 6 },
      { from: 6, to: 8 },
      { from: 8, to: 5 },
    ],
    isPlanar: false,
    explanation:
      'The Petersen graph is NOT planar. It has 10 vertices and 15 edges (satisfying E ≤ 3V - 6 = 24), so the edge bound alone does not prove non-planarity. However, it contains a K3,3 subdivision. For example, vertices {1, 3, 7} and {2, 4, 8} form a K3,3 subdivision, with vertices 5, 6, 9, and 10 as subdivision points on the connecting paths.',
    subdivisionType: 'K3,3',
    highlightEdges: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13],
    highlightVertices: [0, 1, 2, 3, 6, 7],
  },
];

export function KuratowskiSubgraphFinder() {
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [answer, setAnswer] = useState<'planar' | 'not-planar' | null>(null);
  const [showResult, setShowResult] = useState(false);

  const challenge = CHALLENGES[challengeIndex];
  const isCorrect =
    answer !== null &&
    ((answer === 'planar' && challenge.isPlanar) ||
      (answer === 'not-planar' && !challenge.isPlanar));

  const handleAnswer = (choice: 'planar' | 'not-planar') => {
    setAnswer(choice);
    setShowResult(true);
  };

  const handleNext = () => {
    setChallengeIndex((prev) => (prev + 1) % CHALLENGES.length);
    setAnswer(null);
    setShowResult(false);
  };

  const handlePrev = () => {
    setChallengeIndex(
      (prev) => (prev - 1 + CHALLENGES.length) % CHALLENGES.length
    );
    setAnswer(null);
    setShowResult(false);
  };

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Navigation */}
      <div className="flex items-center justify-between mb-4">
        <ActionButton onClick={handlePrev} size="default">
          Previous
        </ActionButton>
        <span className="text-sm font-medium text-foreground/80">
          {challengeIndex + 1} / {CHALLENGES.length}: {challenge.name}
        </span>
        <ActionButton onClick={handleNext} size="default">
          Next
        </ActionButton>
      </div>

      {/* Graph SVG */}
      <div className="w-full overflow-hidden rounded-lg border border-border mb-4">
        <svg viewBox="0 0 400 320" className="w-full h-auto bg-card">
          {/* Edges */}
          {challenge.edges.map((edge, idx) => {
            const highlighted =
              showResult &&
              !challenge.isPlanar &&
              challenge.highlightEdges?.includes(idx);
            return (
              <line
                key={`edge-${idx}`}
                x1={challenge.vertices[edge.from].x}
                y1={challenge.vertices[edge.from].y}
                x2={challenge.vertices[edge.to].x}
                y2={challenge.vertices[edge.to].y}
                stroke={highlighted ? '#ef4444' : '#6b7280'}
                strokeWidth={highlighted ? 3 : 1.5}
                className={highlighted ? '' : 'dark:stroke-gray-400'}
              />
            );
          })}

          {/* Vertices */}
          {challenge.vertices.map((v, idx) => {
            const highlighted =
              showResult &&
              !challenge.isPlanar &&
              challenge.highlightVertices?.includes(idx);
            return (
              <g key={`vertex-${idx}`}>
                <circle
                  cx={v.x}
                  cy={v.y}
                  r={14}
                  fill={highlighted ? '#ef4444' : '#3b82f6'}
                  stroke={highlighted ? '#b91c1c' : '#1d4ed8'}
                  strokeWidth={2}
                />
                <text
                  x={v.x}
                  y={v.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-xs font-bold pointer-events-none select-none"
                  fill="white"
                >
                  {v.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Answer buttons */}
      {!showResult && (
        <div className="flex items-center justify-center gap-4 mb-4">
          <span className="text-sm text-muted-foreground">
            Is this graph planar?
          </span>
          <ActionButton onClick={() => handleAnswer('planar')} size="default">
            Planar
          </ActionButton>
          <ActionButton onClick={() => handleAnswer('not-planar')} size="default">
            Not Planar
          </ActionButton>
        </div>
      )}

      {/* Result */}
      {showResult && (
        <div className="space-y-3">
          <div
            className={`p-3 rounded-lg text-sm font-medium ${
              isCorrect
                ? 'bg-green-50 dark:bg-green-900/30 border border-green-300 dark:border-green-700 text-green-800 dark:text-green-200'
                : 'bg-red-50 dark:bg-red-900/30 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200'
            }`}
          >
            {isCorrect ? 'Correct!' : 'Not quite.'}
          </div>
          <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-sm text-foreground/80">
            {challenge.explanation}
          </div>
          {!challenge.isPlanar && challenge.subdivisionType && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg text-sm text-red-700 dark:text-red-300">
              The highlighted vertices and edges (in red) show a{' '}
              <strong>{challenge.subdivisionType}</strong> subdivision within this
              graph.
            </div>
          )}
        </div>
      )}

      <p className="mt-3 text-xs text-muted-foreground">
        For each graph, decide whether it is planar or not. After answering,
        non-planar graphs will highlight a forbidden K5 or K3,3 subdivision.
      </p>
    </div>
  );
}
