'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Parallel transport of a vector around a spherical triangle.
//
// On a unit sphere, when a vector is parallel-transported around a closed
// loop enclosing solid angle Omega, it rotates by angle = Omega (since the
// Gaussian curvature K = 1/R^2, and the holonomy equals the integral of K
// over the enclosed area = Omega for a unit sphere).
//
// We visualize this by drawing a sphere (orthographic projection), a
// triangular geodesic loop, and animating a tangent vector being carried
// around the loop. The vector's rotation upon return demonstrates curvature.
// ---------------------------------------------------------------------------

/** Spherical coords -> 3D -> orthographic 2D projection. */
function sphereToScreen(
  theta: number,
  phi: number,
  cx: number,
  cy: number,
  R: number,
  rotY: number,
): { x: number; y: number; z: number } {
  const x3 = R * Math.sin(theta) * Math.cos(phi + rotY);
  const y3 = R * Math.cos(theta);
  const z3 = R * Math.sin(theta) * Math.sin(phi + rotY);
  return { x: cx + x3, y: cy - y3, z: z3 };
}

/** Linear interpolation along a great circle arc between two points on a unit sphere. */
function greatCircleLerp(
  theta1: number,
  phi1: number,
  theta2: number,
  phi2: number,
  t: number,
): [number, number] {
  // Convert to Cartesian
  const x1 = Math.sin(theta1) * Math.cos(phi1);
  const y1 = Math.cos(theta1);
  const z1 = Math.sin(theta1) * Math.sin(phi1);

  const x2 = Math.sin(theta2) * Math.cos(phi2);
  const y2 = Math.cos(theta2);
  const z2 = Math.sin(theta2) * Math.sin(phi2);

  // Slerp
  let dot = x1 * x2 + y1 * y2 + z1 * z2;
  dot = Math.min(1, Math.max(-1, dot));
  const omega = Math.acos(dot);

  if (omega < 1e-6) return [theta1, phi1];

  const s0 = Math.sin((1 - t) * omega) / Math.sin(omega);
  const s1 = Math.sin(t * omega) / Math.sin(omega);

  const xi = s0 * x1 + s1 * x2;
  const yi = s0 * y1 + s1 * y2;
  const zi = s0 * z1 + s1 * z2;

  const r = Math.sqrt(xi * xi + yi * yi + zi * zi);
  const thetaI = Math.acos(yi / r);
  const phiI = Math.atan2(zi, xi);
  return [thetaI, phiI];
}

/** Compute the tangent vector direction when parallel-transported along
 *  a great circle on the sphere. We track the rotation angle that
 *  accumulates due to curvature.
 */
function parallelTransportAngle(
  pathFraction: number,
  sphericalExcess: number,
): number {
  // The parallel-transported vector rotates uniformly by the spherical excess
  // as it completes the loop. We distribute this rotation proportionally.
  // In reality, the rotation happens from the turning at each vertex.
  // For visualization, a smooth accumulation looks clear.
  return pathFraction * sphericalExcess;
}

export function ParallelTransportCurved() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loopSize, setLoopSize] = useState(0.6);
  const [playing, setPlaying] = useState(true);
  const animRef = useRef(0);
  const progressRef = useRef(0);
  const lastTimeRef = useRef(0);

  const draw = useCallback(
    (timestamp: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = canvas.width;
      const H = canvas.height;

      // Update progress
      if (playing && lastTimeRef.current > 0) {
        const dt = (timestamp - lastTimeRef.current) / 1000;
        progressRef.current += dt * 0.15; // speed of traversal
        if (progressRef.current > 1) progressRef.current -= 1;
      }
      lastTimeRef.current = timestamp;

      const progress = progressRef.current;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      const cx = W * 0.45;
      const cy = H * 0.5;
      const R = Math.min(W, H) * 0.32;
      const rotY = -0.3; // slight rotation for 3D feel

      // --- Draw the sphere outline ---
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // Draw latitude/longitude lines for depth
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      for (let lat = 1; lat < 6; lat++) {
        const theta = (lat / 6) * Math.PI;
        const rr = R * Math.sin(theta);
        const yy = cy - R * Math.cos(theta);
        ctx.beginPath();
        ctx.ellipse(cx, yy, rr, rr * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let lon = 0; lon < 6; lon++) {
        const phi = (lon / 6) * Math.PI + rotY;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const t = (i / 60) * Math.PI;
          const p = sphereToScreen(t, phi, cx, cy, R, 0);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // --- Define the triangular loop ---
      // Three vertices on the sphere. The loop size controls how far
      // they spread from the north pole.
      const halfAngle = loopSize * 0.8; // max ~72 degrees from pole
      const v1: [number, number] = [halfAngle, 0];
      const v2: [number, number] = [halfAngle, (2 * Math.PI) / 3];
      const v3: [number, number] = [halfAngle, (4 * Math.PI) / 3];
      const vertices = [v1, v2, v3];

      // Compute spherical excess (= area on unit sphere for this triangle)
      // For a spherical triangle with all sides equal and vertices at co-latitude halfAngle,
      // the spherical excess = 3 * angle_at_vertex - pi.
      // For equilateral spherical triangle with angular side a:
      // cos(A) = (cos(a) - cos^2(a)) / sin^2(a) where a is the side length
      // The side length of the triangle in terms of angular distance:
      const cosA = Math.cos(halfAngle);
      const sinA = Math.sin(halfAngle);
      // Side length on unit sphere between adjacent vertices:
      const cosSide =
        cosA * cosA + sinA * sinA * Math.cos((2 * Math.PI) / 3);
      const sideLen = Math.acos(Math.max(-1, Math.min(1, cosSide)));
      // Interior angle of equilateral spherical triangle:
      const cosAngle =
        (Math.cos(sideLen) - Math.cos(sideLen) * Math.cos(sideLen)) /
        (Math.sin(sideLen) * Math.sin(sideLen));
      const interiorAngle = Math.acos(Math.max(-1, Math.min(1, cosAngle)));
      const sphericalExcess = 3 * interiorAngle - Math.PI;
      const displayExcess = Math.max(0, sphericalExcess);

      // --- Draw the triangular geodesic loop ---
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      const segPoints = 40;

      for (let seg = 0; seg < 3; seg++) {
        const [t1, p1] = vertices[seg];
        const [t2, p2] = vertices[(seg + 1) % 3];
        ctx.beginPath();
        for (let i = 0; i <= segPoints; i++) {
          const t = i / segPoints;
          const [theta, phi] = greatCircleLerp(t1, p1, t2, p2, t);
          const pt = sphereToScreen(theta, phi, cx, cy, R, rotY);
          if (pt.z < 0) {
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.2)';
          } else {
            ctx.strokeStyle = '#f59e0b';
          }
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      // Mark vertices
      for (let i = 0; i < 3; i++) {
        const pt = sphereToScreen(vertices[i][0], vertices[i][1], cx, cy, R, rotY);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // --- Animate the transported vector ---
      // Determine position along the 3-segment loop
      const totalProgress = progress; // [0, 1)
      const segIndex = Math.min(2, Math.floor(totalProgress * 3));
      const segProgress = (totalProgress * 3) % 1;

      const [st1, sp1] = vertices[segIndex];
      const [st2, sp2] = vertices[(segIndex + 1) % 3];
      const [curTheta, curPhi] = greatCircleLerp(st1, sp1, st2, sp2, segProgress);
      const curPt = sphereToScreen(curTheta, curPhi, cx, cy, R, rotY);

      // The initial vector direction (tangent to the sphere, pointing "east" initially)
      const baseAngle = 0;
      // Accumulated rotation due to parallel transport:
      const rotAngle = parallelTransportAngle(totalProgress, displayExcess);
      const vecAngle = baseAngle - rotAngle;

      // Draw the vector as an arrow on the projected sphere
      // Tangent plane: use theta and phi directions projected
      const dTheta = 0.02;
      const dPhi = 0.02;
      const ptTh = sphereToScreen(curTheta + dTheta, curPhi, cx, cy, R, rotY);
      const ptPh = sphereToScreen(curTheta, curPhi + dPhi, cx, cy, R, rotY);

      // Basis vectors in screen space
      const eThetaX = (ptTh.x - curPt.x) / dTheta;
      const eThetaY = (ptTh.y - curPt.y) / dTheta;
      const ePhiX = (ptPh.x - curPt.x) / dPhi;
      const ePhiY = (ptPh.y - curPt.y) / dPhi;

      // Vector in tangent plane
      const vecLen = 35;
      const vx = vecLen * (Math.cos(vecAngle) * ePhiX + Math.sin(vecAngle) * eThetaX);
      const vy = vecLen * (Math.cos(vecAngle) * ePhiY + Math.sin(vecAngle) * eThetaY);
      const mag = Math.sqrt(vx * vx + vy * vy);
      const nvx = mag > 0 ? (vx / mag) * vecLen : 0;
      const nvy = mag > 0 ? (vy / mag) * vecLen : 0;

      // Draw the vector arrow
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(curPt.x, curPt.y);
      ctx.lineTo(curPt.x + nvx, curPt.y + nvy);
      ctx.stroke();

      // Arrowhead
      const headLen = 8;
      const headAngle = Math.atan2(nvy, nvx);
      ctx.beginPath();
      ctx.moveTo(curPt.x + nvx, curPt.y + nvy);
      ctx.lineTo(
        curPt.x + nvx - headLen * Math.cos(headAngle - 0.4),
        curPt.y + nvy - headLen * Math.sin(headAngle - 0.4),
      );
      ctx.moveTo(curPt.x + nvx, curPt.y + nvy);
      ctx.lineTo(
        curPt.x + nvx - headLen * Math.cos(headAngle + 0.4),
        curPt.y + nvy - headLen * Math.sin(headAngle + 0.4),
      );
      ctx.stroke();

      // Dot at current position
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(curPt.x, curPt.y, 5, 0, Math.PI * 2);
      ctx.fill();

      // Draw the initial vector (ghost) at the start vertex for comparison
      if (totalProgress > 0.05) {
        const startPt = sphereToScreen(v1[0], v1[1], cx, cy, R, rotY);
        const stTh = sphereToScreen(v1[0] + dTheta, v1[1], cx, cy, R, rotY);
        const stPh = sphereToScreen(v1[0], v1[1] + dPhi, cx, cy, R, rotY);

        const eTh0X = (stTh.x - startPt.x) / dTheta;
        const eTh0Y = (stTh.y - startPt.y) / dTheta;
        const ePh0X = (stPh.x - startPt.x) / dPhi;
        const ePh0Y = (stPh.y - startPt.y) / dPhi;

        const gvx = vecLen * (Math.cos(baseAngle) * ePh0X + Math.sin(baseAngle) * eTh0X);
        const gvy = vecLen * (Math.cos(baseAngle) * ePh0Y + Math.sin(baseAngle) * eTh0Y);
        const gmag = Math.sqrt(gvx * gvx + gvy * gvy);
        const gnvx = gmag > 0 ? (gvx / gmag) * vecLen : 0;
        const gnvy = gmag > 0 ? (gvy / gmag) * vecLen : 0;

        ctx.strokeStyle = 'rgba(34, 211, 238, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(startPt.x, startPt.y);
        ctx.lineTo(startPt.x + gnvx, startPt.y + gnvy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // --- Info panel on the right ---
      const infoX = W * 0.72;
      const infoY = H * 0.12;

      ctx.fillStyle = '#d4d4d8';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Parallel Transport on a Sphere', infoX, infoY);

      ctx.font = '11px sans-serif';
      ctx.fillStyle = '#9ca3af';
      ctx.fillText('A vector transported around a', infoX, infoY + 24);
      ctx.fillText('closed loop returns rotated.', infoX, infoY + 40);

      ctx.font = '12px monospace';
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(
        `Rotation = ${((displayExcess * 180) / Math.PI).toFixed(1)}\u00B0`,
        infoX,
        infoY + 70,
      );

      ctx.font = '11px monospace';
      ctx.fillStyle = '#6b7280';
      ctx.fillText(
        `\u0394\u03B8 = \u222B K dA = ${displayExcess.toFixed(3)} rad`,
        infoX,
        infoY + 90,
      );

      ctx.fillText(
        `Enclosed area: ${displayExcess.toFixed(3)} sr`,
        infoX,
        infoY + 110,
      );

      ctx.fillStyle = '#4b5563';
      ctx.font = '10px sans-serif';
      ctx.fillText('K = 1/R\u00B2 (sphere curvature)', infoX, infoY + 140);
      ctx.fillText('Holonomy = area \u00D7 curvature', infoX, infoY + 156);

      // Legend
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(infoX, infoY + 180, 12, 3);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px sans-serif';
      ctx.fillText('Transported vector', infoX + 18, infoY + 184);

      ctx.fillStyle = 'rgba(34, 211, 238, 0.3)';
      ctx.fillRect(infoX, infoY + 196, 12, 3);
      ctx.fillStyle = '#9ca3af';
      ctx.fillText('Initial vector (ghost)', infoX + 18, infoY + 200);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(infoX, infoY + 212, 12, 3);
      ctx.fillStyle = '#9ca3af';
      ctx.fillText('Geodesic loop', infoX + 18, infoY + 216);

      animRef.current = requestAnimationFrame(draw);
    },
    [loopSize, playing],
  );

  useEffect(() => {
    lastTimeRef.current = 0;
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  // Handle canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * 2;
      canvas.height = rect.height * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(2, 2);
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: 420 }}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Loop size slider */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Loop size: {(loopSize * 100).toFixed(0)}%
            </label>
            <RangeInput
              min={0.15}
              max={1.0}
              step={0.05}
              value={loopSize}
              onChange={(e) => setLoopSize(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-0.5">
              <span>Small</span>
              <span>Large</span>
            </div>
          </div>

          {/* Play/pause */}
          <ToggleButton
            pressed={playing}
            onPressedChange={() => setPlaying((p) => !p)}
            size="default"
          >
            {playing ? 'Pause' : 'Play'}
          </ToggleButton>
        </div>

        <p className="text-xs text-muted-foreground">
          Larger loops enclose more area, causing a greater rotation angle.
          On a sphere of curvature K, the holonomy equals the enclosed solid angle.
        </p>
      </div>
    </div>
  );
}
