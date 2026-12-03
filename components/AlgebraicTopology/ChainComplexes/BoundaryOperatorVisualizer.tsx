'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Vertex { id: number; x: number; y: number; label: string; }
interface Edge { v0: number; v1: number; label: string; }
interface Face { v0: number; v1: number; v2: number; label: string; }

interface Complex {
  name: string;
  vertices: Vertex[];
  edges: Edge[];
  faces: Face[];
}

const PRESETS: Record<string, Complex> = {
  triangle: {
    name: 'Single Triangle',
    vertices: [
      { id: 0, x: 250, y: 60, label: 'v₀' },
      { id: 1, x: 100, y: 280, label: 'v₁' },
      { id: 2, x: 400, y: 280, label: 'v₂' },
    ],
    edges: [
      { v0: 0, v1: 1, label: 'e₀₁' },
      { v0: 1, v1: 2, label: 'e₁₂' },
      { v0: 0, v1: 2, label: 'e₀₂' },
    ],
    faces: [
      { v0: 0, v1: 1, v2: 2, label: 'σ' },
    ],
  },
  tetrahedron: {
    name: 'Tetrahedron Boundary',
    vertices: [
      { id: 0, x: 250, y: 40, label: 'v₀' },
      { id: 1, x: 100, y: 250, label: 'v₁' },
      { id: 2, x: 400, y: 250, label: 'v₂' },
      { id: 3, x: 250, y: 180, label: 'v₃' },
    ],
    edges: [
      { v0: 0, v1: 1, label: 'e₀₁' },
      { v0: 0, v1: 2, label: 'e₀₂' },
      { v0: 0, v1: 3, label: 'e₀₃' },
      { v0: 1, v1: 2, label: 'e₁₂' },
      { v0: 1, v1: 3, label: 'e₁₃' },
      { v0: 2, v1: 3, label: 'e₂₃' },
    ],
    faces: [
      { v0: 0, v1: 1, v2: 2, label: 'σ₀₁₂' },
      { v0: 0, v1: 1, v2: 3, label: 'σ₀₁₃' },
      { v0: 0, v1: 2, v2: 3, label: 'σ₀₂₃' },
      { v0: 1, v1: 2, v2: 3, label: 'σ₁₂₃' },
    ],
  },
  twoTriangles: {
    name: 'Two Triangles (shared edge)',
    vertices: [
      { id: 0, x: 250, y: 60, label: 'v₀' },
      { id: 1, x: 100, y: 280, label: 'v₁' },
      { id: 2, x: 400, y: 280, label: 'v₂' },
      { id: 3, x: 250, y: 320, label: 'v₃' },
    ],
    edges: [
      { v0: 0, v1: 1, label: 'e₀₁' },
      { v0: 0, v1: 2, label: 'e₀₂' },
      { v0: 1, v1: 2, label: 'e₁₂' },
      { v0: 1, v1: 3, label: 'e₁₃' },
      { v0: 2, v1: 3, label: 'e₂₃' },
    ],
    faces: [
      { v0: 0, v1: 1, v2: 2, label: 'σ₁' },
      { v0: 1, v1: 2, v2: 3, label: 'σ₂' },
    ],
  },
};

type SelectedType = 'none' | 'vertex' | 'edge' | 'face';

/**
 * Demo 1: Boundary Operator Visualizer
 * Click a simplex to see its boundary computed with signs.
 * Apply ∂ twice to see terms annihilate (∂² = 0).
 */
export function BoundaryOperatorVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetKey, setPresetKey] = useState('triangle');
  const [selectedType, setSelectedType] = useState<SelectedType>('none');
  const [selectedIdx, setSelectedIdx] = useState(-1);
  const [showBoundaryOfBoundary, setShowBoundaryOfBoundary] = useState(false);
  const [annihilateAnim, setAnnihilateAnim] = useState(0);
  const [useZ2, setUseZ2] = useState(false);

  const complex = PRESETS[presetKey];

  const getVertex = (id: number) => complex.vertices.find((v) => v.id === id)!;

  // Compute boundary description
  const getBoundaryDesc = useCallback(() => {
    if (selectedType === 'vertex') return { terms: [], desc: '∂(vertex) = 0' };
    if (selectedType === 'edge' && selectedIdx >= 0) {
      const e = complex.edges[selectedIdx];
      const v0 = getVertex(e.v0);
      const v1 = getVertex(e.v1);
      return {
        terms: [
          { sign: useZ2 ? '+' : '+', vertex: e.v1, label: v1.label },
          { sign: useZ2 ? '+' : '−', vertex: e.v0, label: v0.label },
        ],
        desc: `∂(${e.label}) = ${v1.label} ${useZ2 ? '+' : '−'} ${v0.label}`,
      };
    }
    if (selectedType === 'face' && selectedIdx >= 0) {
      const f = complex.faces[selectedIdx];
      // ∂[v0,v1,v2] = [v1,v2] - [v0,v2] + [v0,v1]
      const signs = useZ2 ? ['+', '+', '+'] : ['+', '−', '+'];
      return {
        terms: [
          { sign: signs[0], edge: [f.v1, f.v2], label: `[${getVertex(f.v1).label},${getVertex(f.v2).label}]` },
          { sign: signs[1], edge: [f.v0, f.v2], label: `[${getVertex(f.v0).label},${getVertex(f.v2).label}]` },
          { sign: signs[2], edge: [f.v0, f.v1], label: `[${getVertex(f.v0).label},${getVertex(f.v1).label}]` },
        ],
        desc: `∂(${f.label}) = ${signs[0]}[${getVertex(f.v1).label},${getVertex(f.v2).label}] ${signs[1]} [${getVertex(f.v0).label},${getVertex(f.v2).label}] ${signs[2]} [${getVertex(f.v0).label},${getVertex(f.v1).label}]`,
      };
    }
    return { terms: [], desc: 'Click a simplex to see its boundary' };
  }, [selectedType, selectedIdx, complex, useZ2]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);

      setShowBoundaryOfBoundary(false);
      setAnnihilateAnim(0);

      // Check faces first (click on interior)
      for (let i = 0; i < complex.faces.length; i++) {
        const f = complex.faces[i];
        const a = getVertex(f.v0);
        const b = getVertex(f.v1);
        const c = getVertex(f.v2);
        if (pointInTriangle(x, y, a.x, a.y, b.x, b.y, c.x, c.y)) {
          setSelectedType('face');
          setSelectedIdx(i);
          return;
        }
      }

      // Check edges
      for (let i = 0; i < complex.edges.length; i++) {
        const edge = complex.edges[i];
        const a = getVertex(edge.v0);
        const b = getVertex(edge.v1);
        if (distToSegment(x, y, a.x, a.y, b.x, b.y) < 12) {
          setSelectedType('edge');
          setSelectedIdx(i);
          return;
        }
      }

      // Check vertices
      for (let i = 0; i < complex.vertices.length; i++) {
        const v = complex.vertices[i];
        const dx = x - v.x;
        const dy = y - v.y;
        if (dx * dx + dy * dy < 400) {
          setSelectedType('vertex');
          setSelectedIdx(i);
          return;
        }
      }

      setSelectedType('none');
      setSelectedIdx(-1);
    },
    [complex]
  );

  // Annihilation animation
  useEffect(() => {
    if (!showBoundaryOfBoundary || annihilateAnim >= 1) return;
    const start = performance.now();
    const duration = 1500;
    let frame: number;
    const animate = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setAnnihilateAnim(t);
      if (t < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [showBoundaryOfBoundary, annihilateAnim]);

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const boundary = getBoundaryDesc();

    // Draw faces
    for (let i = 0; i < complex.faces.length; i++) {
      const f = complex.faces[i];
      const a = getVertex(f.v0);
      const b = getVertex(f.v1);
      const c = getVertex(f.v2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();

      const isSelected = selectedType === 'face' && selectedIdx === i;
      ctx.fillStyle = isSelected ? 'rgba(244, 63, 94, 0.25)' : 'rgba(244, 63, 94, 0.08)';
      ctx.fill();
    }

    // Draw boundary-highlighted edges
    if (selectedType === 'face' && selectedIdx >= 0) {
      const terms = boundary.terms;
      for (let t = 0; t < terms.length; t++) {
        const term = terms[t] as { sign: string; edge: number[]; label: string };
        if (!term.edge) continue;
        const a = getVertex(term.edge[0]);
        const b = getVertex(term.edge[1]);
        const isPositive = term.sign === '+';

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = isPositive ? '#e11d48' : '#64748b';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Sign label at midpoint
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = isPositive ? '#e11d48' : '#64748b';
        ctx.textAlign = 'center';
        ctx.fillText(term.sign, mx - 15, my - 10);
      }
    }

    // Draw all edges
    for (let i = 0; i < complex.edges.length; i++) {
      const edge = complex.edges[i];
      const a = getVertex(edge.v0);
      const b = getVertex(edge.v1);
      const isSelected = selectedType === 'edge' && selectedIdx === i;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = isSelected ? '#e11d48' : 'rgba(244, 63, 94, 0.5)';
      ctx.lineWidth = isSelected ? 3 : 1.5;
      ctx.stroke();
    }

    // Draw boundary-highlighted vertices (for edge boundary)
    if (selectedType === 'edge' && selectedIdx >= 0) {
      const terms = boundary.terms;
      for (const term of terms as { sign: string; vertex: number; label: string }[]) {
        const v = getVertex(term.vertex);
        const isPositive = term.sign === '+';
        ctx.beginPath();
        ctx.arc(v.x, v.y, 14, 0, Math.PI * 2);
        ctx.fillStyle = isPositive ? 'rgba(225, 29, 72, 0.3)' : 'rgba(100, 116, 139, 0.3)';
        ctx.fill();
        ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = isPositive ? '#e11d48' : '#64748b';
        ctx.textAlign = 'center';
        ctx.fillText(term.sign, v.x - 20, v.y - 16);
      }
    }

    // Draw vertices
    for (let i = 0; i < complex.vertices.length; i++) {
      const v = complex.vertices[i];
      const isSelected = selectedType === 'vertex' && selectedIdx === i;
      ctx.beginPath();
      ctx.arc(v.x, v.y, isSelected ? 10 : 7, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#be123c' : '#f43f5e';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.font = '12px serif';
      ctx.fillStyle = '#f43f5e';
      ctx.textAlign = 'center';
      ctx.fillText(v.label, v.x, v.y - 16);
    }

    // Annihilation effect
    if (showBoundaryOfBoundary && annihilateAnim > 0) {
      const alpha = Math.max(0, 1 - annihilateAnim);
      const radius = 20 + annihilateAnim * 60;

      // Flash at centroid
      const cx2 = complex.vertices.reduce((s, v) => s + v.x, 0) / complex.vertices.length;
      const cy2 = complex.vertices.reduce((s, v) => s + v.y, 0) / complex.vertices.length;

      ctx.beginPath();
      ctx.arc(cx2, cy2, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 63, 94, ${alpha * 0.4})`;
      ctx.fill();

      if (annihilateAnim > 0.7) {
        ctx.font = 'bold 24px serif';
        ctx.fillStyle = `rgba(244, 63, 94, ${Math.min(1, (annihilateAnim - 0.7) / 0.3)})`;
        ctx.textAlign = 'center';
        ctx.fillText('∂² = 0', cx2, cy2 + 8);
      }
    }
  }, [complex, selectedType, selectedIdx, showBoundaryOfBoundary, annihilateAnim, getBoundaryDesc]);

  const handleApplyBoundaryTwice = () => {
    if (selectedType === 'face' || selectedType === 'edge') {
      setShowBoundaryOfBoundary(true);
      setAnnihilateAnim(0);
    }
  };

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select
          value={presetKey}
          onChange={(e) => {
            setPresetKey(e.target.value);
            setSelectedType('none');
            setSelectedIdx(-1);
            setShowBoundaryOfBoundary(false);
          }}
          className="px-3 py-1.5 text-xs bg-secondary rounded-lg border-0 font-medium"
        >
          {Object.entries(PRESETS).map(([key, val]) => (
            <option key={key} value={key}>{val.name}</option>
          ))}
        </select>
        <ToggleButton pressed={useZ2} onPressedChange={() => setUseZ2(!useZ2)}>
          {useZ2 ? 'Z/2 coefficients' : 'Z coefficients'}
        </ToggleButton>
        <ActionButton
          primary
          onClick={handleApplyBoundaryTwice}
          disabled={selectedType === 'none' || selectedType === 'vertex'}
        >
          Apply ∂ twice
        </ActionButton>
      </div>

      {/* Canvas */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={500}
          height={350}
          className="w-full cursor-pointer"
          onClick={handleCanvasClick}
        />
      </div>

      {/* Boundary formula */}
      <div className="mt-4 bg-card rounded-lg p-4 shadow-sm">
        <div className="text-xs text-muted-foreground mb-1">Boundary</div>
        <div className="font-mono text-sm text-foreground">
          {getBoundaryDesc().desc}
        </div>
        {showBoundaryOfBoundary && annihilateAnim > 0.7 && (
          <div className="mt-2 text-sm font-semibold text-module">
            ∂² = 0 &mdash; the boundary of a boundary is always zero!
          </div>
        )}
      </div>
    </div>
  );
}

// Geometry helpers
function pointInTriangle(px: number, py: number, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): boolean {
  const d1 = sign(px, py, ax, ay, bx, by);
  const d2 = sign(px, py, bx, by, cx, cy);
  const d3 = sign(px, py, cx, cy, ax, ay);
  const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
  const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
  return !(hasNeg && hasPos);
}

function sign(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): number {
  return (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
}

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
