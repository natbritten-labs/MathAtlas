'use client';

import React, { useState, useRef, useCallback } from 'react';
import { RotateCcw, Plus, MousePointer } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse, type ClientPoint } from '@/hooks/useTouchDrag';

interface CTObject {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface Morphism {
  id: string;
  from: string;
  to: string;
  label: string;
}

/**
 * Demo 1: Drag-and-drop Category Builder Canvas
 * Click to place objects, drag between them to create labeled arrows
 */
export function CategoryBuilderCanvas() {
  const [objects, setObjects] = useState<CTObject[]>([
    { id: 'A', x: 100, y: 80, label: 'A' },
    { id: 'B', x: 280, y: 80, label: 'B' },
    { id: 'C', x: 190, y: 220, label: 'C' },
  ]);
  const [morphisms, setMorphisms] = useState<Morphism[]>([
    { id: 'm1', from: 'A', to: 'B', label: 'f' },
    { id: 'm2', from: 'B', to: 'C', label: 'g' },
    { id: 'm3', from: 'A', to: 'C', label: 'g∘f' },
  ]);
  const [mode, setMode] = useState<'select' | 'object' | 'arrow'>('select');
  const [dragging, setDragging] = useState<string | null>(null);
  const [arrowStart, setArrowStart] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const nextLabel = useRef(0);
  const nextMorphLabel = useRef(0);

  const getMousePos = useCallback((e: ClientPoint) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 400,
      y: ((e.clientY - rect.top) / rect.height) * 300,
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    const pos = getMousePos(e);

    if (mode === 'object') {
      const label = String.fromCharCode(65 + objects.length + nextLabel.current);
      nextLabel.current++;
      setObjects(prev => [...prev, { id: label, x: pos.x, y: pos.y, label }]);
      return;
    }

    const hit = objects.find(o => Math.hypot(o.x - pos.x, o.y - pos.y) < 25);
    if (!hit) return;

    if (mode === 'select') {
      setDragging(hit.id);
    } else if (mode === 'arrow') {
      if (!arrowStart) {
        setArrowStart(hit.id);
      } else {
        const labels = 'fghpqrstuvw';
        const mLabel = labels[morphisms.length + nextMorphLabel.current] || `m${morphisms.length}`;
        nextMorphLabel.current++;
        setMorphisms(prev => [
          ...prev,
          { id: `m${Date.now()}`, from: arrowStart, to: hit.id, label: mLabel },
        ]);
        setArrowStart(null);
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const pos = getMousePos(e);
    setObjects(prev => prev.map(o => (o.id === dragging ? { ...o, x: pos.x, y: pos.y } : o)));
  };

  useTouchAsMouse(svgRef, {
    grabs: (at) => {
      if (mode !== 'select') return false;
      const pos = getMousePos(at);
      return objects.some(o => Math.hypot(o.x - pos.x, o.y - pos.y) < 25);
    },
  });

  const handleMouseUp = () => setDragging(null);

  const handleReset = () => {
    setObjects([
      { id: 'A', x: 100, y: 80, label: 'A' },
      { id: 'B', x: 280, y: 80, label: 'B' },
      { id: 'C', x: 190, y: 220, label: 'C' },
    ]);
    setMorphisms([
      { id: 'm1', from: 'A', to: 'B', label: 'f' },
      { id: 'm2', from: 'B', to: 'C', label: 'g' },
      { id: 'm3', from: 'A', to: 'C', label: 'g∘f' },
    ]);
    setArrowStart(null);
    nextLabel.current = 0;
    nextMorphLabel.current = 0;
  };

  const getObj = (id: string) => objects.find(o => o.id === id);

  return (
    <div>
      {/* Mode Selector */}
      <div className="flex gap-2 mb-4">
        {([
          { key: 'select', icon: <MousePointer className="w-4 h-4" />, label: 'Move' },
          { key: 'object', icon: <Plus className="w-4 h-4" />, label: 'Add Object' },
          { key: 'arrow', icon: <span className="text-sm">→</span>, label: 'Add Arrow' },
        ] as const).map(({ key, icon, label }) => (
          <ToggleButton
            pressed={mode === key}
            onPressedChange={() => { setMode(key); setArrowStart(null); }}
            size="default"
            key={key}
            className="gap-1.5"
          >
            {icon} {label}
          </ToggleButton>
        ))}
        <ActionButton onClick={handleReset} size="default" className="ml-auto gap-1.5">
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      {arrowStart && (
        <div className="mb-3 text-sm text-module font-medium">
          Click a target object to complete the arrow from {arrowStart}
        </div>
      )}

      {/* SVG Canvas */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden">
        <svg
          ref={svgRef}
          viewBox="0 0 400 300"
          className="w-full h-auto cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <defs>
            <marker id="catArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="8" markerHeight="6" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
          </defs>

          {/* Morphisms (arrows) */}
          {morphisms.map(m => {
            const from = getObj(m.from);
            const to = getObj(m.to);
            if (!from || !to) return null;
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const len = Math.hypot(dx, dy);
            if (len === 0) return null;
            const nx = dx / len;
            const ny = dy / len;
            const x1 = from.x + nx * 22;
            const y1 = from.y + ny * 22;
            const x2 = to.x - nx * 22;
            const y2 = to.y - ny * 22;
            // Offset for curved arrows when parallel
            const midX = (x1 + x2) / 2 - ny * 15;
            const midY = (y1 + y2) / 2 + nx * 15;
            return (
              <g key={m.id}>
                <path
                  d={`M${x1},${y1} Q${midX},${midY} ${x2},${y2}`}
                  fill="none"
                  className="stroke-indigo-500"
                  strokeWidth="2"
                  markerEnd="url(#catArrow)"
                />
                <text
                  x={midX}
                  y={midY - 6}
                  textAnchor="middle"
                  className="fill-indigo-700 dark:fill-indigo-300 text-[11px] font-medium italic"
                >
                  {m.label}
                </text>
              </g>
            );
          })}

          {/* Objects (nodes) */}
          {objects.map(o => (
            <g key={o.id}>
              <circle
                cx={o.x}
                cy={o.y}
                r={20}
                className={`${arrowStart === o.id ? 'fill-indigo-400' : 'fill-indigo-500'} stroke-indigo-700`}
                strokeWidth="2"
                style={{ cursor: mode === 'select' ? 'grab' : 'pointer' }}
              />
              <text
                x={o.x}
                y={o.y + 5}
                textAnchor="middle"
                className="fill-white text-sm font-bold"
                style={{ pointerEvents: 'none' }}
              >
                {o.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

    </div>
  );
}
