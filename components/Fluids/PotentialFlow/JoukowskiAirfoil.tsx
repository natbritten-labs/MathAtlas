'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * JoukowskiAirfoil - Conformal mapping from cylinder to airfoil via
 * the Joukowski transform w = z + c^2/z.
 *
 * Two canvases side by side:
 *   Left (z-plane): circle offset from origin with flow
 *   Right (w-plane): transformed airfoil shape with mapped streamlines
 *
 * The circle center offset determines airfoil shape:
 *   - x offset -> thickness
 *   - y offset -> camber
 * Kutta condition sets circulation so trailing edge is smooth.
 */
export function JoukowskiAirfoil() {
  const canvasLeftRef = useRef<HTMLCanvasElement>(null);
  const canvasRightRef = useRef<HTMLCanvasElement>(null);

  const [centerX, setCenterX] = useState(-0.1);
  const [centerY, setCenterY] = useState(0.05);
  const [alpha, setAlpha] = useState(5); // angle of attack in degrees

  const CW = 350;
  const CH = 400;
  const SCALE_Z = 120; // pixels per unit in z-plane
  const SCALE_W = 100; // pixels per unit in w-plane

  // Joukowski parameter c: the trailing edge is at z = c on the real axis.
  // The circle must pass through z = c. With center at (a, b),
  // radius R = sqrt((c - a)^2 + b^2), and we choose c = 1.
  const c = 1.0;

  const draw = useCallback(() => {
    const canvasL = canvasLeftRef.current;
    const canvasR = canvasRightRef.current;
    if (!canvasL || !canvasR) return;
    const ctxL = canvasL.getContext('2d');
    const ctxR = canvasR.getContext('2d');
    if (!ctxL || !ctxR) return;

    const a = centerX; // circle center x-offset
    const b = centerY; // circle center y-offset
    const R = Math.sqrt((c - a) * (c - a) + b * b); // circle radius
    const alphaRad = (alpha * Math.PI) / 180;

    // Kutta condition: circulation such that rear stagnation point is at
    // trailing edge (theta = 0 from circle center toward z = c).
    // Gamma = 4 * pi * U * R * sin(alpha + beta)
    // where beta = atan2(b, c - a) is the angle from center to trailing edge
    const beta = Math.atan2(b, c - a);
    const U_inf = 1.0;
    const Gamma = 4 * Math.PI * U_inf * R * Math.sin(alphaRad + beta);

    // Lift coefficient: CL = 2*pi*sin(alpha + beta) * (2R/c) approximately
    // More precisely from Kutta-Joukowski: L = rho*U*Gamma
    // CL = Gamma / (U * chord/2) ~ 2*Gamma / (U * chord)
    // For Joukowski airfoil, chord ~ 4c for small offsets
    // CL ~ 2*pi * sin(alpha + beta) * (2*R / (2*c))
    const CL = (2 * Gamma) / (U_inf * 4 * c);

    // Velocity at point (x, y) in physical coordinates for the cylinder flow
    // (centered at (a, b), radius R, freestream at angle alpha)
    const velocityAtZ = (x: number, y: number): [number, number] => {
      const dx = x - a;
      const dy = y - b;
      const r2 = dx * dx + dy * dy;
      const R2 = R * R;

      if (r2 < R2 * 0.85) return [0, 0];

      const eps = 0.001;
      const r2e = r2 + eps;

      // Complex potential formulation
      // w(z) = U*exp(-i*alpha)*(z - z0) + U*exp(i*alpha)*R^2/(z - z0) + i*Gamma/(2*pi)*ln(z - z0)
      // where z0 = a + i*b
      // dw/dz gives us the velocity
      // For simplicity, compute directly:

      // Let zeta = (x - a) + i*(y - b) = dx + i*dy
      // |zeta|^2 = r2
      // 1/zeta = (dx - i*dy)/r2
      // R^2/zeta = R^2*(dx - i*dy)/r2

      // dw/dz = U*exp(-i*alpha) - U*exp(i*alpha)*R^2/zeta^2 + i*Gamma/(2*pi*zeta)
      // zeta^2 = (dx^2 - dy^2) + i*2*dx*dy
      // 1/zeta^2 = conj(zeta^2)/|zeta^2|^2 = ((dx^2-dy^2) - i*2*dx*dy)/r2^2

      const ca = Math.cos(alphaRad);
      const sa = Math.sin(alphaRad);

      // U*exp(-i*alpha) = U*(ca - i*sa)
      const term1_re = U_inf * ca;
      const term1_im = -U_inf * sa;

      // U*exp(i*alpha)*R^2/zeta^2
      // exp(i*alpha) = ca + i*sa
      // 1/zeta^2 = ((dx^2-dy^2) - i*2*dx*dy) / r2^2
      const inv_z2_re = (dx * dx - dy * dy) / (r2e * r2e);
      const inv_z2_im = (-2 * dx * dy) / (r2e * r2e);
      // (ca + i*sa)*(inv_z2_re + i*inv_z2_im) = (ca*inv_z2_re - sa*inv_z2_im) + i*(sa*inv_z2_re + ca*inv_z2_im)
      const t2_re = U_inf * R2 * (ca * inv_z2_re - sa * inv_z2_im);
      const t2_im = U_inf * R2 * (sa * inv_z2_re + ca * inv_z2_im);

      // i*Gamma/(2*pi*zeta) = i*Gamma/(2*pi) * (dx - i*dy)/r2
      //                     = Gamma/(2*pi*r2) * (dy + i*dx)
      const t3_re = (Gamma * dy) / (2 * Math.PI * r2e);
      const t3_im = (Gamma * dx) / (2 * Math.PI * r2e);

      // dw/dz = term1 - term2 + term3
      // velocity: vx = Re(dw/dz), vy = -Im(dw/dz) [conjugate for physical velocity]
      const dwdz_re = term1_re - t2_re + t3_re;
      const dwdz_im = term1_im - t2_im + t3_im;

      return [dwdz_re, -dwdz_im];
    };

    // Joukowski transform: w = z + c^2/z
    const joukowski = (x: number, y: number): [number, number] => {
      const r2 = x * x + y * y;
      if (r2 < 1e-10) return [x, y];
      const c2 = c * c;
      return [x + (c2 * x) / r2, y - (c2 * y) / r2];
    };

    // ========== LEFT CANVAS (z-plane) ==========
    ctxL.fillStyle = '#0f172a';
    ctxL.fillRect(0, 0, CW, CH);

    const cxL = CW / 2;
    const cyL = CH / 2;

    // Draw axes
    ctxL.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctxL.lineWidth = 0.5;
    ctxL.beginPath();
    ctxL.moveTo(0, cyL);
    ctxL.lineTo(CW, cyL);
    ctxL.moveTo(cxL, 0);
    ctxL.lineTo(cxL, CH);
    ctxL.stroke();

    // Streamlines in z-plane via RK4
    ctxL.strokeStyle = 'rgba(96, 165, 250, 0.4)';
    ctxL.lineWidth = 1;

    const numSeeds = 30;
    const dt = 1.2;
    const maxSteps = 350;

    for (let i = 0; i < numSeeds; i++) {
      // Seed from the left
      const sy = (CH * (i + 0.5)) / numSeeds;
      const sx = 0;

      ctxL.beginPath();
      ctxL.moveTo(sx, sy);

      let px = sx;
      let py = sy;

      for (let step = 0; step < maxSteps; step++) {
        const x = (px - cxL) / SCALE_Z;
        const y = (cyL - py) / SCALE_Z;

        const [vx, vy] = velocityAtZ(x, y);
        const s = Math.sqrt(vx * vx + vy * vy);
        if (s < 0.001) break;

        // Step in screen coordinates
        const dsx = (vx / s) * dt;
        const dsy = (-vy / s) * dt; // flip y

        // RK4 half-step
        const mx = (px + dsx * 0.5 - cxL) / SCALE_Z;
        const my = (cyL - (py + dsy * 0.5)) / SCALE_Z;
        const [vmx, vmy] = velocityAtZ(mx, my);
        const sm = Math.sqrt(vmx * vmx + vmy * vmy);
        if (sm < 0.001) break;

        px += (vmx / sm) * dt;
        py += -((vmy / sm) * dt);

        // Check if inside cylinder
        const ddx = (px - cxL) / SCALE_Z - a;
        const ddy = (cyL - py) / SCALE_Z - b;
        if (ddx * ddx + ddy * ddy < R * R * 0.92) break;

        if (px < -10 || px > CW + 10 || py < -10 || py > CH + 10) break;

        ctxL.lineTo(px, py);
      }
      ctxL.stroke();
    }

    // Draw circle (cylinder in z-plane)
    ctxL.strokeStyle = '#94a3b8';
    ctxL.lineWidth = 2;
    ctxL.fillStyle = 'rgba(51, 65, 85, 0.5)';
    ctxL.beginPath();
    ctxL.arc(cxL + a * SCALE_Z, cyL - b * SCALE_Z, R * SCALE_Z, 0, Math.PI * 2);
    ctxL.fill();
    ctxL.stroke();

    // Draw the mapping point c on real axis
    ctxL.fillStyle = '#f97316';
    ctxL.beginPath();
    ctxL.arc(cxL + c * SCALE_Z, cyL, 4, 0, Math.PI * 2);
    ctxL.fill();

    // Label
    ctxL.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctxL.font = 'bold 11px monospace';
    ctxL.textAlign = 'center';
    ctxL.fillText('z-plane (circle)', CW / 2, 20);

    // ========== RIGHT CANVAS (w-plane) ==========
    ctxR.fillStyle = '#0f172a';
    ctxR.fillRect(0, 0, CW, CH);

    const cxR = CW / 2;
    const cyR = CH / 2;

    // Draw axes
    ctxR.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctxR.lineWidth = 0.5;
    ctxR.beginPath();
    ctxR.moveTo(0, cyR);
    ctxR.lineTo(CW, cyR);
    ctxR.moveTo(cxR, 0);
    ctxR.lineTo(cxR, CH);
    ctxR.stroke();

    // Streamlines in w-plane: trace in z-plane, then transform each point
    ctxR.strokeStyle = 'rgba(96, 165, 250, 0.4)';
    ctxR.lineWidth = 1;

    for (let i = 0; i < numSeeds; i++) {
      const sy = (CH * (i + 0.5)) / numSeeds;
      let px_z = 0;
      let py_z = sy;

      // Transform start point
      const x0 = (px_z - cxL) / SCALE_Z;
      const y0 = (cyL - py_z) / SCALE_Z;
      const [wx0, wy0] = joukowski(x0, y0);

      ctxR.beginPath();
      ctxR.moveTo(cxR + wx0 * SCALE_W, cyR - wy0 * SCALE_W);

      let prevWx = wx0;
      let prevWy = wy0;

      for (let step = 0; step < maxSteps; step++) {
        const x = (px_z - cxL) / SCALE_Z;
        const y = (cyL - py_z) / SCALE_Z;

        const [vx, vy] = velocityAtZ(x, y);
        const s = Math.sqrt(vx * vx + vy * vy);
        if (s < 0.001) break;

        const mx = (px_z + (vx / s) * dt * 0.5 - cxL) / SCALE_Z;
        const my = (cyL - (py_z + (-vy / s) * dt * 0.5)) / SCALE_Z;
        const [vmx, vmy] = velocityAtZ(mx, my);
        const sm = Math.sqrt(vmx * vmx + vmy * vmy);
        if (sm < 0.001) break;

        px_z += (vmx / sm) * dt;
        py_z += -((vmy / sm) * dt);

        // Check inside cylinder
        const ddx = (px_z - cxL) / SCALE_Z - a;
        const ddy = (cyL - py_z) / SCALE_Z - b;
        if (ddx * ddx + ddy * ddy < R * R * 0.92) break;

        if (px_z < -10 || px_z > CW + 10 || py_z < -10 || py_z > CH + 10) break;

        // Transform to w-plane
        const xz = (px_z - cxL) / SCALE_Z;
        const yz = (cyL - py_z) / SCALE_Z;
        const [wx, wy] = joukowski(xz, yz);

        // Skip if jump is too large (artifact)
        const jumpDist = Math.sqrt((wx - prevWx) ** 2 + (wy - prevWy) ** 2);
        if (jumpDist > 0.5) {
          ctxR.stroke();
          ctxR.beginPath();
          ctxR.moveTo(cxR + wx * SCALE_W, cyR - wy * SCALE_W);
        } else {
          ctxR.lineTo(cxR + wx * SCALE_W, cyR - wy * SCALE_W);
        }
        prevWx = wx;
        prevWy = wy;
      }
      ctxR.stroke();
    }

    // Draw airfoil shape (transform the circle)
    ctxR.strokeStyle = '#94a3b8';
    ctxR.lineWidth = 2;
    ctxR.fillStyle = 'rgba(51, 65, 85, 0.5)';
    ctxR.beginPath();
    const airfoilPoints = 300;
    for (let i = 0; i <= airfoilPoints; i++) {
      const theta = (2 * Math.PI * i) / airfoilPoints;
      const zx = a + R * Math.cos(theta);
      const zy = b + R * Math.sin(theta);
      const [wx, wy] = joukowski(zx, zy);
      const screenX = cxR + wx * SCALE_W;
      const screenY = cyR - wy * SCALE_W;
      if (i === 0) {
        ctxR.moveTo(screenX, screenY);
      } else {
        ctxR.lineTo(screenX, screenY);
      }
    }
    ctxR.closePath();
    ctxR.fill();
    ctxR.stroke();

    // Label
    ctxR.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctxR.font = 'bold 11px monospace';
    ctxR.textAlign = 'center';
    ctxR.fillText('w-plane (airfoil)', CW / 2, 20);

    // --- Lift coefficient display ---
    ctxR.fillStyle = 'rgba(0,0,0,0.6)';
    ctxR.fillRect(CW - 110, CH - 40, 100, 30);
    ctxR.strokeStyle = 'rgba(255,255,255,0.2)';
    ctxR.lineWidth = 1;
    ctxR.strokeRect(CW - 110, CH - 40, 100, 30);
    ctxR.fillStyle = '#60a5fa';
    ctxR.font = 'bold 12px monospace';
    ctxR.textAlign = 'center';
    ctxR.fillText(`CL = ${CL.toFixed(3)}`, CW - 60, CH - 20);
  }, [centerX, centerY, alpha, c]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="space-y-4">
      {/* Two canvases side by side */}
      <div className="flex flex-col sm:flex-row rounded-xl overflow-hidden border border-border bg-gray-900">
        <canvas
          ref={canvasLeftRef}
          width={CW}
          height={CH}
          className="w-full sm:w-1/2"
          style={{ maxWidth: CW }}
        />
        <div className="hidden sm:block w-px bg-gray-700" />
        <canvas
          ref={canvasRightRef}
          width={CW}
          height={CH}
          className="w-full sm:w-1/2"
          style={{ maxWidth: CW }}
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-card rounded-xl border border-border p-4">
        {/* Center X offset */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">
              Center X Offset
            </span>
            <span className="text-gray-500 font-mono">{centerX.toFixed(2)}</span>
          </div>
          <RangeInput
            min={-0.3}
            max={0.0}
            step={0.01}
            value={centerX}
            onChange={(e) => setCenterX(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-0.5">
            <span>Thick</span>
            <span>Thin</span>
          </div>
        </div>

        {/* Center Y offset */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">
              Center Y Offset
            </span>
            <span className="text-gray-500 font-mono">{centerY.toFixed(2)}</span>
          </div>
          <RangeInput
            min={-0.2}
            max={0.2}
            step={0.01}
            value={centerY}
            onChange={(e) => setCenterY(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-0.5">
            <span>Camber down</span>
            <span>Camber up</span>
          </div>
        </div>

        {/* Angle of attack */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">
              Angle of Attack
            </span>
            <span className="text-gray-500 font-mono">{alpha.toFixed(0)}&deg;</span>
          </div>
          <RangeInput
            min={0}
            max={15}
            step={0.5}
            value={alpha}
            onChange={(e) => setAlpha(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-0.5">
            <span>0&deg;</span>
            <span>15&deg;</span>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="text-xs text-muted-foreground space-y-1">
        <p>
          <strong>Joukowski transform:</strong> w = z + c&sup2;/z maps the circle
          in the z-plane to an airfoil shape in the w-plane.
        </p>
        <p>
          X offset controls thickness. Y offset controls camber.
          The Kutta condition sets circulation so the trailing edge stagnation
          point is at the cusp.
        </p>
      </div>
    </div>
  );
}
