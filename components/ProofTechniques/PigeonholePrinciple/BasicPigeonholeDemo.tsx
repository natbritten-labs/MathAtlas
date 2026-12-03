'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Info } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Pigeon {
  id: string;
  x: number;
  y: number;
  assignedHole: number | null;
}

interface Hole {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

const PIGEON_RADIUS = 20;
const HOLE_WIDTH = 70;
const HOLE_HEIGHT = 80;
const HOLE_Y = 220;
const PIGEON_START_Y = 60;

export function BasicPigeonholeDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pigeonCount, setPigeonCount] = useState(5);
  const [holeCount, setHoleCount] = useState(4);
  const [pigeons, setPigeons] = useState<Pigeon[]>([]);
  const [holes, setHoles] = useState<Hole[]>([]);
  const [draggingPigeon, setDraggingPigeon] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [principleTriggered, setPrincipleTriggered] = useState(false);

  // Initialize pigeons and holes
  const initializePigeonsAndHoles = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const canvasWidth = canvas.width;

    // Create holes
    const holeSpacing = canvasWidth / (holeCount + 1);
    const newHoles: Hole[] = [];
    for (let i = 0; i < holeCount; i++) {
      newHoles.push({
        id: i,
        x: holeSpacing * (i + 1) - HOLE_WIDTH / 2,
        y: HOLE_Y,
        width: HOLE_WIDTH,
        height: HOLE_HEIGHT,
      });
    }
    setHoles(newHoles);

    // Create pigeons
    const pigeonSpacing = canvasWidth / (pigeonCount + 1);
    const newPigeons: Pigeon[] = [];
    for (let i = 0; i < pigeonCount; i++) {
      newPigeons.push({
        id: `pigeon-${i}`,
        x: pigeonSpacing * (i + 1),
        y: PIGEON_START_Y,
        assignedHole: null,
      });
    }
    setPigeons(newPigeons);
    setPrincipleTriggered(false);
  }, [pigeonCount, holeCount]);

  useEffect(() => {
    initializePigeonsAndHoles();
  }, [initializePigeonsAndHoles]);

  // Check if principle is triggered
  useEffect(() => {
    const holeCounts: Record<number, number> = {};
    pigeons.forEach((p) => {
      if (p.assignedHole !== null) {
        holeCounts[p.assignedHole] = (holeCounts[p.assignedHole] || 0) + 1;
      }
    });
    const hasOverflow = Object.values(holeCounts).some((count) => count >= 2);
    setPrincipleTriggered(hasOverflow);
  }, [pigeons]);

  // Draw on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Count pigeons in each hole
    const holeCounts: Record<number, number> = {};
    pigeons.forEach((p) => {
      if (p.assignedHole !== null) {
        holeCounts[p.assignedHole] = (holeCounts[p.assignedHole] || 0) + 1;
      }
    });

    // Draw holes
    holes.forEach((hole) => {
      const count = holeCounts[hole.id] || 0;
      const isOverflowing = count >= 2;

      // Hole background
      ctx.fillStyle = isOverflowing ? '#fecaca' : '#f3f4f6';
      ctx.strokeStyle = isOverflowing ? '#ef4444' : '#9ca3af';
      ctx.lineWidth = isOverflowing ? 3 : 2;

      // Draw hole (nest shape)
      ctx.beginPath();
      ctx.moveTo(hole.x, hole.y);
      ctx.lineTo(hole.x, hole.y + hole.height - 20);
      ctx.quadraticCurveTo(
        hole.x + hole.width / 2,
        hole.y + hole.height + 10,
        hole.x + hole.width,
        hole.y + hole.height - 20
      );
      ctx.lineTo(hole.x + hole.width, hole.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hole label
      ctx.fillStyle = '#374151';
      ctx.font = '14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(`Hole ${hole.id + 1}`, hole.x + hole.width / 2, hole.y + hole.height + 30);

      if (count > 0) {
        ctx.fillStyle = isOverflowing ? '#dc2626' : '#059669';
        ctx.font = 'bold 12px system-ui';
        ctx.fillText(`(${count})`, hole.x + hole.width / 2, hole.y + hole.height + 45);
      }
    });

    // Draw pigeons
    pigeons.forEach((pigeon, index) => {
      const isDragging = draggingPigeon === pigeon.id;
      const isInOverflowHole =
        pigeon.assignedHole !== null && (holeCounts[pigeon.assignedHole] || 0) >= 2;

      // Pigeon body (circle)
      ctx.beginPath();
      ctx.arc(pigeon.x, pigeon.y, PIGEON_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = isDragging
        ? '#93c5fd'
        : isInOverflowHole
          ? '#fca5a5'
          : '#d1d5db';
      ctx.fill();
      ctx.strokeStyle = isDragging
        ? '#2563eb'
        : isInOverflowHole
          ? '#dc2626'
          : '#6b7280';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Pigeon number
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${index + 1}`, pigeon.x, pigeon.y);
    });

    // Draw instructions
    ctx.fillStyle = '#6b7280';
    ctx.font = '12px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Drag pigeons into holes', canvas.width / 2, 10);
  }, [pigeons, holes, draggingPigeon]);

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const findPigeonAt = (x: number, y: number): Pigeon | null => {
    for (const pigeon of pigeons) {
      const dist = Math.sqrt((x - pigeon.x) ** 2 + (y - pigeon.y) ** 2);
      if (dist <= PIGEON_RADIUS) {
        return pigeon;
      }
    }
    return null;
  };

  const findHoleAt = (x: number, y: number): Hole | null => {
    for (const hole of holes) {
      if (
        x >= hole.x &&
        x <= hole.x + hole.width &&
        y >= hole.y &&
        y <= hole.y + hole.height
      ) {
        return hole;
      }
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoords(e);
    const pigeon = findPigeonAt(coords.x, coords.y);
    if (pigeon) {
      setDraggingPigeon(pigeon.id);
      setDragOffset({
        x: coords.x - pigeon.x,
        y: coords.y - pigeon.y,
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggingPigeon) return;

    const coords = getCanvasCoords(e);
    setPigeons((prev) =>
      prev.map((p) =>
        p.id === draggingPigeon
          ? { ...p, x: coords.x - dragOffset.x, y: coords.y - dragOffset.y }
          : p
      )
    );
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggingPigeon) return;

    const coords = getCanvasCoords(e);
    const hole = findHoleAt(coords.x, coords.y);

    setPigeons((prev) =>
      prev.map((p) => {
        if (p.id !== draggingPigeon) return p;

        if (hole) {
          // Snap pigeon to hole center
          return {
            ...p,
            x: hole.x + hole.width / 2,
            y: hole.y + 40,
            assignedHole: hole.id,
          };
        } else {
          // Return to start position if dropped outside holes
          return {
            ...p,
            assignedHole: null,
          };
        }
      })
    );

    setDraggingPigeon(null);
  };

  const handleMouseLeave = () => {
    setDraggingPigeon(null);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Basic Pigeonhole Demo
      </h3>
      <p className="text-muted-foreground mb-4">
        Drag the pigeons into the holes. When you have more pigeons than holes, at least one hole must contain 2+ pigeons!
      </p>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">
            Pigeons:
          </label>
          <RangeInput
            min={2}
            max={10}
            value={pigeonCount}
            onChange={(e) => setPigeonCount(Number(e.target.value))}
            className="w-24"
          />
          <span className="text-sm font-mono w-6 text-foreground">
            {pigeonCount}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">
            Holes:
          </label>
          <RangeInput
            min={2}
            max={8}
            value={holeCount}
            onChange={(e) => setHoleCount(Number(e.target.value))}
            className="w-24"
          />
          <span className="text-sm font-mono w-6 text-foreground">
            {holeCount}
          </span>
        </div>

        <ActionButton onClick={initializePigeonsAndHoles} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          <span className="text-sm">Reset</span>
        </ActionButton>
      </div>

      {/* Status indicator */}
      {pigeonCount > holeCount && (
        <div
          className={`mb-4 p-3 rounded-lg flex items-start gap-2 ${
            principleTriggered
              ? 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200'
              : 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-200'
          }`}
        >
          <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            {principleTriggered ? (
              <span>
                <strong>Pigeonhole Principle Triggered!</strong> With {pigeonCount} pigeons and only {holeCount} holes,
                at least one hole must contain 2 or more pigeons.
              </span>
            ) : (
              <span>
                You have <strong>{pigeonCount} pigeons</strong> and <strong>{holeCount} holes</strong>.
                Since {pigeonCount} &gt; {holeCount}, the pigeonhole principle guarantees at least one hole
                will have 2+ pigeons. Try placing all pigeons!
              </span>
            )}
          </div>
        </div>
      )}

      {/* Canvas */}
      <div className="bg-muted/50 rounded-lg p-2 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={320}
          className="w-full cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        />
      </div>

      {/* Key concept */}
      <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">
          Key Insight
        </h4>
        <p className="text-sm text-rose-700 dark:text-rose-300">
          If n+1 objects are placed into n containers, at least one container must hold more than one object.
          This simple fact is surprisingly powerful in mathematics!
        </p>
      </div>
    </div>
  );
}
