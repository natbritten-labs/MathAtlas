'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * SU(2) Three-Sphere -- stereographic projection of S^3 to R^3 (shown as 2D).
 * Point cloud colored by distance from identity. Toggle to highlight antipodal
 * pairs (same rotation, different quaternion sign).
 */
export function SU2ThreeSphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [cameraAngle, setCameraAngle] = useState(0.3);
  const [showAntipodal, setShowAntipodal] = useState(false);
  const [selectedPairIdx, setSelectedPairIdx] = useState(0);

  const WIDTH = 600;
  const HEIGHT = 420;
  const CX = 300;
  const CY = 200;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // Generate unit quaternion point cloud on S^3
    const points: number[][] = [];
    const N = 200;
    // Use Fibonacci sphere-like distribution on S^3
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const t1 = (i + 0.5) / N;
      const phi1 = Math.acos(1 - 2 * t1);
      const phi2 = goldenAngle * i;
      const phi3 = goldenAngle * i * 2.3;

      // Parameterize S^3
      const w = Math.cos(phi1);
      const r = Math.sin(phi1);
      const x = r * Math.cos(phi2) * Math.sin(phi3);
      const y = r * Math.sin(phi2) * Math.sin(phi3);
      const z = r * Math.cos(phi3);

      // Normalize to unit quaternion
      const len = Math.sqrt(w * w + x * x + y * y + z * z);
      points.push([w / len, x / len, y / len, z / len]);
    }

    // Stereographic projection from S^3 to R^3
    const stereoProject = (q: number[]): [number, number, number] => {
      const [w, x, y, z] = q;
      const denom = 1 - w + 0.001; // Avoid division by zero near north pole
      return [x / denom, y / denom, z / denom];
    };

    // 3D to 2D with camera rotation
    const project3D = (x: number, y: number, z: number, camA: number): [number, number, number] => {
      // Rotate around y-axis
      const rx = x * Math.cos(camA) + z * Math.sin(camA);
      const rz = -x * Math.sin(camA) + z * Math.cos(camA);
      const scale = 40;
      const px = CX + rx * scale;
      const py = CY - y * scale + rz * scale * 0.3;
      return [px, py, rz]; // rz for depth sorting
    };

    // Distance from identity quaternion (1,0,0,0) on S^3
    const distFromIdentity = (q: number[]): number => {
      return Math.acos(Math.min(1, Math.max(-1, Math.abs(q[0]))));
    };

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const camA = cameraAngle + time * 0.15;

      // Project and sort all points by depth
      const projected: { px: number; py: number; depth: number; dist: number; idx: number; q: number[] }[] = [];
      for (let i = 0; i < points.length; i++) {
        const q = points[i];
        const [sx, sy, sz] = stereoProject(q);
        // Clamp to reasonable range
        const clampedX = Math.max(-5, Math.min(5, sx));
        const clampedY = Math.max(-5, Math.min(5, sy));
        const clampedZ = Math.max(-5, Math.min(5, sz));
        const [px, py, depth] = project3D(clampedX, clampedY, clampedZ, camA);
        const dist = distFromIdentity(q);
        projected.push({ px, py, depth, dist, idx: i, q });
      }

      // Sort back to front
      projected.sort((a, b) => a.depth - b.depth);

      // Draw faint axes
      const axes = [
        { dir: [3, 0, 0] as [number, number, number], label: 'i' },
        { dir: [0, 3, 0] as [number, number, number], label: 'j' },
        { dir: [0, 0, 3] as [number, number, number], label: 'k' },
      ];
      for (const axis of axes) {
        const [ox, oy] = project3D(0, 0, 0, camA);
        const [ex, ey] = project3D(axis.dir[0], axis.dir[1], axis.dir[2], camA);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.font = '10px monospace';
        ctx.fillText(axis.label, ex + 4, ey - 4);
      }

      // Identity point
      const [idx, idy] = project3D(0, 0, 0, camA);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(idx, idy, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px monospace';
      ctx.fillText('e (identity)', idx + 8, idy + 4);

      // Draw points
      for (const pt of projected) {
        const { px, py, dist, idx: pidx, q } = pt;

        // Skip points that are way off-screen
        if (px < -50 || px > WIDTH + 50 || py < -50 || py > HEIGHT + 50) continue;

        // Color by distance from identity: rose spectrum
        const hue = 340 - dist * 40;
        const lightness = 70 - dist * 20;
        const saturation = 80;
        let radius = 2.5;
        let alpha = 0.6;

        // Highlight antipodal pairs
        if (showAntipodal) {
          // Find if this point has a highlighted partner
          const partner = points.findIndex((p, j) => {
            if (j === pidx) return false;
            return Math.abs(p[0] + q[0]) < 0.15 &&
              Math.abs(p[1] + q[1]) < 0.15 &&
              Math.abs(p[2] + q[2]) < 0.15 &&
              Math.abs(p[3] + q[3]) < 0.15;
          });

          if (partner >= 0 && (pidx % 10 === selectedPairIdx || partner % 10 === selectedPairIdx)) {
            radius = 5;
            alpha = 1;
            // Draw connection line
            const partnerQ = points[partner];
            const [psx, psy, psz] = stereoProject(partnerQ);
            const cpx = Math.max(-5, Math.min(5, psx));
            const cpy = Math.max(-5, Math.min(5, psy));
            const cpz = Math.max(-5, Math.min(5, psz));
            const [ppx, ppy] = project3D(cpx, cpy, cpz, camA);
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(ppx, ppy);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }

        ctx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Info panel
      ctx.fillStyle = '#fff';
      ctx.font = '13px monospace';
      ctx.fillText('SU(2) \u2245 S\u00B3 (Stereographic Projection)', 12, 24);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText('Points on 3-sphere projected to R\u00B3', 12, 42);
      ctx.fillText('Color: distance from identity', 12, 58);

      // Key insight
      ctx.fillStyle = 'rgba(168, 85, 247, 0.8)';
      ctx.font = '11px monospace';
      ctx.fillText('q and -q map to the SAME rotation', 12, HEIGHT - 30);
      ctx.fillText('SU(2) is a double cover of SO(3)', 12, HEIGHT - 14);

      // Color legend
      const legendX = WIDTH - 150;
      const legendY = HEIGHT - 60;
      const gradLeg = ctx.createLinearGradient(legendX, legendY, legendX + 120, legendY);
      gradLeg.addColorStop(0, 'hsl(340, 80%, 70%)');
      gradLeg.addColorStop(1, 'hsl(280, 80%, 40%)');
      ctx.fillStyle = gradLeg;
      ctx.fillRect(legendX, legendY, 120, 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '9px monospace';
      ctx.fillText('near e', legendX, legendY + 20);
      ctx.fillText('far from e', legendX + 80, legendY + 20);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [cameraAngle, showAntipodal, selectedPairIdx]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm flex-wrap">
        <label className="text-gray-300 flex-1 min-w-[200px]">
          <span className="block mb-1">Camera angle</span>
          <RangeInput
            min={0}
            max={2 * Math.PI}
            step={0.01}
            value={cameraAngle}
            onChange={(e) => setCameraAngle(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showAntipodal}
            onChange={(e) => setShowAntipodal(e.target.checked)}
            className="rounded"
          />
          Highlight antipodal pairs
        </label>
        {showAntipodal && (
          <label className="text-gray-300">
            <span className="block mb-1">Pair select</span>
            <RangeInput
              min={0}
              max={9}
              step={1}
              value={selectedPairIdx}
              onChange={(e) => setSelectedPairIdx(parseInt(e.target.value))}
              className="w-20"
            />
          </label>
        )}
      </div>
    </div>
  );
}
