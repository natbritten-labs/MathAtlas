'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { angleOfParallelism } from '@/lib/hyperbolic-geometry/metrics';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * AngleOfParallelismVisualizer -- Canvas 2D demo.
 * Shows a geodesic line L and a point P at perpendicular distance d from L.
 * A slider adjusts d from 0.1 to 5. The asymptotic parallel lines through P
 * are drawn in real time. The angle Pi(d) = 2*arctan(e^(-d)) is displayed
 * and a small graph plots Pi(d) vs d.
 */
export function AngleOfParallelismVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [distance, setDistance] = useState(1.0);

  const WIDTH = 700;
  const HEIGHT = 400;

  // Poincare disk parameters for the left panel
  const DISK_CX = 200;
  const DISK_CY = 210;
  const DISK_R = 155;

  // Graph panel parameters
  const GRAPH_LEFT = 440;
  const GRAPH_TOP = 60;
  const GRAPH_W = 230;
  const GRAPH_H = 200;

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const d = distance;
    const piD = angleOfParallelism(d);
    const piDDeg = (piD * 180) / Math.PI;

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ========== Left Panel: Poincare Disk ==========

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Poincar\u00e9 Disk Model', DISK_CX, 28);

    // Disk background gradient
    const diskGrad = ctx.createRadialGradient(DISK_CX, DISK_CY, 0, DISK_CX, DISK_CY, DISK_R);
    diskGrad.addColorStop(0, 'rgba(99, 102, 241, 0.05)');
    diskGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = diskGrad;
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, DISK_R, 0, Math.PI * 2);
    ctx.fill();

    // Disk boundary
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, DISK_R, 0, Math.PI * 2);
    ctx.stroke();

    // Clip to disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, DISK_R - 1, 0, Math.PI * 2);
    ctx.clip();

    // Line L: horizontal diameter (the geodesic through the center)
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(DISK_CX - DISK_R, DISK_CY);
    ctx.lineTo(DISK_CX + DISK_R, DISK_CY);
    ctx.stroke();

    // Label L
    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('L', DISK_CX + DISK_R - 25, DISK_CY + 18);

    // Point P: place at Poincare disk distance d above center on vertical axis
    // The Poincare disk representation of a point at hyperbolic distance d from origin
    // along the y-axis is at Euclidean distance tanh(d/2) from center.
    const eucDist = Math.tanh(d / 2);
    const pDiskY = Math.min(eucDist, 0.95); // Clamp inside disk
    const pCanvasX = DISK_CX;
    const pCanvasY = DISK_CY - pDiskY * DISK_R;

    // Perpendicular from P to L
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(pCanvasX, pCanvasY);
    ctx.lineTo(pCanvasX, DISK_CY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label "d"
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`d = ${d.toFixed(2)}`, pCanvasX + 8, (pCanvasY + DISK_CY) / 2);

    // Right angle marker at foot of perpendicular
    const sqSize = 8;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pCanvasX + sqSize, DISK_CY);
    ctx.lineTo(pCanvasX + sqSize, DISK_CY - sqSize);
    ctx.lineTo(pCanvasX, DISK_CY - sqSize);
    ctx.stroke();

    // Draw asymptotic parallel lines through P
    // These are geodesics through P that meet L at infinity (the boundary).
    // In the Poincare disk with L as the x-axis, the asymptotic parallels through
    // P = (0, tanh(d/2)) touch the boundary at angles +/- Pi(d) from the perpendicular.
    //
    // The ideal endpoints of the asymptotic parallels on the unit circle are at
    // angles +/- (pi/2 - Pi(d)) from the positive x-axis (measuring from where L
    // meets the boundary).

    // The asymptotic parallel geodesics from P toward ideal endpoint e:
    // These are circular arcs orthogonal to the unit circle passing through P and e.
    const pDisk = { x: 0, y: pDiskY };

    const drawGeodesicToIdeal = (
      p: { x: number; y: number },
      idealAngle: number,
      color: string,
      lineW: number
    ) => {
      const ex = Math.cos(idealAngle);
      const ey = Math.sin(idealAngle);

      // Check for diameter case
      const cross = p.x * ey - p.y * ex;
      if (Math.abs(cross) < 1e-8) {
        // Diameter
        ctx.strokeStyle = color;
        ctx.lineWidth = lineW;
        ctx.beginPath();
        ctx.moveTo(DISK_CX + ex * DISK_R, DISK_CY - ey * DISK_R);
        ctx.lineTo(DISK_CX - ex * DISK_R, DISK_CY + ey * DISK_R);
        ctx.stroke();
        return;
      }

      // Compute arc
      const px2py2 = p.x * p.x + p.y * p.y;
      const qx2qy2 = ex * ex + ey * ey; // = 1 for ideal points
      const det = 2 * (p.x * ey - ex * p.y);
      if (Math.abs(det) < 1e-12) return;

      const acx = (ey * (px2py2 + 1) - p.y * (qx2qy2 + 1)) / det;
      const acy = (p.x * (qx2qy2 + 1) - ex * (px2py2 + 1)) / det;
      const acr = Math.sqrt(Math.max(0, acx * acx + acy * acy - 1));

      if (acr < 1e-6) return;

      // Find the other ideal endpoint (intersection with unit circle)
      let ie2x: number, ie2y: number;
      if (Math.abs(acy) > Math.abs(acx)) {
        const a = 1 + (acx * acx) / (acy * acy);
        const b = (-2 * acx) / (acy * acy);
        const c = 1 / (acy * acy) - 1;
        const disc = b * b - 4 * a * c;
        if (disc < 0) return;
        const sqrtDisc = Math.sqrt(disc);
        const x1 = (-b + sqrtDisc) / (2 * a);
        const x2 = (-b - sqrtDisc) / (2 * a);
        const y1 = (1 - acx * x1) / acy;
        const y2 = (1 - acx * x2) / acy;
        // Choose the one farther from ex,ey
        const d1 = (x1 - ex) ** 2 + (y1 - ey) ** 2;
        const d2 = (x2 - ex) ** 2 + (y2 - ey) ** 2;
        if (d1 > d2) { ie2x = x1; ie2y = y1; } else { ie2x = x2; ie2y = y2; }
      } else {
        if (Math.abs(acx) < 1e-12) return;
        const a = 1 + (acy * acy) / (acx * acx);
        const b = (-2 * acy) / (acx * acx);
        const c = 1 / (acx * acx) - 1;
        const disc = b * b - 4 * a * c;
        if (disc < 0) return;
        const sqrtDisc = Math.sqrt(disc);
        const y1 = (-b + sqrtDisc) / (2 * a);
        const y2 = (-b - sqrtDisc) / (2 * a);
        const x1 = (1 - acy * y1) / acx;
        const x2 = (1 - acy * y2) / acx;
        const d1 = (x1 - ex) ** 2 + (y1 - ey) ** 2;
        const d2 = (x2 - ex) ** 2 + (y2 - ey) ** 2;
        if (d1 > d2) { ie2x = x1; ie2y = y1; } else { ie2x = x2; ie2y = y2; }
      }

      // Draw the arc from one ideal endpoint to the other
      const canvasArcCx = DISK_CX + acx * DISK_R;
      const canvasArcCy = DISK_CY - acy * DISK_R;
      const canvasArcR = acr * DISK_R;

      const a1 = Math.atan2(-(ey - acy), ex - acx);
      const a2 = Math.atan2(-(ie2y - acy), ie2x - acx);
      let delta = a2 - a1;
      if (delta > Math.PI) delta -= 2 * Math.PI;
      if (delta < -Math.PI) delta += 2 * Math.PI;

      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.beginPath();
      ctx.arc(canvasArcCx, canvasArcCy, canvasArcR, a1, a1 + delta, delta < 0);
      ctx.stroke();
    };

    // Asymptotic parallel angles:
    // The asymptotic parallels through P approach L at the boundary at angles
    // that correspond to the angle of parallelism. For L = x-axis and P on y-axis,
    // the ideal endpoints are at angles (pi/2 - piD) and -(pi/2 - piD) from the
    // positive x-axis, i.e. the boundary points where the asymptotic lines "meet L at infinity."
    //
    // Actually, the correct formulation: the two asymptotic parallels from P
    // approach the two ideal endpoints of L. L is the x-axis diameter, so its ideal
    // endpoints are at angle 0 and angle pi on the boundary.
    // The asymptotic parallels from P to these ideal endpoints make angle Pi(d)
    // with the perpendicular from P to L.

    // Draw asymptotic parallels (approaching ideal endpoints of L)
    // Right asymptotic: geodesic from P to ideal point at angle 0 (i.e. (1,0))
    drawGeodesicToIdeal(pDisk, 0, '#22d3ee', 2.5);
    // Left asymptotic: geodesic from P to ideal point at angle pi (i.e. (-1,0))
    drawGeodesicToIdeal(pDisk, Math.PI, '#22d3ee', 2.5);

    // Draw the perpendicular (vertical geodesic through P, extended)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(DISK_CX, DISK_CY - DISK_R);
    ctx.lineTo(DISK_CX, DISK_CY + DISK_R);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw angle arcs for Pi(d) at point P
    // The perpendicular direction from P is straight down (toward L).
    // The angle of parallelism is the angle between the perpendicular and each asymptotic line.
    // For the right asymptotic: it makes angle piD with the downward vertical at P.
    // In canvas coordinates, "down" is positive y direction.

    // We need the tangent direction of the asymptotic geodesic at P.
    // For a geodesic through P and ideal point e, the tangent at P in the Poincare
    // disk can be computed via the Mobius subtraction.
    const computeTangentAngle = (idealAngle: number): number => {
      const ex = Math.cos(idealAngle);
      const ey = Math.sin(idealAngle);
      // Mobius transform T(z) = (z - P)/(1 - conj(P)*z) sends P to 0
      // T(e) gives the direction at P toward e
      // P = (0, pDiskY) in complex form: P = i*pDiskY
      const numRe = ex - 0;
      const numIm = ey - pDiskY;
      const denomRe = 1 - 0 * ex - pDiskY * ey;
      const denomIm = -(0 * ey - pDiskY * ex);
      const denomAbs2 = denomRe * denomRe + denomIm * denomIm;
      if (denomAbs2 < 1e-12) return 0;
      const tRe = (numRe * denomRe + numIm * denomIm) / denomAbs2;
      const tIm = (numIm * denomRe - numRe * denomIm) / denomAbs2;
      // In disk coordinates, angle is atan2(y, x), but canvas flips y
      return Math.atan2(-tIm, tRe);
    };

    const tangentRight = computeTangentAngle(0);
    const tangentLeft = computeTangentAngle(Math.PI);
    const perpDown = Math.PI / 2; // Canvas coordinates: down is +y

    // Draw angle arc for right asymptotic
    const arcRadius = 25;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pCanvasX, pCanvasY, arcRadius, perpDown, tangentRight, tangentRight < perpDown);
    ctx.stroke();

    // Draw angle arc for left asymptotic
    ctx.beginPath();
    ctx.arc(pCanvasX, pCanvasY, arcRadius, tangentLeft, perpDown, perpDown < tangentLeft);
    ctx.stroke();

    // Label Pi(d)
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`\u03a0(d)`, pCanvasX - 30, pCanvasY + 12);

    ctx.restore(); // Unclip

    // Draw point P on top
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(pCanvasX, pCanvasY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(pCanvasX, pCanvasY, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('P', pCanvasX + 10, pCanvasY - 8);

    // Ideal endpoint labels
    ctx.fillStyle = '#67e8f9';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('asymptotic', DISK_CX + DISK_R - 5, DISK_CY - 15);
    ctx.fillText('asymptotic', DISK_CX - DISK_R + 5, DISK_CY - 15);

    // ========== Right Panel: Graph of Pi(d) vs d ==========

    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(415, 40);
    ctx.lineTo(415, HEIGHT - 20);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('\u03a0(d) = 2 arctan(e\u207b\u1d48)', GRAPH_LEFT + GRAPH_W / 2, 40);

    // Graph axes
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([]);
    // x-axis
    ctx.beginPath();
    ctx.moveTo(GRAPH_LEFT, GRAPH_TOP + GRAPH_H);
    ctx.lineTo(GRAPH_LEFT + GRAPH_W, GRAPH_TOP + GRAPH_H);
    ctx.stroke();
    // y-axis
    ctx.beginPath();
    ctx.moveTo(GRAPH_LEFT, GRAPH_TOP);
    ctx.lineTo(GRAPH_LEFT, GRAPH_TOP + GRAPH_H);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('d', GRAPH_LEFT + GRAPH_W / 2, GRAPH_TOP + GRAPH_H + 18);
    ctx.save();
    ctx.translate(GRAPH_LEFT - 18, GRAPH_TOP + GRAPH_H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('\u03a0(d)', 0, 0);
    ctx.restore();

    // Y-axis ticks
    ctx.fillStyle = '#64748b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'right';
    // pi/2 line
    const piHalfY = GRAPH_TOP;
    ctx.fillText('\u03c0/2', GRAPH_LEFT - 4, piHalfY + 4);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)';
    ctx.lineWidth = 0.5;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(GRAPH_LEFT, piHalfY);
    ctx.lineTo(GRAPH_LEFT + GRAPH_W, piHalfY);
    ctx.stroke();
    ctx.setLineDash([]);

    // pi/4 line
    const piQuarterY = GRAPH_TOP + GRAPH_H / 2;
    ctx.fillText('\u03c0/4', GRAPH_LEFT - 4, piQuarterY + 4);
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(GRAPH_LEFT, piQuarterY);
    ctx.lineTo(GRAPH_LEFT + GRAPH_W, piQuarterY);
    ctx.stroke();
    ctx.setLineDash([]);

    // 0 line
    ctx.fillText('0', GRAPH_LEFT - 4, GRAPH_TOP + GRAPH_H + 4);

    // X-axis ticks
    ctx.textAlign = 'center';
    for (let xv = 1; xv <= 5; xv++) {
      const tickX = GRAPH_LEFT + (xv / 5) * GRAPH_W;
      ctx.fillText(String(xv), tickX, GRAPH_TOP + GRAPH_H + 14);
    }

    // Plot the curve Pi(d)
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const maxD = 5;
    for (let i = 0; i <= 200; i++) {
      const di = (i / 200) * maxD;
      const piVal = angleOfParallelism(di);
      // Map to graph coordinates
      const gx = GRAPH_LEFT + (di / maxD) * GRAPH_W;
      const gy = GRAPH_TOP + GRAPH_H - (piVal / (Math.PI / 2)) * GRAPH_H;
      if (i === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();

    // Current point marker
    const curGx = GRAPH_LEFT + (d / maxD) * GRAPH_W;
    const curGy = GRAPH_TOP + GRAPH_H - (piD / (Math.PI / 2)) * GRAPH_H;

    // Crosshair lines
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(curGx, GRAPH_TOP + GRAPH_H);
    ctx.lineTo(curGx, curGy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(GRAPH_LEFT, curGy);
    ctx.lineTo(curGx, curGy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Point
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(curGx, curGy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(curGx, curGy, 2, 0, Math.PI * 2);
    ctx.fill();

    // Value label near point
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `${piDDeg.toFixed(1)}\u00b0`,
      curGx + 8,
      curGy - 8
    );

    // ========== Bottom info ==========
    ctx.fillStyle = 'rgba(99, 102, 241, 0.08)';
    ctx.fillRect(0, HEIGHT - 55, WIDTH, 55);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `d = ${d.toFixed(2)}    \u03a0(d) = ${piDDeg.toFixed(2)}\u00b0 = ${piD.toFixed(4)} rad`,
      20,
      HEIGHT - 30
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      'd \u2192 0: \u03a0 \u2192 90\u00b0 (Euclidean)  |  d \u2192 \u221e: \u03a0 \u2192 0\u00b0',
      WIDTH - 20,
      HEIGHT - 30
    );
  }, [distance]);

  useEffect(() => {
    drawScene();
  }, [drawScene]);

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full h-[400px]"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-gray-700 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Perpendicular distance d: {distance.toFixed(2)}
          </label>
          <RangeInput
            min={0.1}
            max={5}
            step={0.01}
            value={distance}
            onChange={(e) => setDistance(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0.1 (nearly Euclidean)</span>
            <span>5.0 (strongly hyperbolic)</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-indigo-400">
            &Pi;(d) = {((angleOfParallelism(distance) * 180) / Math.PI).toFixed(2)}&deg;
          </span>
          <span className="text-gray-500">|</span>
          <span className="text-gray-400">
            Formula: &Pi;(d) = 2 arctan(e<sup>-d</sup>)
          </span>
        </div>
      </div>
    </div>
  );
}
