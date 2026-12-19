'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

interface Vertex {
  id: number;
  x: number;
  y: number;
}

interface Edge {
  v0: number;
  v1: number;
}

interface Triangle {
  v0: number;
  v1: number;
  v2: number;
}

type Mode = 'vertex' | 'edge' | 'triangle';

const PRESETS = {
  empty: { name: 'Empty', vertices: [], edges: [], triangles: [] },
  triangle: {
    name: 'Triangle',
    vertices: [
      { id: 0, x: 250, y: 80 },
      { id: 1, x: 120, y: 300 },
      { id: 2, x: 380, y: 300 },
    ],
    edges: [
      { v0: 0, v1: 1 },
      { v0: 1, v1: 2 },
      { v0: 2, v1: 0 },
    ],
    triangles: [{ v0: 0, v1: 1, v2: 2 }],
  },
  tetrahedronBoundary: {
    name: 'Tetrahedron Boundary',
    vertices: [
      { id: 0, x: 250, y: 60 },
      { id: 1, x: 100, y: 280 },
      { id: 2, x: 400, y: 280 },
      { id: 3, x: 250, y: 200 },
    ],
    edges: [
      { v0: 0, v1: 1 },
      { v0: 0, v1: 2 },
      { v0: 0, v1: 3 },
      { v0: 1, v1: 2 },
      { v0: 1, v1: 3 },
      { v0: 2, v1: 3 },
    ],
    triangles: [
      { v0: 0, v1: 1, v2: 3 },
      { v0: 0, v1: 2, v2: 3 },
      { v0: 1, v1: 2, v2: 3 },
      { v0: 0, v1: 1, v2: 2 },
    ],
  },
  mobiusBand: {
    name: 'Mobius Band',
    vertices: [
      { id: 0, x: 80, y: 120 },
      { id: 1, x: 250, y: 80 },
      { id: 2, x: 420, y: 120 },
      { id: 3, x: 80, y: 260 },
      { id: 4, x: 250, y: 300 },
      { id: 5, x: 420, y: 260 },
    ],
    edges: [
      { v0: 0, v1: 1 },
      { v0: 1, v1: 2 },
      { v0: 3, v1: 4 },
      { v0: 4, v1: 5 },
      { v0: 0, v1: 3 },
      { v0: 1, v1: 4 },
      { v0: 2, v1: 5 },
      { v0: 0, v1: 4 },
      { v0: 1, v1: 5 },
      { v0: 2, v1: 3 },
      { v0: 0, v1: 2 },
      { v0: 0, v1: 5 },
    ],
    triangles: [
      { v0: 0, v1: 1, v2: 4 },
      { v0: 0, v1: 4, v2: 3 },
      { v0: 1, v1: 2, v2: 5 },
      { v0: 1, v1: 5, v2: 4 },
      { v0: 2, v1: 3, v2: 0 },
      { v0: 2, v1: 0, v2: 5 },
    ],
  },
  torus: {
    name: 'Torus (9 vertices)',
    vertices: [
      { id: 0, x: 100, y: 80 },
      { id: 1, x: 250, y: 80 },
      { id: 2, x: 400, y: 80 },
      { id: 3, x: 100, y: 190 },
      { id: 4, x: 250, y: 190 },
      { id: 5, x: 400, y: 190 },
      { id: 6, x: 100, y: 300 },
      { id: 7, x: 250, y: 300 },
      { id: 8, x: 400, y: 300 },
    ],
    edges: [
      { v0: 0, v1: 1 }, { v0: 1, v1: 2 }, { v0: 0, v1: 2 },
      { v0: 3, v1: 4 }, { v0: 4, v1: 5 }, { v0: 3, v1: 5 },
      { v0: 6, v1: 7 }, { v0: 7, v1: 8 }, { v0: 6, v1: 8 },
      { v0: 0, v1: 3 }, { v0: 3, v1: 6 }, { v0: 0, v1: 6 },
      { v0: 1, v1: 4 }, { v0: 4, v1: 7 }, { v0: 1, v1: 7 },
      { v0: 2, v1: 5 }, { v0: 5, v1: 8 }, { v0: 2, v1: 8 },
      { v0: 0, v1: 4 }, { v0: 1, v1: 5 }, { v0: 2, v1: 3 },
      { v0: 3, v1: 7 }, { v0: 4, v1: 8 }, { v0: 5, v1: 6 },
      { v0: 1, v1: 6 }, { v0: 2, v1: 7 }, { v0: 0, v1: 8 },
    ],
    triangles: [
      { v0: 0, v1: 1, v2: 4 }, { v0: 0, v1: 4, v2: 3 },
      { v0: 1, v1: 2, v2: 5 }, { v0: 1, v1: 5, v2: 4 },
      { v0: 2, v1: 0, v2: 3 }, { v0: 2, v1: 3, v2: 5 },
      { v0: 3, v1: 4, v2: 7 }, { v0: 3, v1: 7, v2: 6 },
      { v0: 4, v1: 5, v2: 8 }, { v0: 4, v1: 8, v2: 7 },
      { v0: 5, v1: 3, v2: 6 }, { v0: 5, v1: 6, v2: 8 },
      { v0: 6, v1: 7, v2: 1 }, { v0: 6, v1: 1, v2: 0 },
      { v0: 7, v1: 8, v2: 2 }, { v0: 7, v1: 2, v2: 1 },
      { v0: 8, v1: 6, v2: 0 }, { v0: 8, v1: 0, v2: 2 },
    ],
  },
};

/**
 * Demo 1: Interactive Simplicial Complex Builder
 * Click to add vertices, connect edges, fill triangles.
 * Live f-vector and Euler characteristic display.
 */
export function SimplicialComplexBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [vertices, setVertices] = useState<Vertex[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [triangles, setTriangles] = useState<Triangle[]>([]);
  const [mode, setMode] = useState<Mode>('vertex');
  const [selected, setSelected] = useState<number[]>([]);
  const [nextId, setNextId] = useState(0);
  const [dragging, setDragging] = useState<number | null>(null);
  const [bloomVertex, setBloomVertex] = useState<{ x: number; y: number; t: number } | null>(null);
  const [preset, setPreset] = useState('empty');

  // Euler characteristic
  const V = vertices.length;
  const E = edges.length;
  const F = triangles.length;
  const chi = V - E + F;

  const findVertex = useCallback(
    (x: number, y: number): number | null => {
      for (const v of vertices) {
        const dx = v.x - x;
        const dy = v.y - y;
        if (dx * dx + dy * dy < 225) return v.id; // 15px radius
      }
      return null;
    },
    [vertices]
  );

  const hasEdge = useCallback(
    (a: number, b: number) => {
      return edges.some(
        (e) => (e.v0 === a && e.v1 === b) || (e.v0 === b && e.v1 === a)
      );
    },
    [edges]
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (mode === 'vertex') {
        const existing = findVertex(x, y);
        if (existing === null) {
          setVertices((prev) => [...prev, { id: nextId, x, y }]);
          setBloomVertex({ x, y, t: Date.now() });
          setNextId((n) => n + 1);
        }
      } else if (mode === 'edge') {
        const vid = findVertex(x, y);
        if (vid === null) return;
        const newSelected = [...selected, vid];
        if (newSelected.length === 2) {
          const [a, b] = newSelected;
          if (a !== b && !hasEdge(a, b)) {
            setEdges((prev) => [...prev, { v0: a, v1: b }]);
          }
          setSelected([]);
        } else {
          setSelected(newSelected);
        }
      } else if (mode === 'triangle') {
        const vid = findVertex(x, y);
        if (vid === null) return;
        const newSelected = [...selected, vid];
        if (newSelected.length === 3) {
          const [a, b, c] = newSelected;
          if (a !== b && b !== c && a !== c) {
            // Auto-create edges if needed
            const newEdges = [...edges];
            if (!hasEdge(a, b)) newEdges.push({ v0: a, v1: b });
            if (!hasEdge(b, c)) newEdges.push({ v0: b, v1: c });
            if (!hasEdge(a, c)) newEdges.push({ v0: a, v1: c });
            setEdges(newEdges);
            // Check if triangle already exists
            const exists = triangles.some(
              (t) => {
                const s = [t.v0, t.v1, t.v2].sort();
                const ns = [a, b, c].sort();
                return s[0] === ns[0] && s[1] === ns[1] && s[2] === ns[2];
              }
            );
            if (!exists) {
              setTriangles((prev) => [...prev, { v0: a, v1: b, v2: c }]);
              // Bloom effect at centroid
              const va = vertices.find((v) => v.id === a)!;
              const vb = vertices.find((v) => v.id === b)!;
              const vc = vertices.find((v) => v.id === c)!;
              setBloomVertex({
                x: (va.x + vb.x + vc.x) / 3,
                y: (va.y + vb.y + vc.y) / 3,
                t: Date.now(),
              });
            }
          }
          setSelected([]);
        } else {
          setSelected(newSelected);
        }
      }
    },
    [mode, selected, vertices, edges, triangles, nextId, findVertex, hasEdge]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (mode !== 'vertex') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const vid = findVertex(x, y);
      if (vid !== null) {
        setDragging(vid);
        e.preventDefault();
      }
    },
    [mode, findVertex]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (dragging === null) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = Math.max(10, Math.min(rect.width - 10, e.clientX - rect.left));
      const y = Math.max(10, Math.min(rect.height - 10, e.clientY - rect.top));
      setVertices((prev) =>
        prev.map((v) => (v.id === dragging ? { ...v, x, y } : v))
      );
    },
    [dragging]
  );

  useTouchAsMouse(canvasRef, { held: () => dragging !== null });

  const handleMouseUp = useCallback(() => {
    setDragging(null);
  }, []);

  const handlePreset = (key: string) => {
    const p = PRESETS[key as keyof typeof PRESETS];
    setVertices(p.vertices.map((v) => ({ ...v })));
    setEdges(p.edges.map((e) => ({ ...e })));
    setTriangles(p.triangles.map((t) => ({ ...t })));
    setNextId(p.vertices.length);
    setSelected([]);
    setPreset(key);
  };

  const handleReset = () => {
    setVertices([]);
    setEdges([]);
    setTriangles([]);
    setSelected([]);
    setNextId(0);
    setBloomVertex(null);
    setPreset('empty');
  };

  // Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Draw triangles (filled)
    for (const tri of triangles) {
      const va = vertices.find((v) => v.id === tri.v0);
      const vb = vertices.find((v) => v.id === tri.v1);
      const vc = vertices.find((v) => v.id === tri.v2);
      if (!va || !vb || !vc) continue;
      ctx.beginPath();
      ctx.moveTo(va.x, va.y);
      ctx.lineTo(vb.x, vb.y);
      ctx.lineTo(vc.x, vc.y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.15)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw edges
    for (const edge of edges) {
      const va = vertices.find((v) => v.id === edge.v0);
      const vb = vertices.find((v) => v.id === edge.v1);
      if (!va || !vb) continue;
      ctx.beginPath();
      ctx.moveTo(va.x, va.y);
      ctx.lineTo(vb.x, vb.y);
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Draw vertices
    for (const v of vertices) {
      const isSelected = selected.includes(v.id);
      ctx.beginPath();
      ctx.arc(v.x, v.y, isSelected ? 10 : 7, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#be123c' : '#f43f5e';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Bloom effect
    if (bloomVertex && Date.now() - bloomVertex.t < 600) {
      const progress = (Date.now() - bloomVertex.t) / 600;
      const radius = 30 + progress * 40;
      const alpha = 0.4 * (1 - progress);
      ctx.beginPath();
      ctx.arc(bloomVertex.x, bloomVertex.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 63, 94, ${alpha})`;
      ctx.fill();
    }
  }, [vertices, edges, triangles, selected, bloomVertex]);

  // Animate bloom
  useEffect(() => {
    if (!bloomVertex) return;
    const id = requestAnimationFrame(function tick() {
      if (Date.now() - bloomVertex.t < 600) {
        // Trigger re-render by updating a trivial state
        setBloomVertex({ ...bloomVertex });
      } else {
        setBloomVertex(null);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [bloomVertex]);

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex gap-1">
          {(['vertex', 'edge', 'triangle'] as Mode[]).map((m) => (
            <ToggleButton
              pressed={mode === m}
              onPressedChange={() => { setMode(m); setSelected([]); }}
              key={m}
            >
              {m === 'vertex' ? 'Add Vertices' : m === 'edge' ? 'Connect Edges' : 'Fill Triangles'}
            </ToggleButton>
          ))}
        </div>
        <select
          value={preset}
          onChange={(e) => handlePreset(e.target.value)}
          className="px-2 py-1.5 text-xs bg-secondary rounded-lg border-0"
        >
          {Object.entries(PRESETS).map(([key, val]) => (
            <option key={key} value={key}>
              {val.name}
            </option>
          ))}
        </select>
        <ActionButton onClick={handleReset} aria-label="Reset">
          <RotateCcw className="w-4 h-4" />
        </ActionButton>
      </div>

      {/* Canvas */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={500}
          height={380}
          className="w-full cursor-crosshair"
          onClick={handleCanvasClick}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>

      {/* Stats */}
      <div className="mt-4 flex flex-wrap gap-4">
        <div className="bg-card rounded-lg px-4 py-2 shadow-sm">
          <div className="text-xs text-muted-foreground">f-vector</div>
          <div className="font-mono text-sm text-foreground">
            ({V}, {E}, {F})
          </div>
        </div>
        <div className="bg-card rounded-lg px-4 py-2 shadow-sm">
          <div className="text-xs text-muted-foreground">Euler characteristic</div>
          <div className="font-mono text-sm">
            <span className="text-foreground">{V}</span>
            <span className="text-gray-400"> − </span>
            <span className="text-foreground">{E}</span>
            <span className="text-gray-400"> + </span>
            <span className="text-foreground">{F}</span>
            <span className="text-gray-400"> = </span>
            <span className="text-module font-bold">{chi}</span>
          </div>
        </div>
        {selected.length > 0 && (
          <div className="bg-primary/10 rounded-lg px-4 py-2">
            <div className="text-xs text-module">
              Selected: {selected.length} / {mode === 'edge' ? 2 : 3} vertices
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
