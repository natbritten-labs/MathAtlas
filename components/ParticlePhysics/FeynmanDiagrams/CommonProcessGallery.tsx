'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { drawPropagator, drawVertex, COMMON_DIAGRAMS } from '@/lib/particle-physics/feynman';
import { FeynmanDiagram } from '@/lib/particle-physics/types';
import { ActionButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 480;

/** Margin layout constants */
const MARGIN_LEFT = 100;
const MARGIN_RIGHT = 100;
const MARGIN_TOP = 80;
const MARGIN_BOTTOM = 60;
const DRAW_W = WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
const DRAW_H = HEIGHT - MARGIN_TOP - MARGIN_BOTTOM;

/** Colors by propagator type */
const TYPE_COLORS: Record<string, string> = {
  fermion: '#ffffff',
  photon: '#3b82f6',
  gluon: '#ef4444',
  weak_boson: '#a855f7',
  higgs: '#10b981',
  scalar: '#10b981',
};

interface ResolvedPos {
  x: number;
  y: number;
}

/**
 * Resolve a vertex id to pixel coordinates.
 * Named vertices (v1, v2, ...) use diagram.vertices.
 * External endpoints (in1, in2, out1, out2, out3) are placed at the edges.
 */
function resolvePosition(
  id: string,
  diagram: FeynmanDiagram,
  externalMap: Map<string, ResolvedPos>
): ResolvedPos {
  // Check diagram vertices first
  const vert = diagram.vertices.find((v) => v.id === id);
  if (vert) {
    return {
      x: MARGIN_LEFT + vert.x * DRAW_W,
      y: MARGIN_TOP + vert.y * DRAW_H,
    };
  }
  // External map
  const ext = externalMap.get(id);
  if (ext) return ext;
  // Fallback center
  return { x: WIDTH / 2, y: HEIGHT / 2 };
}

/**
 * Build positions for external (in/out) nodes for a given diagram.
 */
function buildExternalMap(diagram: FeynmanDiagram): Map<string, ResolvedPos> {
  const map = new Map<string, ResolvedPos>();
  const inIds: string[] = [];
  const outIds: string[] = [];

  for (const p of diagram.propagators) {
    if (p.from.startsWith('in') && !inIds.includes(p.from)) inIds.push(p.from);
    if (p.to.startsWith('in') && !inIds.includes(p.to)) inIds.push(p.to);
    if (p.from.startsWith('out') && !outIds.includes(p.from)) outIds.push(p.from);
    if (p.to.startsWith('out') && !outIds.includes(p.to)) outIds.push(p.to);
  }

  inIds.sort();
  outIds.sort();

  const inSpacing = DRAW_H / (inIds.length + 1);
  inIds.forEach((id, i) => {
    map.set(id, { x: MARGIN_LEFT - 40, y: MARGIN_TOP + inSpacing * (i + 1) });
  });

  const outSpacing = DRAW_H / (outIds.length + 1);
  outIds.forEach((id, i) => {
    map.set(id, { x: WIDTH - MARGIN_RIGHT + 40, y: MARGIN_TOP + outSpacing * (i + 1) });
  });

  return map;
}

/**
 * Get a point along a line segment at parameter t in [0,1].
 */
function lerpPoint(p1: ResolvedPos, p2: ResolvedPos, t: number): ResolvedPos {
  return { x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t };
}

/**
 * CommonProcessGallery -- Gallery of famous Feynman diagrams.
 * Navigate with prev/next buttons. Animated particle flow dots
 * travel along each propagator line.
 */
export function CommonProcessGallery() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [currentIndex, setCurrentIndex] = useState(0);

  const diagram = COMMON_DIAGRAMS[currentIndex];

  const handlePrev = useCallback(() => {
    setCurrentIndex((i) => (i - 1 + COMMON_DIAGRAMS.length) % COMMON_DIAGRAMS.length);
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((i) => (i + 1) % COMMON_DIAGRAMS.length);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.012;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const currentDiagram = COMMON_DIAGRAMS[currentIndex];
      const extMap = buildExternalMap(currentDiagram);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Common Feynman Diagrams', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '12px sans-serif';
      ctx.fillText(
        `${currentIndex + 1} / ${COMMON_DIAGRAMS.length}`,
        WIDTH - 60,
        28
      );

      // Diagram name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(currentDiagram.name || '', WIDTH / 2, MARGIN_TOP - 20);
      ctx.textAlign = 'left';

      // Time arrow
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(MARGIN_LEFT - 40, HEIGHT - 30);
      ctx.lineTo(WIDTH - MARGIN_RIGHT + 40, HEIGHT - 30);
      ctx.stroke();
      ctx.setLineDash([]);
      // Arrow tip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.beginPath();
      ctx.moveTo(WIDTH - MARGIN_RIGHT + 40, HEIGHT - 30);
      ctx.lineTo(WIDTH - MARGIN_RIGHT + 30, HEIGHT - 34);
      ctx.lineTo(WIDTH - MARGIN_RIGHT + 30, HEIGHT - 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('time', WIDTH / 2, HEIGHT - 22);
      ctx.textAlign = 'left';

      // Draw propagators
      for (const prop of currentDiagram.propagators) {
        const from = resolvePosition(prop.from, currentDiagram, extMap);
        const to = resolvePosition(prop.to, currentDiagram, extMap);
        const color = TYPE_COLORS[prop.type] || '#ffffff';

        drawPropagator(ctx, from.x, from.y, to.x, to.y, prop.type, color, 2.5);

        // Label
        if (prop.label) {
          const mid = lerpPoint(from, to, 0.5);
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const nx = dist > 0 ? -dy / dist : 0;
          const ny = dist > 0 ? dx / dist : 0;
          const labelOffset = 16;
          ctx.fillStyle = color;
          ctx.font = 'bold 12px serif';
          ctx.textAlign = 'center';
          ctx.fillText(prop.label, mid.x + nx * labelOffset, mid.y + ny * labelOffset + 4);
          ctx.textAlign = 'left';
        }
      }

      // Draw vertices
      for (const vert of currentDiagram.vertices) {
        const pos = resolvePosition(vert.id, currentDiagram, extMap);
        drawVertex(ctx, pos.x, pos.y, 5, '#ffffff');
      }

      // Animate flowing dots along propagators
      for (let pi = 0; pi < currentDiagram.propagators.length; pi++) {
        const prop = currentDiagram.propagators[pi];
        const from = resolvePosition(prop.from, currentDiagram, extMap);
        const to = resolvePosition(prop.to, currentDiagram, extMap);
        const color = TYPE_COLORS[prop.type] || '#ffffff';

        // Check if internal (between two diagram vertices)
        const isInternal =
          currentDiagram.vertices.some((v) => v.id === prop.from) &&
          currentDiagram.vertices.some((v) => v.id === prop.to);

        const numDots = 3;
        const speed = 0.6;

        for (let d = 0; d < numDots; d++) {
          const phase = (d / numDots + time * speed + pi * 0.17) % 1;
          const dotPos = lerpPoint(from, to, phase);

          // Glow
          const glowR = isInternal ? 8 : 6;
          const grd = ctx.createRadialGradient(
            dotPos.x, dotPos.y, 0,
            dotPos.x, dotPos.y, glowR
          );
          grd.addColorStop(0, color);
          grd.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(dotPos.x, dotPos.y, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Dot core
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(dotPos.x, dotPos.y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Description
      if (currentDiagram.description) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(currentDiagram.description, WIDTH / 2, HEIGHT - 6);
        ctx.textAlign = 'left';
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [currentIndex]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
      />
      <div className="p-3 flex items-center gap-3">
        <ActionButton onClick={handlePrev}>
          Prev
        </ActionButton>
        <ActionButton onClick={handleNext}>
          Next
        </ActionButton>
        <div className="flex-1" />
        <span className="text-gray-400 text-xs">
          {diagram.name}
        </span>
      </div>
    </div>
  );
}
