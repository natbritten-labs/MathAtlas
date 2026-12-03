'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

type SimplexDimension = 0 | 1 | 2 | 3;

interface SimplexInfo {
  name: string;
  description: string;
  vertices: number;
  faces: string;
  boundary: string;
}

const SIMPLEX_INFO: Record<SimplexDimension, SimplexInfo> = {
  0: {
    name: '0-Simplex (Vertex)',
    description: 'A single point. The building block of all simplicial complexes.',
    vertices: 1,
    faces: 'None',
    boundary: '∂σ = 0 (empty)',
  },
  1: {
    name: '1-Simplex (Edge)',
    description: 'A line segment connecting two vertices.',
    vertices: 2,
    faces: '2 vertices',
    boundary: '∂[v₀,v₁] = v₁ - v₀',
  },
  2: {
    name: '2-Simplex (Triangle)',
    description: 'A filled triangle with three vertices and three edges.',
    vertices: 3,
    faces: '3 edges, 3 vertices',
    boundary: '∂[v₀,v₁,v₂] = [v₁,v₂] - [v₀,v₂] + [v₀,v₁]',
  },
  3: {
    name: '3-Simplex (Tetrahedron)',
    description: 'A solid tetrahedron with four vertices, six edges, and four faces.',
    vertices: 4,
    faces: '4 triangles, 6 edges, 4 vertices',
    boundary: '∂[v₀,v₁,v₂,v₃] = [v₁,v₂,v₃] - [v₀,v₂,v₃] + [v₀,v₁,v₃] - [v₀,v₁,v₂]',
  },
};

/**
 * Interactive simplex visualizer showing 0, 1, 2, and 3-simplices
 * Helps build intuition for simplicial complexes
 */
export function SimplexVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimension, setDimension] = useState<SimplexDimension>(2);
  const [rotation] = useState({ x: 0.3, y: 0.5 });
  const [showLabels, setShowLabels] = useState(true);
  const [showBoundary, setShowBoundary] = useState(false);
  const [animating, setAnimating] = useState(true);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const WIDTH = 500;
  const HEIGHT = 400;

  // 3D vertex positions for tetrahedron (normalized)
  const getVertices3D = useCallback((dim: SimplexDimension): [number, number, number][] => {
    const scale = 120;
    switch (dim) {
      case 0:
        return [[0, 0, 0]];
      case 1:
        return [
          [-0.8 * scale, 0, 0],
          [0.8 * scale, 0, 0],
        ];
      case 2:
        return [
          [0, -0.7 * scale, 0],
          [-0.7 * scale, 0.5 * scale, 0],
          [0.7 * scale, 0.5 * scale, 0],
        ];
      case 3:
        // Regular tetrahedron
        const a = scale * 0.8;
        return [
          [0, -a * 0.8, 0],
          [-a * 0.866, a * 0.4, -a * 0.5],
          [a * 0.866, a * 0.4, -a * 0.5],
          [0, a * 0.4, a],
        ];
      default:
        return [];
    }
  }, []);

  // Project 3D to 2D with rotation
  const project = useCallback(
    (x: number, y: number, z: number, rx: number, ry: number): [number, number] => {
      // Rotate around Y axis
      const x1 = x * Math.cos(ry) - z * Math.sin(ry);
      const z1 = x * Math.sin(ry) + z * Math.cos(ry);

      // Rotate around X axis
      const y1 = y * Math.cos(rx) - z1 * Math.sin(rx);
      const z2 = y * Math.sin(rx) + z1 * Math.cos(rx);

      // Simple perspective projection
      const scale = 300 / (300 + z2);
      return [WIDTH / 2 + x1 * scale, HEIGHT / 2 + y1 * scale];
    },
    []
  );

  // Get edges for a simplex
  const getEdges = (dim: SimplexDimension): [number, number][] => {
    switch (dim) {
      case 0:
        return [];
      case 1:
        return [[0, 1]];
      case 2:
        return [
          [0, 1],
          [1, 2],
          [2, 0],
        ];
      case 3:
        return [
          [0, 1],
          [0, 2],
          [0, 3],
          [1, 2],
          [1, 3],
          [2, 3],
        ];
      default:
        return [];
    }
  };

  // Get faces (triangles) for a simplex
  const getFaces = (dim: SimplexDimension): [number, number, number][] => {
    if (dim < 2) return [];
    if (dim === 2) return [[0, 1, 2]];
    // Tetrahedron has 4 faces
    return [
      [0, 1, 2],
      [0, 1, 3],
      [0, 2, 3],
      [1, 2, 3],
    ];
  };

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      timeRef.current += 0.016;

      // Update rotation if animating
      let rx = rotation.x;
      let ry = rotation.y;
      if (animating && dimension >= 2) {
        ry = timeRef.current * 0.5;
        rx = Math.sin(timeRef.current * 0.3) * 0.3 + 0.3;
      }

      // Clear
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const vertices3D = getVertices3D(dimension);
      const vertices2D = vertices3D.map(([x, y, z]) => project(x, y, z, rx, ry));
      const edges = getEdges(dimension);
      const faces = getFaces(dimension);

      // Sort faces by depth for proper rendering
      if (dimension >= 2) {
        const faceDepths = faces.map((face) => {
          const avgZ = face.reduce((sum, i) => {
            const [, , _z] = vertices3D[i];
            // Apply rotation to get actual z
            const rotatedZ =
              vertices3D[i][0] * Math.sin(ry) +
              vertices3D[i][2] * Math.cos(ry);
            return sum + rotatedZ;
          }, 0) / face.length;
          return { face, depth: avgZ };
        });
        faceDepths.sort((a, b) => a.depth - b.depth);

        // Draw faces (back to front)
        for (const { face } of faceDepths) {
          ctx.beginPath();
          ctx.moveTo(vertices2D[face[0]][0], vertices2D[face[0]][1]);
          for (let i = 1; i < face.length; i++) {
            ctx.lineTo(vertices2D[face[i]][0], vertices2D[face[i]][1]);
          }
          ctx.closePath();

          // Fill with semi-transparent color
          ctx.fillStyle = showBoundary
            ? 'rgba(6, 182, 212, 0.1)'
            : 'rgba(6, 182, 212, 0.3)';
          ctx.fill();
        }
      }

      // Draw edges
      ctx.strokeStyle = showBoundary ? '#f59e0b' : '#06b6d4';
      ctx.lineWidth = showBoundary ? 3 : 2;

      for (const [i, j] of edges) {
        ctx.beginPath();
        ctx.moveTo(vertices2D[i][0], vertices2D[i][1]);
        ctx.lineTo(vertices2D[j][0], vertices2D[j][1]);
        ctx.stroke();

        // Draw arrow for boundary orientation
        if (showBoundary && dimension >= 1) {
          const mx = (vertices2D[i][0] + vertices2D[j][0]) / 2;
          const my = (vertices2D[i][1] + vertices2D[j][1]) / 2;
          const dx = vertices2D[j][0] - vertices2D[i][0];
          const dy = vertices2D[j][1] - vertices2D[i][1];
          const len = Math.sqrt(dx * dx + dy * dy);
          const nx = dx / len;
          const ny = dy / len;

          ctx.beginPath();
          ctx.moveTo(mx + nx * 10, my + ny * 10);
          ctx.lineTo(mx + nx * 10 - ny * 5 - nx * 8, my + ny * 10 + nx * 5 - ny * 8);
          ctx.lineTo(mx + nx * 10 + ny * 5 - nx * 8, my + ny * 10 - nx * 5 - ny * 8);
          ctx.closePath();
          ctx.fillStyle = '#f59e0b';
          ctx.fill();
        }
      }

      // Draw vertices
      vertices2D.forEach(([x, y], i) => {
        // Glow
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.3)';
        ctx.fill();

        // Point
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#06b6d4';
        ctx.fill();
        ctx.strokeStyle = '#0e7490';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        if (showLabels) {
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`v${i}`, x, y);
        }
      });

      // Draw dimension label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`dim = ${dimension}`, 10, HEIGHT - 10);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animRef.current);
  }, [dimension, rotation, showLabels, showBoundary, animating, getVertices3D, project]);

  const info = SIMPLEX_INFO[dimension];

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      {/* Controls */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex flex-wrap gap-4 items-center">
          {/* Dimension buttons */}
          <div className="flex gap-2">
            {([0, 1, 2, 3] as SimplexDimension[]).map((d) => (
              <ToggleButton
                pressed={dimension === d}
                onPressedChange={() => setDimension(d)}
                size="default"
                key={d}
              >
                {d}-simplex
              </ToggleButton>
            ))}
          </div>

          <div className="flex gap-4 ml-auto">
            {/* Show labels toggle */}
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="accent-primary"
              />
              Labels
            </label>

            {/* Show boundary toggle */}
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showBoundary}
                onChange={(e) => setShowBoundary(e.target.checked)}
                className="accent-primary"
              />
              Boundary
            </label>

            {/* Animation toggle */}
            {dimension >= 2 && (
              <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={animating}
                  onChange={(e) => setAnimating(e.target.checked)}
                  className="accent-primary"
                />
                Rotate
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Canvas */}
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />

      {/* Info panel */}
      <div className="p-4 border-t border-gray-700 bg-gray-800/50">
        <h4 className="text-white font-medium mb-2">{info.name}</h4>
        <p className="text-gray-400 text-sm mb-3">{info.description}</p>

        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Vertices:</span>{' '}
            <span className="text-cyan-400 font-mono">{info.vertices}</span>
          </div>
          <div>
            <span className="text-gray-500">Faces:</span>{' '}
            <span className="text-gray-300">{info.faces}</span>
          </div>
          <div className="col-span-3">
            <span className="text-gray-500">Boundary:</span>{' '}
            <span className="text-amber-400 font-mono text-xs">{info.boundary}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
