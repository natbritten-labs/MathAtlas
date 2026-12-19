'use client';

import React, { useState, useCallback, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const PRIMES = [2, 3, 5] as const;
type Prime = (typeof PRIMES)[number];

interface Ball {
  id: number;
  x: number;
  y: number;
  r: number;
  color: string;
}

const BALL_COLORS = ['#f59e0b', '#d97706', '#b45309', '#92400e', '#78350f'];

function getInitialEuclideanBalls(): Ball[] {
  return [
    { id: 0, x: 140, y: 130, r: 60, color: BALL_COLORS[0] },
    { id: 1, x: 250, y: 150, r: 45, color: BALL_COLORS[1] },
    { id: 2, x: 180, y: 200, r: 35, color: BALL_COLORS[2] },
  ];
}

function getInitialPAdicBalls(p: Prime): Ball[] {
  // Quantized radii: proportional to p^k
  const radii = [60, Math.round(60 / p), Math.round(60 / (p * p))];
  return [
    { id: 0, x: 140, y: 130, r: radii[0], color: BALL_COLORS[0] },
    { id: 1, x: 250, y: 150, r: radii[1], color: BALL_COLORS[1] },
    { id: 2, x: 180, y: 200, r: radii[2], color: BALL_COLORS[2] },
  ];
}

function distance(a: Ball, b: Ball): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

/**
 * Snap a p-adic ball so it is either fully contained in or fully disjoint from all other balls.
 * When two balls would partially overlap, push them to the nearest valid state.
 */
function snapPAdicBall(movingBall: Ball, otherBalls: Ball[]): Ball {
  let result = { ...movingBall };

  for (const other of otherBalls) {
    if (other.id === result.id) continue;
    const dist = distance(result, other);
    const sumR = result.r + other.r;
    const diffR = Math.abs(result.r - other.r);

    // Check if partially overlapping (not disjoint and not nested)
    if (dist < sumR && dist > diffR) {
      // Decide: snap to nested or disjoint based on which is closer
      const distToDisjoint = sumR - dist;
      const distToNested = dist - diffR;

      if (distToNested < distToDisjoint) {
        // Snap to nested: move the smaller ball inside the larger, or vice versa
        if (result.r <= other.r) {
          // Move result inside other
          const angle = Math.atan2(result.y - other.y, result.x - other.x);
          const targetDist = Math.max(0, other.r - result.r - 2);
          result = {
            ...result,
            x: other.x + targetDist * Math.cos(angle),
            y: other.y + targetDist * Math.sin(angle),
          };
        } else {
          // Result is larger; just bring them close enough
          const angle = Math.atan2(result.y - other.y, result.x - other.x);
          const targetDist = Math.max(0, result.r - other.r - 2);
          result = {
            ...result,
            x: other.x + targetDist * Math.cos(angle),
            y: other.y + targetDist * Math.sin(angle),
          };
        }
      } else {
        // Snap to disjoint: push apart
        const angle = Math.atan2(result.y - other.y, result.x - other.x);
        const targetDist = sumR + 4;
        result = {
          ...result,
          x: other.x + targetDist * Math.cos(angle),
          y: other.y + targetDist * Math.sin(angle),
        };
      }
    }
  }

  return result;
}

interface DragState {
  ballId: number;
  offsetX: number;
  offsetY: number;
}

function DraggablePanel({
  title,
  balls,
  onBallsChange,
  isPAdic,
}: {
  title: string;
  balls: Ball[];
  onBallsChange: (balls: Ball[]) => void;
  isPAdic: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const panelWidth = 340;
  const panelHeight = 300;

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, ballId: number) => {
      e.preventDefault();
      const svg = svgRef.current;
      if (!svg) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgPt = pt.matrixTransform(svg.getScreenCTM()?.inverse());
      const ball = balls.find((b) => b.id === ballId);
      if (!ball) return;
      setDragState({
        ballId,
        offsetX: svgPt.x - ball.x,
        offsetY: svgPt.y - ball.y,
      });
    },
    [balls]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragState) return;
      const svg = svgRef.current;
      if (!svg) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgPt = pt.matrixTransform(svg.getScreenCTM()?.inverse());

      let newX = svgPt.x - dragState.offsetX;
      let newY = svgPt.y - dragState.offsetY;

      // Clamp to panel
      const ball = balls.find((b) => b.id === dragState.ballId);
      if (!ball) return;
      newX = Math.max(ball.r, Math.min(panelWidth - ball.r, newX));
      newY = Math.max(ball.r, Math.min(panelHeight - ball.r, newY));

      let movedBall = { ...ball, x: newX, y: newY };

      if (isPAdic) {
        movedBall = snapPAdicBall(movedBall, balls);
        // Clamp again after snapping
        movedBall.x = Math.max(movedBall.r, Math.min(panelWidth - movedBall.r, movedBall.x));
        movedBall.y = Math.max(movedBall.r, Math.min(panelHeight - movedBall.r, movedBall.y));
      }

      const newBalls = balls.map((b) => (b.id === movedBall.id ? movedBall : b));
      onBallsChange(newBalls);
    },
    [dragState, balls, isPAdic, onBallsChange]
  );

  useTouchAsMouse(svgRef, { held: () => dragState !== null });

  const handleMouseUp = useCallback(() => {
    setDragState(null);
  }, []);

  // Sort so smaller balls render on top
  const sortedBalls = [...balls].sort((a, b) => b.r - a.r);

  return (
    <div className="flex-1 min-w-0">
      <h4 className="text-sm font-semibold text-foreground/80 mb-2 text-center">
        {title}
      </h4>
      <svg
        ref={svgRef}
        width="100%"
        viewBox={`0 0 ${panelWidth} ${panelHeight}`}
        className="bg-muted/50 rounded-lg border border-border cursor-grab active:cursor-grabbing"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {sortedBalls.map((ball) => (
          <g key={ball.id} onMouseDown={(e) => handleMouseDown(e, ball.id)}>
            <circle
              cx={ball.x}
              cy={ball.y}
              r={ball.r}
              fill={ball.color}
              fillOpacity={0.2}
              stroke={ball.color}
              strokeWidth={2}
            />
            <circle cx={ball.x} cy={ball.y} r={4} fill={ball.color} />
          </g>
        ))}
        {/* Legend */}
        <text x={8} y={panelHeight - 8} className="text-[10px] fill-gray-400 dark:fill-gray-500">
          {isPAdic ? 'Drag a ball -- it snaps to nested or disjoint' : 'Drag freely -- partial overlap allowed'}
        </text>
      </svg>
    </div>
  );
}

export function NestedBalls() {
  const [prime, setPrime] = useState<Prime>(3);
  const [euclideanBalls, setEuclideanBalls] = useState<Ball[]>(getInitialEuclideanBalls());
  const [padicBalls, setPAdicBalls] = useState<Ball[]>(getInitialPAdicBalls(3));

  const handlePrimeChange = (p: Prime) => {
    setPrime(p);
    setPAdicBalls(getInitialPAdicBalls(p));
  };

  const handleReset = () => {
    setEuclideanBalls(getInitialEuclideanBalls());
    setPAdicBalls(getInitialPAdicBalls(prime));
  };

  return (
    <div className="bg-card rounded-xl shadow-md border border-border p-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">
            Prime p (affects p-adic radii):
          </label>
          <div className="flex gap-1">
            {PRIMES.map((p) => (
              <ToggleButton
                pressed={prime === p}
                onPressedChange={() => handlePrimeChange(p)}
                size="default"
                key={p}
                className="font-mono"
              >
                {p}
              </ToggleButton>
            ))}
          </div>
        </div>

        <ActionButton onClick={handleReset} size="default" className="ml-auto gap-1">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>
      </div>

      {/* Side-by-side panels */}
      <div className="flex gap-4 flex-col sm:flex-row">
        <DraggablePanel
          title="Euclidean (partial overlap OK)"
          balls={euclideanBalls}
          onBallsChange={setEuclideanBalls}
          isPAdic={false}
        />
        <DraggablePanel
          title="p-adic (nested or disjoint only)"
          balls={padicBalls}
          onBallsChange={setPAdicBalls}
          isPAdic={true}
        />
      </div>

      {/* Radii info */}
      <div className="mt-4 text-sm text-muted-foreground">
        <span className="font-medium">p-adic ball radii:</span>{' '}
        <span className="font-mono">
          {padicBalls.map((b, i) => (
            <span key={b.id}>
              {i > 0 && ', '}
              Ball {i + 1}: r = {prime}⁻{i} = 1/{Math.pow(prime, i)}
            </span>
          ))}
        </span>
      </div>

      <p className="mt-3 text-xs text-gray-500 dark:text-gray-500 italic">
        In the Euclidean panel, circles can partially overlap freely. In the p-adic panel, when you
        drag a ball into a partial overlap, it snaps to either fully nested or fully disjoint.
      </p>
    </div>
  );
}
