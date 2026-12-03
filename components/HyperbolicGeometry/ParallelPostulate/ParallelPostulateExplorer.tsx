'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * ParallelPostulateExplorer -- Interactive Canvas 2D demo.
 * Shows a line and a point not on the line. User morphs curvature K from 0 (Euclidean)
 * to -1 (hyperbolic). In Euclidean mode, one parallel line is drawn. In hyperbolic mode,
 * multiple non-intersecting lines through the point fan out, drawn as arcs in a Poincare
 * disk view.
 */
export function ParallelPostulateExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [curvature, setCurvature] = useState(0);
  const [mode, setMode] = useState<'euclidean' | 'hyperbolic'>('euclidean');

  const WIDTH = 700;
  const HEIGHT = 400;

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const K = mode === 'euclidean' ? 0 : curvature;

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;

    if (Math.abs(K) < 0.01) {
      // ========== Euclidean view ==========

      // Title
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Euclidean Plane (K = 0)', cx, 28);

      // Draw a faint grid
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = cx - 300; gx <= cx + 300; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, cy - 200);
        ctx.lineTo(gx, cy + 200);
        ctx.stroke();
      }
      for (let gy = cy - 200; gy <= cy + 200; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(cx - 300, gy);
        ctx.lineTo(cx + 300, gy);
        ctx.stroke();
      }

      // The original line L (horizontal, through y = cy + 80)
      const lineY = cy + 60;
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 280, lineY);
      ctx.lineTo(cx + 280, lineY);
      ctx.stroke();

      // Label L
      ctx.fillStyle = '#818cf8';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('L', cx + 260, lineY - 10);

      // The point P
      const px = cx;
      const py = cy - 60;

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Label P
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('P', px + 10, py - 5);

      // The unique parallel line through P
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(cx - 280, py);
      ctx.lineTo(cx + 280, py);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      ctx.fillStyle = '#67e8f9';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('unique parallel', cx + 150, py - 10);

      // Perpendicular distance marker
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, py + 6);
      ctx.lineTo(px, lineY - 3);
      ctx.stroke();
      ctx.setLineDash([]);

      // Info box
      ctx.fillStyle = 'rgba(99, 102, 241, 0.1)';
      ctx.fillRect(20, HEIGHT - 55, 260, 40);
      ctx.fillStyle = '#a5b4fc';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Euclid\'s 5th Postulate:', 30, HEIGHT - 38);
      ctx.fillStyle = '#c7d2fe';
      ctx.fillText('Exactly ONE parallel through P', 30, HEIGHT - 22);
    } else {
      // ========== Hyperbolic view (Poincare disk) ==========
      const absK = Math.abs(K);
      const diskR = 165;

      // Title
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Poincar\u00e9 Disk (K = ${K.toFixed(2)})`, cx, 28);

      // Draw disk boundary
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
      ctx.stroke();

      // Fill disk background
      const diskGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, diskR);
      diskGrad.addColorStop(0, 'rgba(99, 102, 241, 0.06)');
      diskGrad.addColorStop(0.8, 'rgba(99, 102, 241, 0.02)');
      diskGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = diskGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
      ctx.fill();

      // Clip to disk
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, diskR - 1, 0, Math.PI * 2);
      ctx.clip();

      // Geodesic line L: a circular arc orthogonal to the unit circle
      // Place L as an arc below center. We use endpoints on the boundary.
      const lAngle1 = Math.PI * 0.7;
      const lAngle2 = Math.PI * 0.3;
      const lEnd1 = { x: Math.cos(lAngle1), y: Math.sin(lAngle1) };
      const lEnd2 = { x: Math.cos(lAngle2), y: Math.sin(lAngle2) };

      // Compute arc center for a circle through these two ideal points orthogonal to unit circle
      // For ideal endpoints e1, e2 on the unit circle, the geodesic arc center is at
      // C = (e1 + e2) / (1 + e1.e2) normalized, but we use the standard formula:
      const computeGeodesicArc = (
        e1: { x: number; y: number },
        e2: { x: number; y: number }
      ) => {
        // The geodesic through two ideal points e1, e2 on the unit circle
        // is a circular arc with center on the line through e1 and e2's perpendicular bisector
        // extended beyond the disk, orthogonal to the boundary.
        const mx = (e1.x + e2.x) / 2;
        const my = (e1.y + e2.y) / 2;
        const mDist2 = mx * mx + my * my;

        if (mDist2 < 1e-10) {
          // Diameter case
          return null;
        }

        // For a circle orthogonal to unit circle passing through e1 and e2:
        // Center = midpoint / |midpoint|^2
        const arcCx = mx / mDist2;
        const arcCy = my / mDist2;
        const arcR = Math.sqrt(
          (e1.x - arcCx) ** 2 + (e1.y - arcCy) ** 2
        );

        return { cx: arcCx, cy: arcCy, r: arcR };
      };

      const drawArc = (
        arcInfo: { cx: number; cy: number; r: number } | null,
        e1: { x: number; y: number },
        e2: { x: number; y: number },
        color: string,
        lineW: number,
        dashed: boolean = false
      ) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineW;
        if (dashed) ctx.setLineDash([6, 4]);
        else ctx.setLineDash([]);

        if (!arcInfo) {
          // Diameter
          ctx.beginPath();
          ctx.moveTo(cx + e1.x * diskR, cy - e1.y * diskR);
          ctx.lineTo(cx + e2.x * diskR, cy - e2.y * diskR);
          ctx.stroke();
        } else {
          const aCx = cx + arcInfo.cx * diskR;
          const aCy = cy - arcInfo.cy * diskR;
          const aR = arcInfo.r * diskR;

          const a1 = Math.atan2(-(e1.y - arcInfo.cy), e1.x - arcInfo.cx);
          const a2 = Math.atan2(-(e2.y - arcInfo.cy), e2.x - arcInfo.cx);

          let delta = a2 - a1;
          if (delta > Math.PI) delta -= 2 * Math.PI;
          if (delta < -Math.PI) delta += 2 * Math.PI;

          ctx.beginPath();
          ctx.arc(aCx, aCy, aR, a1, a1 + delta, delta < 0);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      };

      const lArc = computeGeodesicArc(lEnd1, lEnd2);
      drawArc(lArc, lEnd1, lEnd2, '#6366f1', 2.5);

      // Label L
      ctx.fillStyle = '#818cf8';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      const lLabelX = cx + lEnd2.x * diskR + 5;
      const lLabelY = cy - lEnd2.y * diskR - 5;
      ctx.fillText('L', lLabelX, lLabelY);

      // Point P (above L, near center)
      const pDisk = { x: 0.0, y: 0.35 };
      const pCanvasX = cx + pDisk.x * diskR;
      const pCanvasY = cy - pDisk.y * diskR;

      // Draw point P
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(pCanvasX, pCanvasY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(pCanvasX, pCanvasY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('P', pCanvasX + 10, pCanvasY - 5);

      // Draw multiple parallel lines (non-intersecting geodesics) through P
      // The number of visible parallels scales with |K|
      const numParallels = Math.max(2, Math.round(absK * 12));
      // The asymptotic parallels have specific ideal endpoints. We fan them out.
      // We distribute ideal endpoint angles around the upper part of the disk
      // that don't intersect L's arc.

      // L's ideal endpoints in angle space

      // The asymptotic parallels through P approach L's ideal endpoints.
      // Lines through P that don't intersect L have ideal endpoints in the
      // arcs "beyond" L's endpoints (from P's perspective).
      // We fan from just inside one asymptotic parallel to the other.

      // For each parallel, compute a geodesic through P with an ideal endpoint
      // chosen from a fan that avoids intersecting L.
      const spreadFactor = absK; // 0 to 1

      // Range of angles for the "safe" fan through P
      // We pick ideal endpoints on the boundary such that the geodesic through P
      // with that ideal endpoint does not cross L.
      const baseAngle = Math.PI / 2; // top of disk
      const fanHalfWidth = spreadFactor * (Math.PI * 0.42);

      for (let i = 0; i < numParallels; i++) {
        const t = numParallels === 1 ? 0 : (i / (numParallels - 1)) * 2 - 1; // -1 to 1
        const idealAngle = baseAngle + t * fanHalfWidth;

        const idealPt = { x: Math.cos(idealAngle), y: Math.sin(idealAngle) };

        // Compute geodesic through P and this ideal point direction.
        // We need a second ideal endpoint. For a geodesic through an interior point P
        // and ideal point e, the other ideal endpoint e' is determined by the geometry.
        // We compute the geodesic arc through P and a point very close to the ideal point.
        const nearIdeal = {
          x: idealPt.x * 0.98,
          y: idealPt.y * 0.98,
        };

        // Compute geodesic through P and nearIdeal, extend to boundary
        const pxd = pDisk.x;
        const pyd = pDisk.y;
        const qx = nearIdeal.x;
        const qy = nearIdeal.y;

        const cross = pxd * qy - pyd * qx;

        if (Math.abs(cross) < 1e-8) {
          // Nearly a diameter
          drawArc(null, idealPt, { x: -idealPt.x, y: -idealPt.y }, '#22d3ee', 1.5, true);
          continue;
        }

        const px2py2 = pxd * pxd + pyd * pyd;
        const qx2qy2 = qx * qx + qy * qy;
        const det = 2 * (pxd * qy - qx * pyd);

        if (Math.abs(det) < 1e-12) continue;

        const acx = (qy * (px2py2 + 1) - pyd * (qx2qy2 + 1)) / det;
        const acy = (pxd * (qx2qy2 + 1) - qx * (px2py2 + 1)) / det;

        // Find intersection of this circle with the unit circle
        // to get the ideal endpoints of the full geodesic

        let ie1: { x: number; y: number };
        let ie2: { x: number; y: number };

        if (Math.abs(acy) > Math.abs(acx)) {
          const a = 1 + (acx * acx) / (acy * acy);
          const b = (-2 * acx) / (acy * acy);
          const c = 1 / (acy * acy) - 1;
          const disc = b * b - 4 * a * c;
          if (disc < 0) continue;
          const sqrtDisc = Math.sqrt(disc);
          const x1 = (-b + sqrtDisc) / (2 * a);
          const x2 = (-b - sqrtDisc) / (2 * a);
          const y1 = (1 - acx * x1) / acy;
          const y2 = (1 - acx * x2) / acy;
          ie1 = { x: x1, y: y1 };
          ie2 = { x: x2, y: y2 };
        } else {
          if (Math.abs(acx) < 1e-12) continue;
          const a = 1 + (acy * acy) / (acx * acx);
          const b = (-2 * acy) / (acx * acx);
          const c = 1 / (acx * acx) - 1;
          const disc = b * b - 4 * a * c;
          if (disc < 0) continue;
          const sqrtDisc = Math.sqrt(disc);
          const y1 = (-b + sqrtDisc) / (2 * a);
          const y2 = (-b - sqrtDisc) / (2 * a);
          const x1 = (1 - acy * y1) / acx;
          const x2 = (1 - acy * y2) / acx;
          ie1 = { x: x1, y: y1 };
          ie2 = { x: x2, y: y2 };
        }

        const arcInfo = computeGeodesicArc(ie1, ie2);

        // Color: highlight the two asymptotic parallels at the edges
        const edgeness = Math.abs(t);
        const isAsymptotic = edgeness > 0.9;
        const alpha = 0.4 + absK * 0.5;

        if (isAsymptotic) {
          drawArc(arcInfo, ie1, ie2, `rgba(34, 211, 238, ${Math.min(1, alpha + 0.3)})`, 2);
        } else {
          drawArc(arcInfo, ie1, ie2, `rgba(34, 211, 238, ${alpha * 0.7})`, 1.2, true);
        }
      }

      ctx.restore();

      // Boundary label
      ctx.fillStyle = '#4f46e5';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u221e', cx + diskR + 12, cy);

      // Info box
      ctx.fillStyle = 'rgba(99, 102, 241, 0.1)';
      ctx.fillRect(20, HEIGHT - 55, 320, 40);
      ctx.fillStyle = '#a5b4fc';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Hyperbolic Parallel Postulate:', 30, HEIGHT - 38);
      ctx.fillStyle = '#c7d2fe';
      ctx.fillText(
        `INFINITELY MANY parallels through P  (showing ${Math.max(2, Math.round(absK * 12))})`,
        30,
        HEIGHT - 22
      );
    }
  }, [curvature, mode]);

  // Draw on state change
  useEffect(() => {
    drawScene();
  }, [drawScene]);

  // Redraw on mount
  useEffect(() => {
    drawScene();
  }, []);

  const handleToggle = useCallback(() => {
    if (mode === 'euclidean') {
      setMode('hyperbolic');
      setCurvature(-0.5);
    } else {
      setMode('euclidean');
      setCurvature(0);
    }
  }, [mode]);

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
        {/* Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={mode === 'hyperbolic'}
            onPressedChange={() => handleToggle()}
            size="default"
          >
            {mode === 'euclidean' ? 'Switch to Hyperbolic' : 'Switch to Euclidean'}
          </ToggleButton>

          <span className="text-sm font-mono text-gray-400">
            Mode:{' '}
            <span className={mode === 'euclidean' ? 'text-cyan-400' : 'text-indigo-400'}>
              {mode === 'euclidean' ? 'Euclidean (K = 0)' : `Hyperbolic (K = ${curvature.toFixed(2)})`}
            </span>
          </span>
        </div>

        {/* Curvature slider (only in hyperbolic mode) */}
        {mode === 'hyperbolic' && (
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Curvature K: {curvature.toFixed(2)}
            </label>
            <RangeInput
              min={-1}
              max={-0.05}
              step={0.01}
              value={curvature}
              onChange={(e) => setCurvature(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>K = -1 (strong curvature)</span>
              <span>K = 0 (flat)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
