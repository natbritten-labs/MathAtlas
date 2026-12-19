'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { STANDARD_MODEL_PARTICLES, formatMass } from '@/lib/particle-physics/particles';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { Particle } from '@/lib/particle-physics/types';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

/**
 * MassScaleComparison -- A horizontal logarithmic mass scale spanning
 * ~14 orders of magnitude from neutrinos (<1 eV) to the top quark (173 GeV).
 * Particles appear as coloured dots. Drag to pan, scroll/pinch to zoom.
 */

function getColor(p: Particle): string {
  if (p.type === 'quark') return PARTICLE_COLORS.quark;
  if (p.type === 'lepton') return PARTICLE_COLORS.lepton;
  if (p.type === 'gauge_boson') return PARTICLE_COLORS.gaugeBoson;
  if (p.type === 'scalar_boson') return PARTICLE_COLORS.higgs;
  return '#9ca3af';
}

// Safe log10: neutrinos have mass=0, place them at a very low position
function safeLog(mass: number): number {
  if (mass <= 0) return -4; // represent ~0.0001 eV range for massless/neutrino
  return Math.log10(mass);
}

// All non-zero mass particles + zero-mass particles
const PARTICLES_WITH_POS = STANDARD_MODEL_PARTICLES.map((p) => ({
  ...p,
  logMass: safeLog(p.mass),
}));

// Range: from -4 (sub-eV) to ~2.25 (top quark 173 GeV)
const FULL_MIN = -4.5;
const FULL_MAX = 2.5;

export function MassScaleComparison() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const WIDTH = 700;
  const HEIGHT = 320;
  const AXIS_Y = 180;
  const DOT_R = 10;

  // View range (log10 GeV)
  const [viewMin, setViewMin] = useState(FULL_MIN);
  const [viewMax, setViewMax] = useState(FULL_MAX);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, vMin: FULL_MIN, vMax: FULL_MAX });

  const MARGIN_L = 40;
  const MARGIN_R = 30;
  const PLOT_W = WIDTH - MARGIN_L - MARGIN_R;

  // Map logMass to x
  const toX = useCallback(
    (logM: number) => MARGIN_L + ((logM - viewMin) / (viewMax - viewMin)) * PLOT_W,
    [viewMin, viewMax],
  );

  // Map x to logMass
  const toLogM = useCallback(
    (x: number) => viewMin + ((x - MARGIN_L) / PLOT_W) * (viewMax - viewMin),
    [viewMin, viewMax],
  );

  // Stagger y-positions to avoid overlap
  const getStaggerY = useCallback(
    (idx: number) => {
      // Group particles that are close in logMass, stagger vertically
      const baseY = AXIS_Y;
      // Alternate above and below axis, with more spread for crowded areas
      const offsets = [-45, 45, -80, 80, -115, 115, -30, 30, -65, 65, -100, 100, -20, 20, -55, 55, -90];
      return baseY + (offsets[idx % offsets.length] || 0);
    },
    [],
  );

  // Sort particles by logMass for consistent stagger assignment
  const sortedParticles = [...PARTICLES_WITH_POS].sort((a, b) => a.logMass - b.logMass);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const mx = (e.clientX - rect.left) * sx;
      setDragging(true);
      dragStartRef.current = { x: mx, vMin: viewMin, vMax: viewMax };
    },
    [viewMin, viewMax],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;

      if (dragging) {
        const dx = mx - dragStartRef.current.x;
        const range = dragStartRef.current.vMax - dragStartRef.current.vMin;
        const shift = -(dx / PLOT_W) * range;
        let newMin = dragStartRef.current.vMin + shift;
        let newMax = dragStartRef.current.vMax + shift;
        // Clamp
        if (newMin < FULL_MIN - 1) { newMin = FULL_MIN - 1; newMax = newMin + range; }
        if (newMax > FULL_MAX + 1) { newMax = FULL_MAX + 1; newMin = newMax - range; }
        setViewMin(newMin);
        setViewMax(newMax);
      }

      // Hover detection
      let found: string | null = null;
      for (let i = 0; i < sortedParticles.length; i++) {
        const p = sortedParticles[i];
        const px = toX(p.logMass);
        const py = getStaggerY(i);
        const dx = mx - px;
        const dy = my - py;
        if (dx * dx + dy * dy < (DOT_R + 4) * (DOT_R + 4)) {
          found = p.id;
          break;
        }
      }
      setHoveredId(found);
    },
    [dragging, toX, getStaggerY, sortedParticles],
  );

  useTouchAsMouse(canvasRef, { sideways: true });

  const handleMouseUp = useCallback(() => setDragging(false), []);

  useWheelZoom(canvasRef, ({ factor, x }) => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.clientWidth) return false;
    const mx = x * (WIDTH / canvas.clientWidth);
    const anchorLog = toLogM(mx);

    const range = viewMax - viewMin;
    const newRange = Math.max(0.5, Math.min(FULL_MAX - FULL_MIN + 2, range / factor));
    // At either limit, let the page scroll instead.
    if (Math.abs(newRange - range) < 1e-9) return false;

    const ratio = (anchorLog - viewMin) / range;
    let newMin = anchorLog - ratio * newRange;
    let newMax = anchorLog + (1 - ratio) * newRange;

    if (newMin < FULL_MIN - 1) newMin = FULL_MIN - 1;
    if (newMax > FULL_MAX + 1) newMax = FULL_MAX + 1;

    setViewMin(newMin);
    setViewMax(newMax);
    return true;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // --- Logarithmic axis ---
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(MARGIN_L, AXIS_Y);
      ctx.lineTo(WIDTH - MARGIN_R, AXIS_Y);
      ctx.stroke();

      // Tick marks: every integer power of 10
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = '10px monospace';

      for (let pow = Math.ceil(viewMin); pow <= Math.floor(viewMax); pow++) {
        const x = toX(pow);
        if (x < MARGIN_L - 5 || x > WIDTH - MARGIN_R + 5) continue;

        // Major tick
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.moveTo(x, AXIS_Y - 6);
        ctx.lineTo(x, AXIS_Y + 6);
        ctx.stroke();

        // Grid line (faint)
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.beginPath();
        ctx.moveTo(x, 20);
        ctx.lineTo(x, HEIGHT - 30);
        ctx.stroke();

        // Label
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        let label: string;
        if (pow < -3) label = `10^${pow} GeV`;
        else if (pow < 0) label = `${(Math.pow(10, pow) * 1000).toFixed(Math.max(0, -pow - 1))} MeV`;
        else label = `${Math.pow(10, pow)} GeV`;
        fillMathText(ctx, label, x, AXIS_Y + 10);
      }

      // Axis title
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Mass (log scale)', WIDTH / 2, HEIGHT - 10);

      // --- Draw particles ---
      for (let i = 0; i < sortedParticles.length; i++) {
        const p = sortedParticles[i];
        const px = toX(p.logMass);
        const py = getStaggerY(i);
        const isHovered = hoveredId === p.id;
        const color = getColor(p);

        // Skip if off-screen
        if (px < MARGIN_L - 20 || px > WIDTH - MARGIN_R + 20) continue;

        // Connector line to axis
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, AXIS_Y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Glow
        const glowSize = isHovered ? DOT_R * 2.5 : DOT_R * 1.8;
        const glowAlpha = isHovered ? 0.5 : 0.2 + 0.05 * Math.sin(time * 1.8 + i);
        const glow = ctx.createRadialGradient(px, py, 0, px, py, glowSize);
        glow.addColorStop(0, color + Math.round(glowAlpha * 255).toString(16).padStart(2, '0'));
        glow.addColorStop(1, color + '00');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, glowSize, 0, Math.PI * 2);
        ctx.fill();

        // Dot
        const dotGrad = ctx.createRadialGradient(px - DOT_R * 0.25, py - DOT_R * 0.25, DOT_R * 0.05, px, py, DOT_R);
        dotGrad.addColorStop(0, '#fff');
        dotGrad.addColorStop(0.35, color);
        dotGrad.addColorStop(1, '#222');
        ctx.fillStyle = dotGrad;
        ctx.beginPath();
        ctx.arc(px, py, DOT_R, 0, Math.PI * 2);
        ctx.fill();

        // Symbol inside
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 9px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fillMathText(ctx, p.symbol, px, py + 1);
        ctx.textBaseline = 'alphabetic';

        // Hover tooltip
        if (isHovered) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, DOT_R + 4, 0, Math.PI * 2);
          ctx.stroke();

          // Tooltip
          const tooltipW = 140;
          const tooltipH = 42;
          let tx = px - tooltipW / 2;
          const ty = py < AXIS_Y ? py - DOT_R - tooltipH - 6 : py + DOT_R + 6;
          if (tx < 4) tx = 4;
          if (tx + tooltipW > WIDTH - 4) tx = WIDTH - tooltipW - 4;

          ctx.fillStyle = 'rgba(10,10,26,0.92)';
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(tx, ty, tooltipW, tooltipH, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fff';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'left';
          fillMathText(ctx, p.name, tx + 8, ty + 16);
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.font = '11px monospace';
          fillMathText(ctx, formatMass(p.mass), tx + 8, ty + 33);
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [viewMin, viewMax, hoveredId, toX, getStaggerY, sortedParticles]);

  const resetZoom = useCallback(() => {
    setViewMin(FULL_MIN);
    setViewMax(FULL_MAX);
  }, []);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          handleMouseUp();
          setHoveredId(null);
        }}
      />
      <div className="p-3 flex items-center justify-between text-sm">
        <span className="text-gray-400">Drag to pan, scroll to zoom</span>
        <div className="flex gap-2">
          <ActionButton
            onClick={() => {
              const mid = (viewMin + viewMax) / 2;
              const half = (viewMax - viewMin) / 2;
              setViewMin(mid - half * 0.7);
              setViewMax(mid + half * 0.7);
            }}
          >
            Zoom In
          </ActionButton>
          <ActionButton
            onClick={() => {
              const mid = (viewMin + viewMax) / 2;
              const half = (viewMax - viewMin) / 2;
              const newHalf = Math.min((FULL_MAX - FULL_MIN + 2) / 2, half * 1.4);
              setViewMin(mid - newHalf);
              setViewMax(mid + newHalf);
            }}
          >
            Zoom Out
          </ActionButton>
          <ActionButton onClick={resetZoom}>
            Reset
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
