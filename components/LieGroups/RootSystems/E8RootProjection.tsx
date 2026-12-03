'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * E8 Root Projection — 240 roots of E8 projected from 8D to 2D using
 * the Coxeter projection (30-fold symmetry). Radial gradient glow,
 * rose/coral layers, angle sliders, slow rotation.
 */
export function E8RootProjection() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [angle1, setAngle1] = useState(0);
  const [angle2, setAngle2] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);

  const WIDTH = 650;
  const HEIGHT = 450;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;

  // Generate E8 root vectors in 8D
  // E8 has 240 roots: 112 from permutations of (+/-1, +/-1, 0, 0, 0, 0, 0, 0)
  // and 128 from (+/-1/2, ..., +/-1/2) with even number of minus signs
  const roots8D = useMemo(() => {
    const roots: number[][] = [];

    // Type 1: All permutations of (±1, ±1, 0, 0, 0, 0, 0, 0)
    for (let i = 0; i < 8; i++) {
      for (let j = i + 1; j < 8; j++) {
        for (const si of [-1, 1]) {
          for (const sj of [-1, 1]) {
            const v = new Array(8).fill(0);
            v[i] = si;
            v[j] = sj;
            roots.push(v);
          }
        }
      }
    }

    // Type 2: (±1/2, ±1/2, ..., ±1/2) with even number of minus signs
    for (let mask = 0; mask < 256; mask++) {
      let negCount = 0;
      const v = [];
      for (let k = 0; k < 8; k++) {
        if (mask & (1 << k)) {
          v.push(-0.5);
          negCount++;
        } else {
          v.push(0.5);
        }
      }
      if (negCount % 2 === 0) {
        roots.push(v);
      }
    }

    return roots;
  }, []);

  // Coxeter plane basis vectors: the invariant 2-plane of a Coxeter element
  // (product of the 8 simple reflections) on which it rotates by 2π/h with
  // h = 30. Computed as the eigenplane of M + Mᵀ for eigenvalue 2·cos(2π/30);
  // projecting the 240 roots onto this plane gives exact 30-fold symmetry.
  const projectionBasis = useMemo(() => {
    const basis1 = [
      -0.029293, -0.139274, -0.202913, -0.217431, -0.182191, -0.098734, -0.004238, 0.921051,
    ];
    const basis2 = [
      0.669183, 0.457853, 0.228275, -0.009518, -0.245132, -0.468271, 0.096806, 0.040318,
    ];
    // Normalize
    const norm1 = Math.sqrt(basis1.reduce((s, v) => s + v * v, 0));
    const norm2 = Math.sqrt(basis2.reduce((s, v) => s + v * v, 0));
    return {
      e1: basis1.map((v) => v / norm1),
      e2: basis2.map((v) => v / norm2),
    };
  }, []);

  // Apply rotation to projection basis
  const getRotatedBasis = (a1: number, a2: number) => {
    const { e1, e2 } = projectionBasis;
    // Rotate the 2D projection plane in 8D space
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);
    const c2 = Math.cos(a2);
    const s2 = Math.sin(a2);
    const re1 = e1.map((v, i) => v * c1 + (e2[i] || 0) * s1);
    const re2 = e1.map((v, i) => -v * s1 * s2 + (e2[i] || 0) * c1 * c2);
    return { re1, re2 };
  };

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

      const rot = autoRotate ? time * 0.08 : 0;
      const { re1, re2 } = getRotatedBasis(angle1 + rot, angle2);

      // Project all roots to 2D
      const projected: { x: number; y: number; dist: number }[] = roots8D.map((root) => {
        let px = 0, py = 0;
        for (let k = 0; k < 8; k++) {
          px += root[k] * re1[k];
          py += root[k] * re2[k];
        }
        return { x: px, y: py, dist: Math.hypot(px, py) };
      });

      const maxDist = Math.max(...projected.map((p) => p.dist), 1);
      const SCALE = 180 / maxDist;

      // Central glow
      const centerGlow = ctx.createRadialGradient(CX, CY, 0, CX, CY, 200);
      centerGlow.addColorStop(0, 'rgba(244, 63, 94, 0.08)');
      centerGlow.addColorStop(0.5, 'rgba(251, 113, 133, 0.03)');
      centerGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = centerGlow;
      ctx.beginPath();
      ctx.arc(CX, CY, 200, 0, 2 * Math.PI);
      ctx.fill();

      // Draw roots as glowing dots, layered by distance
      // Sort by distance so inner dots are drawn last (on top)
      const sorted = [...projected].sort((a, b) => b.dist - a.dist);

      for (const pt of sorted) {
        const sx = CX + pt.x * SCALE;
        const sy = CY - pt.y * SCALE;
        const normDist = pt.dist / maxDist;

        // Color: inner = rose, outer = coral/amber
        const r = Math.floor(244 - normDist * 50);
        const g = Math.floor(63 + normDist * 80);
        const b_val = Math.floor(94 + normDist * 60);

        // Glow
        const glowSize = 6 + (1 - normDist) * 4;
        const grd = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowSize);
        grd.addColorStop(0, `rgba(${r}, ${g}, ${b_val}, 0.7)`);
        grd.addColorStop(0.5, `rgba(${r}, ${g}, ${b_val}, 0.2)`);
        grd.addColorStop(1, `rgba(${r}, ${g}, ${b_val}, 0)`);
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(sx, sy, glowSize, 0, 2 * Math.PI);
        ctx.fill();

        // Core dot
        const dotSize = 1.2 + (1 - normDist) * 1.5;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b_val}, 0.9)`;
        ctx.beginPath();
        ctx.arc(sx, sy, dotSize, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Title and info
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('E\u2088 Root System Projection', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('240 roots projected from 8D \u2192 2D (Coxeter plane)', 16, 48);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '11px monospace';
      ctx.fillText('30-fold symmetry | h = 30 (Coxeter number)', 16, HEIGHT - 14);
      ctx.fillText(`Roots: ${roots8D.length}`, WIDTH - 100, HEIGHT - 14);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [roots8D, projectionBasis, angle1, angle2, autoRotate]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-4 text-sm">
          <label className="text-gray-300 flex items-center gap-2">
            <span className="w-24">Angle 1</span>
            <RangeInput
              min={-Math.PI}
              max={Math.PI}
              step={0.01}
              value={angle1}
              onChange={(e) => setAngle1(parseFloat(e.target.value))}
              className="w-32"
            />
            <span className="text-gray-500 w-14 font-mono text-xs">{(angle1 * 180 / Math.PI).toFixed(0)}°</span>
          </label>
          <label className="text-gray-300 flex items-center gap-2">
            <span className="w-24">Angle 2</span>
            <RangeInput
              min={-Math.PI}
              max={Math.PI}
              step={0.01}
              value={angle2}
              onChange={(e) => setAngle2(parseFloat(e.target.value))}
              className="w-32"
            />
            <span className="text-gray-500 w-14 font-mono text-xs">{(angle2 * 180 / Math.PI).toFixed(0)}°</span>
          </label>
        </div>
        <label className="flex items-center gap-2 text-gray-300 text-sm">
          <input
            type="checkbox"
            checked={autoRotate}
            onChange={(e) => setAutoRotate(e.target.checked)}
            className="rounded"
          />
          Auto-rotate
        </label>
      </div>
    </div>
  );
}
