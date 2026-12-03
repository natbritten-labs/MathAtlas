'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface BloodCell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

const CW = 700;
const CH = 350;
const CELL_COUNT = 150;

// Vessel geometry
const VESSEL_Y_CENTER = CH / 2;
const VESSEL_HALF_HEIGHT = 80;
const VESSEL_LEFT = 30;
const VESSEL_RIGHT = CW - 30;

/**
 * BioFluidDynamics -- blood flow through a stenosed vessel.
 *
 * Demonstrates continuity (A1*v1 = A2*v2), Bernoulli pressure drop,
 * and post-stenosis turbulence. Red blood cells are colored by speed.
 */
export function BioFluidDynamics() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const cellsRef = useRef<BloodCell[]>([]);

  const [stenosisPct, setStenosisPct] = useState(50);

  // ---------- vessel wall geometry ----------

  const stenosisCenter = CW * 0.45;
  const stenosisWidth = 100;

  /**
   * Get the half-height of the vessel at a given x-position.
   * The stenosis narrows the vessel symmetrically.
   */
  const getVesselHalfHeight = useCallback(
    (x: number): number => {
      const fraction = stenosisPct / 100;
      const narrowing = VESSEL_HALF_HEIGHT * fraction;
      const minHalf = VESSEL_HALF_HEIGHT - narrowing;

      // Smooth bell-shaped constriction using cosine
      const dx = x - stenosisCenter;
      const halfW = stenosisWidth / 2;
      if (Math.abs(dx) > halfW * 2) return VESSEL_HALF_HEIGHT;

      const t = Math.max(0, 1 - (dx / (halfW * 1.5)) ** 2);
      return VESSEL_HALF_HEIGHT - (VESSEL_HALF_HEIGHT - minHalf) * t;
    },
    [stenosisPct, stenosisCenter]
  );

  /**
   * Get the flow velocity at position (x, y) based on continuity.
   * v * A = const, so v is inversely proportional to local cross-section.
   */
  const getFlowVelocity = useCallback(
    (x: number, y: number): [number, number] => {
      const baseSpeed = 1.8;
      const localHalf = getVesselHalfHeight(x);
      const ratio = VESSEL_HALF_HEIGHT / Math.max(localHalf, 5);
      const speed = baseSpeed * ratio;

      // Parabolic profile: faster at center, zero at walls
      const distFromCenter = Math.abs(y - VESSEL_Y_CENTER);
      const normalizedDist = distFromCenter / Math.max(localHalf, 5);
      const profileFactor = Math.max(0, 1 - normalizedDist * normalizedDist);

      // Post-stenosis turbulence
      let turbVx = 0;
      let turbVy = 0;
      const dx = x - stenosisCenter;
      if (dx > stenosisWidth * 0.3 && dx < stenosisWidth * 3) {
        const turbStrength =
          (stenosisPct / 100) *
          0.8 *
          Math.exp(-dx / (stenosisWidth * 1.5));
        turbVx = (Math.random() - 0.5) * speed * turbStrength;
        turbVy = (Math.random() - 0.5) * speed * turbStrength * 1.5;
      }

      return [speed * profileFactor + turbVx, turbVy];
    },
    [getVesselHalfHeight, stenosisPct, stenosisCenter]
  );

  // ---------- particle init ----------

  const initCells = useCallback((): BloodCell[] => {
    const cells: BloodCell[] = [];
    for (let i = 0; i < CELL_COUNT; i++) {
      const x = VESSEL_LEFT + Math.random() * (VESSEL_RIGHT - VESSEL_LEFT);
      const localHalf = getVesselHalfHeight(x);
      const y =
        VESSEL_Y_CENTER + (Math.random() - 0.5) * 2 * (localHalf - 6);
      cells.push({
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 3 + Math.random() * 2,
      });
    }
    return cells;
  }, [getVesselHalfHeight]);

  const resetCells = useCallback(() => {
    cellsRef.current = initCells();
  }, [initCells]);

  useEffect(() => {
    resetCells();
  }, [resetCells]);

  // ---------- color helpers ----------

  /** Color blood cells by speed: dark red = slow, bright red = fast */
  const cellColor = useCallback(
    (spd: number, maxSpd: number): string => {
      const t = Math.min(spd / Math.max(maxSpd, 0.5), 1);
      const r = Math.floor(120 + t * 135);
      const g = Math.floor(20 + t * 40);
      const b = Math.floor(20 + t * 20);
      return `rgb(${r},${g},${b})`;
    },
    []
  );

  // ---------- computed values for display ----------

  const getDisplayValues = useCallback(() => {
    const baseSpeed = 1.8;
    const hBefore = VESSEL_HALF_HEIGHT;
    const hAt = getVesselHalfHeight(stenosisCenter);
    const hAfter = VESSEL_HALF_HEIGHT;

    const vBefore = baseSpeed;
    const vAt = baseSpeed * (hBefore / Math.max(hAt, 5));
    const vAfter = baseSpeed * 0.95; // Slight recovery loss

    // Wall shear stress proportional to v/h
    const wssBefore = vBefore / hBefore;
    const wssAt = vAt / Math.max(hAt, 5);
    const wssAfter = vAfter / hAfter;

    // Pressure: Bernoulli P + 0.5*rho*v^2 = const (arbitrary units)
    const pBefore = 120;
    const pAt = Math.max(pBefore - 0.5 * (vAt * vAt - vBefore * vBefore) * 8, 0);
    const pAfter = pBefore - (pBefore - pAt) * 0.15; // Pressure recovery (partial)

    return {
      vBefore: vBefore.toFixed(1),
      vAt: vAt.toFixed(1),
      vAfter: vAfter.toFixed(1),
      wssBefore: (wssBefore * 100).toFixed(1),
      wssAt: (wssAt * 100).toFixed(1),
      wssAfter: (wssAfter * 100).toFixed(1),
      pBefore: pBefore.toFixed(0),
      pAt: pAt.toFixed(0),
      pAfter: pAfter.toFixed(0),
    };
  }, [getVesselHalfHeight, stenosisCenter]);

  // ---------- draw ----------

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CW, CH);

    // Draw vessel walls
    ctx.beginPath();
    ctx.moveTo(VESSEL_LEFT, VESSEL_Y_CENTER - VESSEL_HALF_HEIGHT);
    for (let x = VESSEL_LEFT; x <= VESSEL_RIGHT; x += 2) {
      const h = getVesselHalfHeight(x);
      ctx.lineTo(x, VESSEL_Y_CENTER - h);
    }
    ctx.lineTo(VESSEL_RIGHT, VESSEL_Y_CENTER - VESSEL_HALF_HEIGHT);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(VESSEL_LEFT, VESSEL_Y_CENTER + VESSEL_HALF_HEIGHT);
    for (let x = VESSEL_LEFT; x <= VESSEL_RIGHT; x += 2) {
      const h = getVesselHalfHeight(x);
      ctx.lineTo(x, VESSEL_Y_CENTER + h);
    }
    ctx.lineTo(VESSEL_RIGHT, VESSEL_Y_CENTER + VESSEL_HALF_HEIGHT);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Fill vessel interior with a dark red tint
    ctx.beginPath();
    ctx.moveTo(VESSEL_LEFT, VESSEL_Y_CENTER - VESSEL_HALF_HEIGHT);
    for (let x = VESSEL_LEFT; x <= VESSEL_RIGHT; x += 2) {
      const h = getVesselHalfHeight(x);
      ctx.lineTo(x, VESSEL_Y_CENTER - h);
    }
    for (let x = VESSEL_RIGHT; x >= VESSEL_LEFT; x -= 2) {
      const h = getVesselHalfHeight(x);
      ctx.lineTo(x, VESSEL_Y_CENTER + h);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(127, 29, 29, 0.15)';
    ctx.fill();

    // Draw velocity profile lines at 3 cross-sections
    const sections = [
      { x: stenosisCenter - stenosisWidth * 1.5, label: 'Before' },
      { x: stenosisCenter, label: 'At stenosis' },
      { x: stenosisCenter + stenosisWidth * 1.5, label: 'After' },
    ];

    for (const sec of sections) {
      const localHalf = getVesselHalfHeight(sec.x);
      const topY = VESSEL_Y_CENTER - localHalf;
      const botY = VESSEL_Y_CENTER + localHalf;

      // Dashed vertical line marking the cross-section
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sec.x, topY);
      ctx.lineTo(sec.x, botY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Velocity profile curve
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let fy = topY; fy <= botY; fy += 2) {
        const [vx] = getFlowVelocity(sec.x, fy);
        const px = sec.x + vx * 8;
        if (fy === topY) ctx.moveTo(px, fy);
        else ctx.lineTo(px, fy);
      }
      ctx.stroke();

      // Label
      ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(sec.label, sec.x, botY + 16);
    }

    // Update and draw blood cells
    const maxSpd = 1.8 * (VESSEL_HALF_HEIGHT / Math.max(getVesselHalfHeight(stenosisCenter), 5));

    for (const cell of cellsRef.current) {
      const [vx, vy] = getFlowVelocity(cell.x, cell.y);
      cell.vx = vx;
      cell.vy = vy;
      cell.x += vx * 0.8;
      cell.y += vy * 0.8;

      // Keep inside vessel
      const localHalf = getVesselHalfHeight(cell.x);
      const margin = cell.radius + 2;
      if (cell.y < VESSEL_Y_CENTER - localHalf + margin) {
        cell.y = VESSEL_Y_CENTER - localHalf + margin;
        cell.vy = Math.abs(cell.vy) * 0.3;
      }
      if (cell.y > VESSEL_Y_CENTER + localHalf - margin) {
        cell.y = VESSEL_Y_CENTER + localHalf - margin;
        cell.vy = -Math.abs(cell.vy) * 0.3;
      }

      // Recycle at right edge
      if (cell.x > VESSEL_RIGHT + 5) {
        cell.x = VESSEL_LEFT;
        const h = getVesselHalfHeight(VESSEL_LEFT);
        cell.y =
          VESSEL_Y_CENTER + (Math.random() - 0.5) * 2 * (h - margin);
      }
      if (cell.x < VESSEL_LEFT - 5) {
        cell.x = VESSEL_LEFT;
      }

      const spd = Math.sqrt(cell.vx * cell.vx + cell.vy * cell.vy);
      ctx.fillStyle = cellColor(spd, maxSpd);
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, cell.radius, 0, Math.PI * 2);
      ctx.fill();

      // Small highlight on cell to give slight 3D effect
      ctx.fillStyle = 'rgba(255,200,200,0.15)';
      ctx.beginPath();
      ctx.arc(
        cell.x - cell.radius * 0.3,
        cell.y - cell.radius * 0.3,
        cell.radius * 0.4,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Stenosis percentage label on canvas
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CW - 150, 8, 142, 26);
    ctx.fillStyle = '#f87171';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Stenosis: ${stenosisPct}%`, CW - 142, 26);

    animRef.current = requestAnimationFrame(draw);
  }, [
    stenosisPct,
    getVesselHalfHeight,
    getFlowVelocity,
    cellColor,
    stenosisCenter,
  ]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  // Re-init cells when stenosis changes significantly
  useEffect(() => {
    resetCells();
  }, [stenosisPct, resetCells]);

  const displayValues = getDisplayValues();

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-border bg-gray-900">
        <canvas
          ref={canvasRef}
          width={CW}
          height={CH}
          className="w-full"
          style={{ aspectRatio: `${CW}/${CH}` }}
        />
        <div className="absolute top-3 left-3 px-2 py-1 bg-black/50 rounded text-xs text-white/70 pointer-events-none">
          Cell color: dark red = slow &middot; bright red = fast &nbsp;|&nbsp;
          Yellow curves = velocity profile
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end bg-card rounded-xl border border-border p-4">
        <div className="flex-1 min-w-[220px]">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">
              Stenosis %
            </span>
            <span className="text-gray-500 font-mono">{stenosisPct}%</span>
          </div>
          <RangeInput
            min={0}
            max={90}
            step={1}
            value={stenosisPct}
            onChange={(e) => setStenosisPct(parseInt(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
            <span>Normal (0%)</span>
            <span>Severe (90%)</span>
          </div>
        </div>

        <ActionButton onClick={resetCells} size="default" className="gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>
      </div>

      {/* Data panels */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Velocity */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Flow Velocity (relative)
          </h4>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-foreground/80">
              <span>Before</span>
              <span className="font-mono">{displayValues.vBefore}</span>
            </div>
            <div className="flex justify-between text-foreground/80">
              <span>At stenosis</span>
              <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                {displayValues.vAt}
              </span>
            </div>
            <div className="flex justify-between text-foreground/80">
              <span>After</span>
              <span className="font-mono">{displayValues.vAfter}</span>
            </div>
          </div>
        </div>

        {/* Wall Shear Stress */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Wall Shear Stress (a.u.)
          </h4>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-foreground/80">
              <span>Before</span>
              <span className="font-mono">{displayValues.wssBefore}</span>
            </div>
            <div className="flex justify-between text-foreground/80">
              <span>At stenosis</span>
              <span className="font-mono font-semibold text-red-600 dark:text-red-400">
                {displayValues.wssAt}
              </span>
            </div>
            <div className="flex justify-between text-foreground/80">
              <span>After</span>
              <span className="font-mono">{displayValues.wssAfter}</span>
            </div>
          </div>
        </div>

        {/* Pressure */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Pressure (mmHg)
          </h4>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-foreground/80">
              <span>Before</span>
              <span className="font-mono">{displayValues.pBefore}</span>
            </div>
            <div className="flex justify-between text-foreground/80">
              <span>At stenosis</span>
              <span className="font-mono font-semibold text-module">
                {displayValues.pAt}
              </span>
            </div>
            <div className="flex justify-between text-foreground/80">
              <span>After</span>
              <span className="font-mono">{displayValues.pAfter}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Medical context */}
      {stenosisPct >= 60 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-4 text-sm text-red-700 dark:text-red-300">
          <strong>Medical note:</strong> Stenosis above 60% significantly
          increases wall shear stress and turbulent energy dissipation. In
          real arteries, this promotes plaque rupture and thrombosis &mdash;
          the hallmarks of atherosclerotic cardiovascular disease.
        </div>
      )}
    </div>
  );
}
