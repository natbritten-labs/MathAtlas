'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  type Point,
  type Line,
  type Circle,
  findAllIntersections,
  pointsEqual,
  CONSTRUCTION_CHALLENGES,
  type ConstructionChallenge,
} from '@/lib/galois/construction';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

type Tool = 'line' | 'circle' | 'intersect';

interface ConstructionState {
  points: Point[];
  lines: Line[];
  circles: Circle[];
  /** Track which field extensions the user has reached */
  fieldLevel: string;
}

function describeField(points: Point[]): string {
  // Heuristic: check what values appear in coordinates
  const vals = new Set<string>();
  vals.add('Q');
  for (const p of points) {
    const coords = [Math.abs(p.x), Math.abs(p.y)];
    for (const v of coords) {
      if (Math.abs(v - Math.SQRT2) < 0.01 || Math.abs(v - Math.SQRT2 / 2) < 0.01) {
        vals.add('√2');
      }
      if (Math.abs(v - Math.sqrt(3)) < 0.01 || Math.abs(v - Math.sqrt(3) / 2) < 0.01) {
        vals.add('√3');
      }
      if (Math.abs(v - (Math.sqrt(5) - 1) / 4) < 0.05) {
        vals.add('√5');
      }
      if (Math.abs(v - Math.sqrt(5)) < 0.01) {
        vals.add('√5');
      }
    }
  }

  const extensions = Array.from(vals).filter((v) => v !== 'Q');
  if (extensions.length === 0) return 'Q';
  return `Q(${extensions.join(', ')})`;
}

const CANVAS_W = 560;
const CANVAS_H = 400;
const SCALE = 120; // pixels per unit
const ORIGIN_X = CANVAS_W / 2 - 60;
const ORIGIN_Y = CANVAS_H / 2;

function toCanvas(p: Point): { cx: number; cy: number } {
  return { cx: ORIGIN_X + p.x * SCALE, cy: ORIGIN_Y - p.y * SCALE };
}

function snapToPoint(canvasX: number, canvasY: number, points: Point[]): Point | null {
  const threshold = 10; // pixels
  for (const p of points) {
    const { cx, cy } = toCanvas(p);
    if (Math.hypot(canvasX - cx, canvasY - cy) < threshold) {
      return p;
    }
  }
  return null;
}

export function RulerCompassSimulator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<ConstructionState>({
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ],
    lines: [],
    circles: [],
    fieldLevel: 'Q',
  });
  const [tool, setTool] = useState<Tool>('line');
  const [pendingPoint, setPendingPoint] = useState<Point | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<ConstructionChallenge | null>(null);
  const [message, setMessage] = useState<string>('Click two existing points to draw a line or circle.');
  const [hintIdx, setHintIdx] = useState(0);

  // Draw everything
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    ctx.scale(dpr, dpr);

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#1f2937' : '#ffffff';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid
    ctx.strokeStyle = isDark ? '#374151' : '#f3f4f6';
    ctx.lineWidth = 0.5;
    for (let gx = -5; gx <= 5; gx++) {
      const { cx } = toCanvas({ x: gx, y: 0 });
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, CANVAS_H);
      ctx.stroke();
    }
    for (let gy = -3; gy <= 3; gy++) {
      const { cy } = toCanvas({ x: 0, y: gy });
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(CANVAS_W, cy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = isDark ? '#4b5563' : '#d1d5db';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, ORIGIN_Y);
    ctx.lineTo(CANVAS_W, ORIGIN_Y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ORIGIN_X, 0);
    ctx.lineTo(ORIGIN_X, CANVAS_H);
    ctx.stroke();

    // Lines (extend to canvas edges)
    ctx.strokeStyle = isDark ? '#a78bfa' : '#7c3aed';
    ctx.lineWidth = 1.5;
    for (const line of state.lines) {
      const dx = line.p2.x - line.p1.x;
      const dy = line.p2.y - line.p1.y;
      const len = Math.hypot(dx, dy);
      if (len < 1e-12) continue;
      const ux = dx / len;
      const uy = dy / len;
      const far1 = { x: line.p1.x - ux * 20, y: line.p1.y - uy * 20 };
      const far2 = { x: line.p1.x + ux * 20, y: line.p1.y + uy * 20 };
      const c1 = toCanvas(far1);
      const c2 = toCanvas(far2);
      ctx.beginPath();
      ctx.moveTo(c1.cx, c1.cy);
      ctx.lineTo(c2.cx, c2.cy);
      ctx.stroke();
    }

    // Circles
    ctx.strokeStyle = isDark ? '#c084fc' : '#8b5cf6';
    ctx.lineWidth = 1.5;
    for (const circle of state.circles) {
      const { cx, cy } = toCanvas(circle.center);
      ctx.beginPath();
      ctx.arc(cx, cy, circle.radius * SCALE, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Challenge target points (if active)
    if (activeChallenge) {
      for (const tp of activeChallenge.targetPoints) {
        const { cx, cy } = toCanvas(tp);
        // Check if user has constructed it
        const found = state.points.some((p) => pointsEqual(p, tp));
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        if (found) {
          ctx.fillStyle = isDark ? '#34d399' : '#10b981';
          ctx.fill();
        } else {
          ctx.strokeStyle = isDark ? '#f87171' : '#ef4444';
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // Points
    for (let i = 0; i < state.points.length; i++) {
      const p = state.points[i];
      const { cx, cy } = toCanvas(p);
      const isInitial = i < 2;
      ctx.beginPath();
      ctx.arc(cx, cy, isInitial ? 5 : 4, 0, Math.PI * 2);
      ctx.fillStyle =
        pendingPoint && pointsEqual(p, pendingPoint)
          ? (isDark ? '#fbbf24' : '#f59e0b')
          : isInitial
            ? (isDark ? '#e9d5ff' : '#6b21a8')
            : (isDark ? '#c084fc' : '#9333ea');
      ctx.fill();

      // Label initial points
      if (isInitial) {
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
        ctx.textAlign = 'center';
        const label = i === 0 ? '(0,0)' : '(1,0)';
        ctx.fillText(label, cx, cy + 16);
      }
    }
  }, [state, pendingPoint, activeChallenge]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const snapped = snapToPoint(mx, my, state.points);
      if (!snapped) {
        setMessage('Click on an existing point (purple dot).');
        return;
      }

      if (tool === 'intersect') {
        // Find all intersections
        const newPts = findAllIntersections(state.lines, state.circles, state.points);
        if (newPts.length === 0) {
          setMessage('No new intersection points found.');
        } else {
          const updatedPoints = [...state.points, ...newPts];
          setState((prev) => ({
            ...prev,
            points: updatedPoints,
            fieldLevel: describeField(updatedPoints),
          }));
          setMessage(`Found ${newPts.length} new intersection point(s).`);
        }
        return;
      }

      if (!pendingPoint) {
        setPendingPoint(snapped);
        setMessage(
          tool === 'line'
            ? 'Now click a second point for the line.'
            : 'Now click a second point to set the radius.'
        );
        return;
      }

      // Second click
      if (pointsEqual(snapped, pendingPoint)) {
        setMessage('Please select a different point.');
        return;
      }

      if (tool === 'line') {
        const newLine: Line = { p1: pendingPoint, p2: snapped };
        setState((prev) => ({ ...prev, lines: [...prev.lines, newLine] }));
        setMessage('Line drawn. Use "Find Intersections" to discover new points.');
      } else if (tool === 'circle') {
        const r = Math.hypot(snapped.x - pendingPoint.x, snapped.y - pendingPoint.y);
        const newCircle: Circle = { center: pendingPoint, radius: r };
        setState((prev) => ({ ...prev, circles: [...prev.circles, newCircle] }));
        setMessage('Circle drawn. Use "Find Intersections" to discover new points.');
      }

      setPendingPoint(null);
    },
    [tool, pendingPoint, state]
  );

  const handleFindIntersections = () => {
    const newPts = findAllIntersections(state.lines, state.circles, state.points);
    if (newPts.length === 0) {
      setMessage('No new intersection points found.');
    } else {
      const updatedPoints = [...state.points, ...newPts];
      setState((prev) => ({
        ...prev,
        points: updatedPoints,
        fieldLevel: describeField(updatedPoints),
      }));
      setMessage(`Found ${newPts.length} new intersection point(s).`);
    }
  };

  const handleReset = () => {
    setState({
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ],
      lines: [],
      circles: [],
      fieldLevel: 'Q',
    });
    setPendingPoint(null);
    setMessage('Canvas reset. Start with (0,0) and (1,0).');
    setHintIdx(0);
  };

  const loadChallenge = (challenge: ConstructionChallenge) => {
    setActiveChallenge(challenge);
    handleReset();
    setMessage(`Challenge: ${challenge.name} — ${challenge.description}`);
    setHintIdx(0);
  };

  const showHint = () => {
    if (!activeChallenge) return;
    if (hintIdx < activeChallenge.hints.length) {
      setMessage(`Hint: ${activeChallenge.hints[hintIdx]}`);
      setHintIdx((prev) => prev + 1);
    } else {
      setMessage('No more hints available.');
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-module mb-1">
          Ruler and Compass Simulator
        </h3>
        <p className="text-xs text-muted-foreground">
          Construct geometric objects from two initial points. Discover which field extensions emerge.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row">
        {/* Canvas area */}
        <div className="flex-1 p-3">
          <canvas
            ref={canvasRef}
            className="w-full rounded-lg cursor-crosshair border border-border"
            style={{ width: CANVAS_W, height: CANVAS_H, maxWidth: '100%' }}
            onClick={handleCanvasClick}
          />
          <div className="mt-2 text-xs text-muted-foreground min-h-[2rem]">
            {message}
          </div>
        </div>

        {/* Side panel */}
        <div className="lg:w-56 p-3 border-t lg:border-t-0 lg:border-l border-border space-y-4">
          {/* Tools */}
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Tools
            </div>
            <div className="flex flex-col gap-1.5">
              {([
                ['line', 'Draw Line'],
                ['circle', 'Draw Circle'],
              ] as [Tool, string][]).map(([t, label]) => (
                <ToggleButton
                  pressed={tool === t}
                  onPressedChange={() => { setTool(t); setPendingPoint(null); }}
                  key={t}
                  className="text-left"
                >
                  {label}
                </ToggleButton>
              ))}
              <ActionButton primary onClick={handleFindIntersections}>
                Find Intersections
              </ActionButton>
            </div>
          </div>

          {/* Field extension info */}
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Current Field
            </div>
            <div className="px-3 py-2 rounded-lg bg-primary/10 text-sm font-mono text-module">
              {state.fieldLevel}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {state.points.length} points, {state.lines.length} lines, {state.circles.length} circles
            </div>
          </div>

          {/* Challenges */}
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Challenges
            </div>
            <div className="flex flex-col gap-1.5">
              {CONSTRUCTION_CHALLENGES.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => loadChallenge(ch)}
                  className={`px-3 py-1.5 text-xs rounded-lg transition-colors text-left ${
                    activeChallenge?.id === ch.id
                      ? 'bg-primary/10 text-module font-medium'
                      : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
                  }`}
                >
                  <span>{ch.name}</span>
                  <span
                    className={`ml-1 text-[10px] ${
                      ch.constructible ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'
                    }`}
                  >
                    {ch.constructible ? '[possible]' : '[impossible]'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Hint / Reset */}
          <div className="flex gap-2">
            {activeChallenge && (
              <ActionButton onClick={showHint}>
                Hint
              </ActionButton>
            )}
            <ActionButton onClick={handleReset}>
              Reset
            </ActionButton>
          </div>
        </div>
      </div>
    </div>
  );
}
