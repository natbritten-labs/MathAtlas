'use client';

import React, { useRef, useEffect, useState } from 'react';
import { mexicanHatPotential3D, vacuumExpectationValue } from '@/lib/particle-physics/higgs';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * MexicanHatPotential — SHOWSTOPPER 3D rotating wireframe of the Mexican hat
 * potential V(x,y) = -mu^2(x^2+y^2) + lambda(x^2+y^2)^2 rendered with isometric
 * projection onto a Canvas 2D. A marble starts at the unstable equilibrium (top)
 * and rolls into the valley, illustrating spontaneous symmetry breaking.
 */
export function MexicanHatPotential() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [mu, setMu] = useState(1.0);
  const [lambda, setLambda] = useState(0.25);
  const [resetKey, setResetKey] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 520;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // Marble state — starts at top (unstable equilibrium)
    let marbleR = 0.05;           // radial position
    let marbleTheta = 0;          // angular position
    let marbleVr = 0;             // radial velocity
    let marbleVtheta = 0;         // angular velocity
    let broken = false;           // has symmetry broken?

    // Isometric projection parameters
    const isoAngleX = 0.55;       // tilt angle
    const RANGE = 2.0;

    // Compute VEV
    const vev = vacuumExpectationValue(mu, lambda);

    // Potential minimum value (for normalization)
    const vMin = mexicanHatPotential3D(vev, 0, mu, lambda);

    // 3D -> 2D isometric projection with rotation
    function project(x: number, y: number, z: number, rotY: number): { sx: number; sy: number; depth: number } {
      // Rotate around Y axis
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const rx = x * cosR - y * sinR;
      const ry = x * sinR + y * cosR;
      const rz = z;

      // Isometric projection
      const scale = 110;
      const cosA = Math.cos(isoAngleX);
      const sinA = Math.sin(isoAngleX);

      const sx = WIDTH / 2 + rx * scale;
      const sy = HEIGHT / 2 - rz * scale * 0.6 + ry * sinA * scale * 0.5;
      const depth = ry * cosA + rz * sinA;

      return { sx, sy, depth };
    }

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle radial background glow
      const bgGlow = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 0, WIDTH / 2, HEIGHT / 2, 350);
      bgGlow.addColorStop(0, 'rgba(16, 185, 129, 0.03)');
      bgGlow.addColorStop(1, 'rgba(10, 10, 26, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const rotY = time * 0.3; // slow rotation

      // ---- Marble physics ----
      // Gradient of potential in radial direction: dV/dr = -2mu^2 r + 4 lambda r^3
      const dVdr = -2 * mu * mu * marbleR + 4 * lambda * marbleR * marbleR * marbleR;
      const damping = 0.985;

      // Add a tiny perturbation to break symmetry
      if (time > 1.0 && !broken && marbleR < 0.1) {
        marbleVr += 0.002;
        marbleVtheta = 0.3;
        broken = true;
      }

      marbleVr -= dVdr * 0.003; // acceleration = -dV/dr
      marbleVr *= damping;
      marbleR += marbleVr;
      if (marbleR < 0.01) { marbleR = 0.01; marbleVr = Math.abs(marbleVr) * 0.3; }

      // Angular motion (Goldstone-like free rotation once in valley)
      marbleVtheta *= 0.999;
      marbleTheta += marbleVtheta * 0.016;

      // Marble 3D position
      const mX = marbleR * Math.cos(marbleTheta);
      const mY = marbleR * Math.sin(marbleTheta);
      const mZ = mexicanHatPotential3D(mX, mY, mu, lambda);
      const zScale = 1.0 / Math.max(Math.abs(vMin) * 1.2, 1);

      // ---- Draw surface as wireframe rings + radial lines ----
      // Draw radial rings (circles at constant r)
      const ringCount = 22;
      const segCount = 60;

      // Collect all wireframe segments for depth sorting
      type Segment = { x1: number; y1: number; x2: number; y2: number; depth: number; color: string };
      const segments: Segment[] = [];

      for (let ri = 1; ri <= ringCount; ri++) {
        const r = (ri / ringCount) * RANGE;
        for (let si = 0; si < segCount; si++) {
          const a1 = (si / segCount) * 2 * Math.PI;
          const a2 = ((si + 1) / segCount) * 2 * Math.PI;

          const x1 = r * Math.cos(a1);
          const y1 = r * Math.sin(a1);
          const z1 = mexicanHatPotential3D(x1, y1, mu, lambda) * zScale;

          const x2 = r * Math.cos(a2);
          const y2 = r * Math.sin(a2);
          const z2 = mexicanHatPotential3D(x2, y2, mu, lambda) * zScale;

          const p1 = project(x1, y1, z1, rotY);
          const p2 = project(x2, y2, z2, rotY);

          // Color based on potential value
          const v = mexicanHatPotential3D(x1, y1, mu, lambda);
          const vNorm = (v - vMin) / (Math.abs(vMin) + 0.01);
          const distFromVev = Math.abs(r - vev) / RANGE;

          let color: string;
          if (distFromVev < 0.06) {
            // VEV circle — bright emerald
            color = 'rgba(52, 211, 153, 0.9)';
          } else if (r < 0.15) {
            // Top of hat — rose
            color = `rgba(244, 63, 94, ${0.3 + vNorm * 0.4})`;
          } else if (v < vMin * 0.3) {
            // Valley — emerald shades
            const intensity = 0.2 + (1 - distFromVev) * 0.5;
            color = `rgba(16, 185, 129, ${intensity})`;
          } else {
            // Slopes — gradient purple to blue
            const t = Math.min(vNorm, 1);
            const rr = Math.round(100 + t * 144);
            const gg = Math.round(60 + (1 - t) * 125);
            const bb = Math.round(180 + t * 50);
            color = `rgba(${rr}, ${gg}, ${bb}, ${0.15 + t * 0.25})`;
          }

          segments.push({
            x1: p1.sx, y1: p1.sy, x2: p2.sx, y2: p2.sy,
            depth: (p1.depth + p2.depth) / 2,
            color,
          });
        }
      }

      // Radial lines
      const radialCount = 24;
      for (let ai = 0; ai < radialCount; ai++) {
        const angle = (ai / radialCount) * 2 * Math.PI;
        for (let ri = 0; ri < ringCount; ri++) {
          const r1 = (ri / ringCount) * RANGE;
          const r2 = ((ri + 1) / ringCount) * RANGE;

          const x1 = r1 * Math.cos(angle);
          const y1 = r1 * Math.sin(angle);
          const z1 = mexicanHatPotential3D(x1, y1, mu, lambda) * zScale;

          const x2 = r2 * Math.cos(angle);
          const y2 = r2 * Math.sin(angle);
          const z2 = mexicanHatPotential3D(x2, y2, mu, lambda) * zScale;

          const p1 = project(x1, y1, z1, rotY);
          const p2 = project(x2, y2, z2, rotY);

          segments.push({
            x1: p1.sx, y1: p1.sy, x2: p2.sx, y2: p2.sy,
            depth: (p1.depth + p2.depth) / 2,
            color: 'rgba(255, 255, 255, 0.06)',
          });
        }
      }

      // Sort by depth (painter's algorithm)
      segments.sort((a, b) => a.depth - b.depth);

      // Draw all segments
      for (const seg of segments) {
        ctx.strokeStyle = seg.color;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }

      // ---- VEV circle highlight ----
      // Draw the VEV circle as a bright ring
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
      ctx.beginPath();
      for (let si = 0; si <= segCount; si++) {
        const a = (si / segCount) * 2 * Math.PI;
        const vx = vev * Math.cos(a);
        const vy = vev * Math.sin(a);
        const vz = mexicanHatPotential3D(vx, vy, mu, lambda) * zScale;
        const p = project(vx, vy, vz, rotY);
        if (si === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();

      // ---- Draw marble ----
      const marbleProj = project(mX, mY, mZ * zScale, rotY);
      // Shadow
      const shadowProj = project(mX, mY, vMin * zScale - 0.3, rotY);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.ellipse(shadowProj.sx, shadowProj.sy + 5, 8, 4, 0, 0, 2 * Math.PI);
      ctx.fill();

      // Marble glow
      const mGlow = ctx.createRadialGradient(marbleProj.sx, marbleProj.sy, 0, marbleProj.sx, marbleProj.sy, 22);
      mGlow.addColorStop(0, 'rgba(251, 191, 36, 0.7)');
      mGlow.addColorStop(0.5, 'rgba(251, 191, 36, 0.2)');
      mGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = mGlow;
      ctx.beginPath();
      ctx.arc(marbleProj.sx, marbleProj.sy, 22, 0, 2 * Math.PI);
      ctx.fill();

      // Marble body
      const mBodyGrad = ctx.createRadialGradient(
        marbleProj.sx - 3, marbleProj.sy - 3, 1,
        marbleProj.sx, marbleProj.sy, 10,
      );
      mBodyGrad.addColorStop(0, '#fde68a');
      mBodyGrad.addColorStop(0.6, '#f59e0b');
      mBodyGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = mBodyGrad;
      ctx.beginPath();
      ctx.arc(marbleProj.sx, marbleProj.sy, 9, 0, 2 * Math.PI);
      ctx.fill();

      // Specular highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(marbleProj.sx - 3, marbleProj.sy - 3, 3, 0, 2 * Math.PI);
      ctx.fill();

      // ---- Labels ----
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Mexican Hat Potential', 16, 28);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '12px monospace';
      ctx.fillText('V(\u03C6) = -\u03BC\u00B2|\u03C6|\u00B2 + \u03BB|\u03C6|\u2074', 16, 50);

      // VEV value
      ctx.fillStyle = 'rgba(52, 211, 153, 0.8)';
      ctx.font = '12px monospace';
      ctx.fillText(`VEV: v = \u03BC/\u221A(2\u03BB) = ${vev.toFixed(3)}`, 16, 72);

      // Symmetry state indicator
      const atTop = marbleR < vev * 0.3;
      const inValley = Math.abs(marbleR - vev) < vev * 0.25;

      if (atTop) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('Before symmetry breaking', 16, 98);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '11px sans-serif';
        ctx.fillText('Marble at unstable equilibrium \u2014 full rotational symmetry', 16, 115);
      } else if (inValley) {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.9)';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('After symmetry breaking', 16, 98);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '11px sans-serif';
        ctx.fillText('Marble in valley \u2014 chose a direction, symmetry spontaneously broken', 16, 115);
      } else {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.8)';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('Rolling...', 16, 98);
      }

      // Parameter display
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText(`\u03BC = ${mu.toFixed(2)}   \u03BB = ${lambda.toFixed(2)}`, WIDTH - 160, 28);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [mu, lambda, resetKey]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex flex-wrap items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono">&mu;</span>
          <RangeInput
            min={0.5}
            max={2}
            step={0.05}
            value={mu}
            onChange={(e) => setMu(parseFloat(e.target.value))}
            className="w-28"
          />
          <span className="text-gray-400 w-10 font-mono text-xs">{mu.toFixed(2)}</span>
        </label>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono">&lambda;</span>
          <RangeInput
            min={0.1}
            max={1}
            step={0.05}
            value={lambda}
            onChange={(e) => setLambda(parseFloat(e.target.value))}
            className="w-28"
          />
          <span className="text-gray-400 w-10 font-mono text-xs">{lambda.toFixed(2)}</span>
        </label>
        <ActionButton onClick={() => setResetKey((k) => k + 1)}>
          Reset Marble
        </ActionButton>
        <span className="text-gray-500 text-xs">
          3D wireframe rotates. Marble rolls from top to valley.
        </span>
      </div>
    </div>
  );
}
