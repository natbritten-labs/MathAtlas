'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { drawPropagator, drawVertex } from '@/lib/particle-physics/feynman';
import { PropagatorType } from '@/lib/particle-physics/types';
import { ActionButton } from '@/components/shared/DemoControls';

interface BuilderVertex {
  id: string;
  x: number;
  y: number;
}

interface BuilderPropagator {
  id: string;
  fromId: string;
  toId: string;
  type: PropagatorType;
  color: string;
}

const PROPAGATOR_OPTIONS: { type: PropagatorType; label: string; color: string }[] = [
  { type: 'fermion', label: 'Fermion', color: '#ffffff' },
  { type: 'photon', label: 'Photon', color: '#3b82f6' },
  { type: 'gluon', label: 'Gluon', color: '#ef4444' },
  { type: 'weak_boson', label: 'W/Z Boson', color: '#a855f7' },
  { type: 'higgs', label: 'Higgs', color: '#10b981' },
];

const WIDTH = 700;
const HEIGHT = 500;

/**
 * FeynmanDiagramBuilder -- Interactive drag-and-drop Feynman diagram builder.
 * Click empty space to place vertices. Click one vertex then another to draw
 * a propagator between them. Select propagator type from the toolbar below.
 */
export function FeynmanDiagramBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [vertices, setVertices] = useState<BuilderVertex[]>([]);
  const [propagators, setPropagators] = useState<BuilderPropagator[]>([]);
  const [selectedType, setSelectedType] = useState<number>(0);
  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [hoveredVertex, setHoveredVertex] = useState<string | null>(null);
  const [nextVertexId, setNextVertexId] = useState(1);
  const [nextPropId, setNextPropId] = useState(1);

  const getCanvasCoords = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    },
    []
  );

  const findVertexAt = useCallback(
    (x: number, y: number): BuilderVertex | null => {
      for (const v of vertices) {
        if (Math.hypot(v.x - x, v.y - y) < 16) return v;
      }
      return null;
    },
    [vertices]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);
      const hitVertex = findVertexAt(x, y);

      if (hitVertex) {
        if (selectedVertex === null) {
          // First vertex selected
          setSelectedVertex(hitVertex.id);
        } else if (selectedVertex === hitVertex.id) {
          // Deselect
          setSelectedVertex(null);
        } else {
          // Second vertex selected -- create propagator
          const opt = PROPAGATOR_OPTIONS[selectedType];
          setPropagators((prev) => [
            ...prev,
            {
              id: `prop-${nextPropId}`,
              fromId: selectedVertex,
              toId: hitVertex.id,
              type: opt.type,
              color: opt.color,
            },
          ]);
          setNextPropId((n) => n + 1);
          setSelectedVertex(null);
        }
      } else {
        // Place a new vertex on empty space
        if (selectedVertex !== null) {
          // Cancel selection if clicking empty area
          setSelectedVertex(null);
          return;
        }
        const id = `v-${nextVertexId}`;
        setVertices((prev) => [...prev, { id, x, y }]);
        setNextVertexId((n) => n + 1);
      }
    },
    [getCanvasCoords, findVertexAt, selectedVertex, selectedType, nextVertexId, nextPropId]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);
      setMousePos({ x, y });
      const hit = findVertexAt(x, y);
      setHoveredVertex(hit ? hit.id : null);
    },
    [getCanvasCoords, findVertexAt]
  );

  const handleClear = useCallback(() => {
    setVertices([]);
    setPropagators([]);
    setSelectedVertex(null);
    setNextVertexId(1);
    setNextPropId(1);
  }, []);

  // Rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Feynman Diagram Builder', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Click to place vertices. Click two vertices to connect them.', 16, 48);

      // Draw subtle grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      for (let gx = 50; gx < WIDTH; gx += 50) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, HEIGHT);
        ctx.stroke();
      }
      for (let gy = 50; gy < HEIGHT; gy += 50) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(WIDTH, gy);
        ctx.stroke();
      }

      // Draw propagators
      for (const prop of propagators) {
        const fromV = vertices.find((v) => v.id === prop.fromId);
        const toV = vertices.find((v) => v.id === prop.toId);
        if (fromV && toV) {
          drawPropagator(ctx, fromV.x, fromV.y, toV.x, toV.y, prop.type, prop.color, 2.5);
        }
      }

      // Ghost preview line from selected vertex to mouse
      if (selectedVertex && mousePos) {
        const fromV = vertices.find((v) => v.id === selectedVertex);
        if (fromV) {
          const opt = PROPAGATOR_OPTIONS[selectedType];
          ctx.globalAlpha = 0.35 + 0.1 * Math.sin(time * 4);
          drawPropagator(ctx, fromV.x, fromV.y, mousePos.x, mousePos.y, opt.type, opt.color, 2);
          ctx.globalAlpha = 1;
        }
      }

      // Draw vertices
      for (const v of vertices) {
        const isSelected = v.id === selectedVertex;
        const isHovered = v.id === hoveredVertex;

        // Glow
        if (isSelected || isHovered) {
          const glowR = isSelected ? 20 : 14;
          const glowC = isSelected ? 'rgba(244, 63, 94,' : 'rgba(255, 255, 255,';
          const grd = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, glowR);
          grd.addColorStop(0, `${glowC} 0.5)`);
          grd.addColorStop(1, `${glowC} 0)`);
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(v.x, v.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Pulse ring for selected vertex
        if (isSelected) {
          const pulseR = 12 + 4 * Math.sin(time * 5);
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(v.x, v.y, pulseR, 0, Math.PI * 2);
          ctx.stroke();
        }

        const color = isSelected ? '#f43f5e' : '#ffffff';
        const radius = isSelected ? 6 : isHovered ? 5.5 : 4.5;
        drawVertex(ctx, v.x, v.y, radius, color);
      }

      // Instructions overlay when empty
      if (vertices.length === 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Click anywhere to place your first vertex', WIDTH / 2, HEIGHT / 2);
        ctx.textAlign = 'left';
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [vertices, propagators, selectedVertex, hoveredVertex, mousePos, selectedType]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        onClick={handleClick}
        onMouseMove={handleMouseMove}
      />
      <div className="p-3 flex flex-wrap items-center gap-3">
        <span className="text-gray-400 text-xs mr-1">Propagator:</span>
        {PROPAGATOR_OPTIONS.map((opt, i) => (
          <button
            key={opt.type}
            onClick={() => setSelectedType(i)}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              selectedType === i
                ? 'ring-2 ring-offset-1 ring-offset-gray-900'
                : 'opacity-60 hover:opacity-90'
            }`}
            style={{
              backgroundColor:
                selectedType === i ? opt.color + '33' : 'rgba(255,255,255,0.08)',
              color: opt.color,
              borderColor: opt.color,
              ...(selectedType === i ? { ringColor: opt.color } : {}),
            }}
          >
            {opt.label}
          </button>
        ))}
        <div className="flex-1" />
        <span className="text-gray-500 text-xs">
          {vertices.length} vertices, {propagators.length} propagators
        </span>
        <ActionButton onClick={handleClear}>
          Clear
        </ActionButton>
      </div>
    </div>
  );
}
