'use client';

import React, { useState, useRef, useEffect } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface SurfaceData {
  name: string;
  symbol: string;
  genus: number;
  orientable: boolean;
  chi: number;
  description: string;
}

const SURFACES: SurfaceData[] = [
  { name: 'Sphere', symbol: 'S²', genus: 0, orientable: true, chi: 2, description: 'The simplest closed surface — no holes, like a ball' },
  { name: 'Torus', symbol: 'T²', genus: 1, orientable: true, chi: 0, description: 'A donut shape — one handle, one hole' },
  { name: 'Double Torus', symbol: 'Σ₂', genus: 2, orientable: true, chi: -2, description: 'A pretzel — two handles, two holes' },
  { name: 'Triple Torus', symbol: 'Σ₃', genus: 3, orientable: true, chi: -4, description: 'Three handles — genus 3' },
  { name: 'RP²', symbol: 'RP²', genus: 0, orientable: false, chi: 1, description: 'The real projective plane — non-orientable, like a crosscap' },
  { name: 'Klein Bottle', symbol: 'K', genus: 0, orientable: false, chi: 0, description: 'Non-orientable — passes through itself in 3D' },
];

/**
 * Generates a triangulation for a given surface type with adjustable refinement.
 * Returns vertices (V), edges (E), faces (F) counts.
 */
function computeTriangulation(surface: SurfaceData, refinement: number): { V: number; E: number; F: number } {
  // The Euler characteristic is a topological invariant:
  // chi = V - E + F is constant for any triangulation of the same surface.
  // We generate counts consistent with this.
  const n = Math.max(1, refinement);

  // For orientable surface of genus g: chi = 2 - 2g
  // For non-orientable surface: chi is given directly
  // A valid triangulation needs F faces, 3F/2 edges (each edge shared by 2 triangles),
  // and V = chi + E - F

  // Use a subdivision scheme: start with a minimal triangulation and refine
  // Minimal triangulation of S2: 4 vertices, 6 edges, 4 faces (tetrahedron boundary)
  // Each refinement level quadruples faces

  let baseV: number, baseE: number, baseF: number;

  if (surface.symbol === 'S²') {
    baseV = 4; baseE = 6; baseF = 4;
  } else if (surface.symbol === 'T²') {
    baseV = 7; baseE = 21; baseF = 14;
  } else if (surface.symbol === 'Σ₂') {
    baseV = 10; baseE = 36; baseF = 24;
  } else if (surface.symbol === 'Σ₃') {
    baseV = 14; baseE = 54; baseF = 36;
  } else if (surface.symbol === 'RP²') {
    baseV = 6; baseE = 15; baseF = 10;
  } else {
    // Klein bottle
    baseV = 8; baseE = 24; baseF = 16;
  }

  // Each subdivision: each triangle splits into 4
  // F' = 4F, E' = 2E + 3F, V' = V + E
  let V = baseV, E = baseE, F = baseF;
  for (let i = 1; i < n; i++) {
    const newV = V + E;
    const newE = 2 * E + 3 * F;
    const newF = 4 * F;
    V = newV;
    E = newE;
    F = newF;
  }

  return { V, E, F };
}

/**
 * Demo 3: Euler Characteristic Explorer
 * Gallery of surfaces showing their triangulations with refinable detail.
 * V - E + F stays constant regardless of refinement level.
 */
export function EulerCharacteristicExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [refinement, setRefinement] = useState(1);
  const [showConnectSum, setShowConnectSum] = useState(false);
  const [connectIdx, setConnectIdx] = useState(1);

  const surface = SURFACES[selectedIdx];
  const { V, E, F } = computeTriangulation(surface, refinement);
  const chi = V - E + F;

  // Draw a schematic surface
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    if (showConnectSum) {
      // Draw connect sum: two surfaces approaching
      const s1 = SURFACES[selectedIdx];
      const s2 = SURFACES[connectIdx];

      // Draw two blobs
      drawSurfaceBlob(ctx, cx - 100, cy, 70, s1, refinement);
      drawSurfaceBlob(ctx, cx + 100, cy, 70, s2, refinement);

      // Draw connecting tube
      ctx.beginPath();
      ctx.ellipse(cx, cy - 20, 30, 10, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Connect sum formula
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = '#f43f5e';
      ctx.textAlign = 'center';
      ctx.fillText(`χ(${s1.symbol} # ${s2.symbol}) = ${s1.chi} + ${s2.chi} − 2 = ${s1.chi + s2.chi - 2}`, cx, h - 30);
    } else {
      drawSurfaceBlob(ctx, cx, cy, 100, surface, refinement);
    }
  }, [selectedIdx, refinement, showConnectSum, connectIdx, surface]);

  function drawSurfaceBlob(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    surf: SurfaceData,
    ref: number
  ) {
    // Draw a stylized surface representation
    const genus = surf.orientable ? Math.ceil((2 - surf.chi) / 2) : 0;

    // Main body
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.08)';
    ctx.fill();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw handles (genus holes)
    if (surf.orientable) {
      for (let i = 0; i < genus; i++) {
        const hx = cx + (i - (genus - 1) / 2) * (r * 0.6);
        const hy = cy - r * 0.1;
        ctx.beginPath();
        ctx.ellipse(hx, hy, r * 0.2, r * 0.12, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#be123c';
        ctx.lineWidth = 2;
        ctx.stroke();
        // "Hole" fill
        ctx.fillStyle = 'rgba(190, 18, 60, 0.1)';
        ctx.fill();
      }
    } else {
      // Non-orientable marker: crosscap symbol
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 12);
      ctx.lineTo(cx + 12, cy + 12);
      ctx.moveTo(cx + 12, cy - 12);
      ctx.lineTo(cx - 12, cy + 12);
      ctx.strokeStyle = '#be123c';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Draw triangulation wireframe overlay
    const segments = Math.max(6, ref * 6);
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * 0.7 * Math.sin(angle);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    // Concentric rings
    for (let ring = 1; ring <= ref; ring++) {
      const rr = (ring / (ref + 1)) * r;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rr, rr * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Label
    ctx.font = 'bold 16px serif';
    ctx.fillStyle = '#e11d48';
    ctx.textAlign = 'center';
    ctx.fillText(surf.symbol, cx, cy + r + 24);
  }

  return (
    <div>
      {/* Surface selector */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex gap-1 flex-wrap">
          {SURFACES.map((s, i) => (
            <ToggleButton
              pressed={selectedIdx === i}
              onPressedChange={() => setSelectedIdx(i)}
              key={s.symbol}
            >
              {s.symbol}
            </ToggleButton>
          ))}
        </div>
        <ToggleButton
          pressed={showConnectSum}
          onPressedChange={() => setShowConnectSum(!showConnectSum)}
        >
          Connect Sum
        </ToggleButton>
      </div>

      {showConnectSum && (
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs text-gray-500">{surface.symbol} #</span>
          <select
            value={connectIdx}
            onChange={(e) => setConnectIdx(Number(e.target.value))}
            className="px-2 py-1 text-xs bg-secondary rounded-lg border-0"
          >
            {SURFACES.map((s, i) => (
              <option key={s.symbol} value={i}>{s.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Canvas */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={500}
          height={340}
          className="w-full"
        />
      </div>

      {/* Refinement slider */}
      <div className="mt-4 flex items-center gap-3">
        <label className="text-xs text-muted-foreground whitespace-nowrap">
          Refinement
        </label>
        <RangeInput
          min={1}
          max={4}
          value={refinement}
          onChange={(e) => setRefinement(Number(e.target.value))}
          className="flex-1"
        />
        <span className="text-xs font-mono text-foreground/80 w-4 text-center">
          {refinement}
        </span>
      </div>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-card rounded-lg p-3 shadow-sm text-center">
          <div className="text-2xl font-bold text-foreground">{V}</div>
          <div className="text-xs text-gray-500">Vertices (V)</div>
        </div>
        <div className="bg-card rounded-lg p-3 shadow-sm text-center">
          <div className="text-2xl font-bold text-foreground">{E}</div>
          <div className="text-xs text-gray-500">Edges (E)</div>
        </div>
        <div className="bg-card rounded-lg p-3 shadow-sm text-center">
          <div className="text-2xl font-bold text-foreground">{F}</div>
          <div className="text-xs text-gray-500">Faces (F)</div>
        </div>
        <div className="bg-card rounded-lg p-3 shadow-sm text-center">
          <div className="text-2xl font-bold text-module">{chi}</div>
          <div className="text-xs text-gray-500">χ = V − E + F</div>
        </div>
      </div>

      {/* Surface info */}
      <div className="mt-4 bg-card rounded-lg p-4 shadow-sm">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="font-semibold text-foreground">{surface.name}</span>
          <span className="text-xs text-gray-400">
            {surface.orientable ? 'orientable' : 'non-orientable'}
            {surface.orientable && surface.genus > 0 && ` · genus ${surface.genus}`}
          </span>
        </div>
        <p className="text-sm text-foreground/80">{surface.description}</p>
        {surface.orientable && (
          <p className="text-xs text-gray-400 mt-1 font-mono">
            χ = 2 − 2g = 2 − {2 * surface.genus} = {surface.chi}
          </p>
        )}
      </div>
    </div>
  );
}
