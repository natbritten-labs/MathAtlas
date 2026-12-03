'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Wind, Circle, RotateCw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type ElementType = 'source' | 'sink' | 'vortex' | 'uniform';

interface FlowElementData {
  id: number;
  type: ElementType;
  x: number; // canvas coordinates
  y: number;
  strength: number;
}

let nextId = 1;

function velocityFromElement(
  el: FlowElementData,
  px: number,
  py: number
): [number, number] {
  const eps = 4; // in canvas pixels, prevents singularity

  if (el.type === 'uniform') {
    return [el.strength * 30, 0];
  }

  const dx = px - el.x;
  const dy = py - el.y;
  const r2 = dx * dx + dy * dy + eps * eps;

  switch (el.type) {
    case 'source': {
      const Q = el.strength * 500;
      return [(Q * dx) / (2 * Math.PI * r2), (Q * dy) / (2 * Math.PI * r2)];
    }
    case 'sink': {
      const Q = el.strength * 500;
      return [(-Q * dx) / (2 * Math.PI * r2), (-Q * dy) / (2 * Math.PI * r2)];
    }
    case 'vortex': {
      const G = el.strength * 500;
      return [(-G * dy) / (2 * Math.PI * r2), (G * dx) / (2 * Math.PI * r2)];
    }
  }
}

function combinedVelocity(
  elements: FlowElementData[],
  px: number,
  py: number
): [number, number] {
  let vx = 0;
  let vy = 0;
  for (const el of elements) {
    const [evx, evy] = velocityFromElement(el, px, py);
    vx += evx;
    vy += evy;
  }
  return [vx, vy];
}

/**
 * SuperpositionBuilder - Drag-and-drop potential flow superposition playground.
 *
 * Students place sources, sinks, vortices, and uniform flow on the canvas
 * and see the combined streamlines update in real time. Elements can be
 * repositioned by dragging and their strengths can be adjusted.
 */
export function SuperpositionBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [elements, setElements] = useState<FlowElementData[]>([
    { id: nextId++, type: 'uniform', x: 0, y: 0, strength: 1.0 },
    { id: nextId++, type: 'source', x: 350, y: 250, strength: 2.0 },
  ]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const WIDTH = 700;
  const HEIGHT = 500;

  const addElement = useCallback((type: ElementType) => {
    const newEl: FlowElementData = {
      id: nextId++,
      type,
      x: 250 + Math.random() * 200,
      y: 150 + Math.random() * 200,
      strength: type === 'uniform' ? 1.0 : 2.0,
    };
    setElements((prev) => [...prev, newEl]);
    setSelectedId(newEl.id);
  }, []);

  const deleteSelected = useCallback(() => {
    if (selectedId !== null) {
      setElements((prev) => prev.filter((el) => el.id !== selectedId));
      setSelectedId(null);
    }
  }, [selectedId]);

  const updateStrength = useCallback((id: number, strength: number) => {
    setElements((prev) =>
      prev.map((el) => (el.id === id ? { ...el, strength } : el))
    );
  }, []);

  // --- Pointer handlers ---
  const getCanvasPos = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
      const canvas = canvasRef.current;
      if (!canvas) return [0, 0];
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      return [
        (e.clientX - rect.left) * scaleX,
        (e.clientY - rect.top) * scaleY,
      ];
    },
    []
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const [px, py] = getCanvasPos(e);

      // Check if clicking on an element (within 20px)
      let found: FlowElementData | null = null;
      for (const el of elements) {
        if (el.type === 'uniform') continue;
        const dx = px - el.x;
        const dy = py - el.y;
        if (Math.sqrt(dx * dx + dy * dy) < 20) {
          found = el;
          break;
        }
      }

      if (found) {
        setSelectedId(found.id);
        setDragging(found.id);
        dragOffsetRef.current = { dx: px - found.x, dy: py - found.y };
        (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
      } else {
        setSelectedId(null);
      }
    },
    [elements, getCanvasPos]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (dragging === null) return;
      const [px, py] = getCanvasPos(e);
      setElements((prev) =>
        prev.map((el) =>
          el.id === dragging
            ? {
                ...el,
                x: px - dragOffsetRef.current.dx,
                y: py - dragOffsetRef.current.dy,
              }
            : el
        )
      );
    },
    [dragging, getCanvasPos]
  );

  const handlePointerUp = useCallback(() => {
    setDragging(null);
  }, []);

  // --- Drawing ---
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw streamlines via RK4 integration
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)';
    ctx.lineWidth = 1;

    const numSeeds = 32;
    const dt = 1.5;
    const maxSteps = 400;

    for (let i = 0; i < numSeeds; i++) {
      // Seed from left edge
      let sx = 0;
      let sy = (HEIGHT * (i + 0.5)) / numSeeds;

      ctx.beginPath();
      ctx.moveTo(sx, sy);

      for (let step = 0; step < maxSteps; step++) {
        // RK4
        const [k1x, k1y] = combinedVelocity(elements, sx, sy);
        const s1 = Math.sqrt(k1x * k1x + k1y * k1y);
        if (s1 < 0.01) break;
        const n1x = k1x / s1;
        const n1y = k1y / s1;

        const [k2x, k2y] = combinedVelocity(
          elements,
          sx + n1x * dt * 0.5,
          sy + n1y * dt * 0.5
        );
        const s2 = Math.sqrt(k2x * k2x + k2y * k2y);
        if (s2 < 0.01) break;
        const n2x = k2x / s2;
        const n2y = k2y / s2;

        const [k3x, k3y] = combinedVelocity(
          elements,
          sx + n2x * dt * 0.5,
          sy + n2y * dt * 0.5
        );
        const s3 = Math.sqrt(k3x * k3x + k3y * k3y);
        if (s3 < 0.01) break;
        const n3x = k3x / s3;
        const n3y = k3y / s3;

        const [k4x, k4y] = combinedVelocity(
          elements,
          sx + n3x * dt,
          sy + n3y * dt
        );
        const s4 = Math.sqrt(k4x * k4x + k4y * k4y);
        if (s4 < 0.01) break;
        const n4x = k4x / s4;
        const n4y = k4y / s4;

        sx += (dt / 6) * (n1x + 2 * n2x + 2 * n3x + n4x);
        sy += (dt / 6) * (n1y + 2 * n2y + 2 * n3y + n4y);

        if (sx < -10 || sx > WIDTH + 10 || sy < -10 || sy > HEIGHT + 10) break;

        ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // Draw element icons
    for (const el of elements) {
      if (el.type === 'uniform') continue;

      const isSelected = el.id === selectedId;

      // Glow ring when selected
      if (isSelected) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(el.x, el.y, 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Icon circle
      ctx.fillStyle =
        el.type === 'source'
          ? '#22c55e'
          : el.type === 'sink'
          ? '#ef4444'
          : '#a78bfa';
      ctx.beginPath();
      ctx.arc(el.x, el.y, 10, 0, Math.PI * 2);
      ctx.fill();

      // Symbol
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sym = el.type === 'source' ? '+' : el.type === 'sink' ? '\u2212' : '\u21BB';
      ctx.fillText(sym, el.x, el.y + 1);
    }

    ctx.textBaseline = 'alphabetic';

    // Label
    ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Drag elements to reposition \u00B7 Streamlines update in real time', 10, HEIGHT - 10);
  }, [elements, selectedId]);

  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  const selectedEl = elements.find((el) => el.id === selectedId);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton onClick={() => addElement('source')} size="default" className="gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          Add Source
        </ActionButton>
        <ActionButton onClick={() => addElement('sink')} size="default" className="gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          Add Sink
        </ActionButton>
        <ActionButton onClick={() => addElement('vortex')} size="default" className="gap-1.5">
          <RotateCw className="w-3.5 h-3.5" />
          Add Vortex
        </ActionButton>
        <ActionButton onClick={() => addElement('uniform')} size="default" className="gap-1.5">
          <Wind className="w-3.5 h-3.5" />
          Add Uniform Flow
        </ActionButton>

        {selectedEl && (
          <ActionButton onClick={deleteSelected} size="default" className="gap-1.5 ml-auto">
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </ActionButton>
        )}
      </div>

      {/* Canvas */}
      <div className="relative rounded-xl overflow-hidden border border-border bg-gray-900">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-grab active:cursor-grabbing touch-none"
          style={{ aspectRatio: `${WIDTH}/${HEIGHT}` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />
      </div>

      {/* Selected element controls */}
      {selectedEl && (
        <div className="flex flex-wrap gap-4 items-center bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-2">
            <Circle
              className="w-4 h-4"
              style={{
                color:
                  selectedEl.type === 'source'
                    ? '#22c55e'
                    : selectedEl.type === 'sink'
                    ? '#ef4444'
                    : selectedEl.type === 'vortex'
                    ? '#a78bfa'
                    : '#94a3b8',
              }}
            />
            <span className="text-sm font-medium text-foreground/80 capitalize">
              {selectedEl.type}
            </span>
          </div>
          <div className="flex-1 min-w-[200px]">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">Strength</span>
              <span className="text-gray-500 font-mono">
                {selectedEl.strength.toFixed(2)}
              </span>
            </div>
            <RangeInput
              min={0.1}
              max={5.0}
              step={0.1}
              value={selectedEl.strength}
              onChange={(e) =>
                updateStrength(selectedEl.id, parseFloat(e.target.value))
              }
              className="w-full"
            />
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-green-500" />
          Source
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-red-500" />
          Sink
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-purple-400" />
          Vortex
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 bg-gray-400 rounded" />
          Uniform Flow (no icon)
        </span>
      </div>
    </div>
  );
}
