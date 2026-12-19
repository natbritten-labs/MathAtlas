'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { fluxTubeEnergy, stringBreakingDistance } from '@/lib/particle-physics/qcd';
import { COLOR_CHARGE_COLORS } from '@/lib/particle-physics/constants';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 500;

const QUARK_R = 22;
const SIGMA = 1;          // string tension (GeV/fm)
const ALPHA_S = 0.3;
const QUARK_MASS = 0.6;   // GeV per new meson, which puts the break near lattice QCD's 1.2 fm
const BREAK_DIST = stringBreakingDistance(QUARK_MASS, SIGMA);

const FM_TO_PX = 260;
/** Starting separation: well short of the break, so there is a string to stretch. */
const START_FM = 0.5;
const START_PX = (START_FM * FM_TO_PX) / 2;

interface QuarkState {
  x: number;
  y: number;
  vx: number;
  color: string;
  label: string;
}

/**
 * ConfinementFluxTube -- Drag quarks apart to stretch the QCD flux tube.
 * Energy bar rises linearly with V(r) = sigma*r. When separation exceeds the
 * string-breaking distance the tube snaps, creating a new quark-antiquark pair,
 * leaving two mesons. Shows the linear potential V(r) overlaid.
 */
export function ConfinementFluxTube() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const dragRef = useRef<number | null>(null);

  const [broken, setBroken] = useState(false);

  const quarksRef = useRef<QuarkState[]>([
    { x: WIDTH / 2 - START_PX, y: HEIGHT / 2 - 30, vx: 0, color: COLOR_CHARGE_COLORS.red, label: 'q' },
    { x: WIDTH / 2 + START_PX, y: HEIGHT / 2 - 30, vx: 0, color: COLOR_CHARGE_COLORS['anti-red'], label: 'q\u0304' },
  ]);
  const brokenRef = useRef(false);
  const timeRef = useRef(0);

  const resetSim = useCallback(() => {
    quarksRef.current = [
      { x: WIDTH / 2 - START_PX, y: HEIGHT / 2 - 30, vx: 0, color: COLOR_CHARGE_COLORS.red, label: 'q' },
      { x: WIDTH / 2 + START_PX, y: HEIGHT / 2 - 30, vx: 0, color: COLOR_CHARGE_COLORS['anti-red'], label: 'q\u0304' },
    ];
    brokenRef.current = false;
    setBroken(false);
  }, []);

  const getCanvasCoords = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (WIDTH / rect.width),
      y: (e.clientY - rect.top) * (HEIGHT / rect.height),
    };
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (brokenRef.current) return;
    const { x, y } = getCanvasCoords(e);
    for (let i = 0; i < quarksRef.current.length; i++) {
      const q = quarksRef.current[i];
      if (Math.hypot(q.x - x, q.y - y) < QUARK_R + 8) {
        dragRef.current = i;
        return;
      }
    }
  }, [getCanvasCoords]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dragRef.current === null) return;
    const { x } = getCanvasCoords(e);
    const q = quarksRef.current[dragRef.current];
    if (q) q.x = Math.max(QUARK_R, Math.min(WIDTH - QUARK_R, x));
  }, [getCanvasCoords]);

  useTouchAsMouse(canvasRef, { held: () => dragRef.current !== null });

  const handleMouseUp = useCallback(() => { dragRef.current = null; }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const dt = 0.016;
      timeRef.current += dt;
      const t = timeRef.current;
      const quarks = quarksRef.current;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // --- Title ---
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('Confinement & Flux Tube', 16, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Drag quarks apart. The flux tube stores energy and eventually snaps!', 16, 48);

      // Compute separation
      const left = quarks[0];
      const right = quarks[1];
      const sepPx = Math.abs(right.x - left.x);
      const sepFm = sepPx / FM_TO_PX;

      // Check string breaking
      if (!brokenRef.current && sepFm > BREAK_DIST) {
        brokenRef.current = true;
        dragRef.current = null;
        setBroken(true);
        // Spawn new pair at midpoint
        const midX = (left.x + right.x) / 2;
        quarks.push(
          { x: midX - 15, y: left.y, vx: -1.5, color: COLOR_CHARGE_COLORS['anti-red'], label: 'q\u0304\u2032' },
          { x: midX + 15, y: right.y, vx: 1.5, color: COLOR_CHARGE_COLORS.red, label: 'q\u2032' },
        );
      }

      // Animate broken quarks drifting apart slightly
      if (brokenRef.current && quarks.length === 4) {
        quarks[2].x += quarks[2].vx;
        quarks[3].x += quarks[3].vx;
        // Spring between pair 0-2 and pair 3-1
        const springK = 0.02;
        const restDist = 40;
        // Pair 0 & 2
        const d02 = quarks[2].x - quarks[0].x;
        const f02 = springK * (Math.abs(d02) - restDist) * Math.sign(d02);
        quarks[0].x += f02;
        quarks[2].x -= f02;
        // Pair 3 & 1
        const d31 = quarks[1].x - quarks[3].x;
        const f31 = springK * (Math.abs(d31) - restDist) * Math.sign(d31);
        quarks[3].x += f31;
        quarks[1].x -= f31;
        // Dampen velocities
        quarks[2].vx *= 0.98;
        quarks[3].vx *= 0.98;
      }

      // --- Draw flux tube(s) ---
      const drawTube = (ax: number, ay: number, bx: number, color1: string, color2: string) => {
        const dist = Math.abs(bx - ax);
        const tubeH = Math.max(8, 20 - dist / 30);
        const grad = ctx.createLinearGradient(ax, 0, bx, 0);
        grad.addColorStop(0, color1 + 'aa');
        grad.addColorStop(0.5, '#ffffff44');
        grad.addColorStop(1, color2 + 'aa');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(Math.min(ax, bx), ay - tubeH / 2, Math.abs(bx - ax), tubeH, tubeH / 2);
        ctx.fill();

        // Energy ripples
        for (let i = 0; i < 6; i++) {
          const frac = (((t * 0.5 + i / 6) % 1));
          const rx = Math.min(ax, bx) + Math.abs(bx - ax) * frac;
          ctx.fillStyle = `rgba(255,255,255,${0.15 - frac * 0.1})`;
          ctx.beginPath();
          ctx.arc(rx, ay, tubeH / 3, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      if (!brokenRef.current) {
        drawTube(left.x, left.y, right.x, COLOR_CHARGE_COLORS.red, COLOR_CHARGE_COLORS['anti-red']);
      } else if (quarks.length === 4) {
        // Two separate mesons
        drawTube(quarks[0].x, quarks[0].y, quarks[2].x, quarks[0].color, quarks[2].color);
        drawTube(quarks[3].x, quarks[3].y, quarks[1].x, quarks[3].color, quarks[1].color);

        // Snap flash
        ctx.fillStyle = 'rgba(255,255,100,0.25)';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('STRING BROKE! New q-q\u0304 pair created', WIDTH / 2, left.y - 50);
      }

      // --- Draw quarks ---
      for (const q of quarks) {
        const glow = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, QUARK_R * 2);
        glow.addColorStop(0, q.color + '44');
        glow.addColorStop(1, q.color + '00');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(q.x, q.y, QUARK_R * 2, 0, Math.PI * 2);
        ctx.fill();

        const sphGrad = ctx.createRadialGradient(q.x - 5, q.y - 5, 2, q.x, q.y, QUARK_R);
        sphGrad.addColorStop(0, '#ffffff');
        sphGrad.addColorStop(0.3, q.color);
        sphGrad.addColorStop(1, '#111');
        ctx.fillStyle = sphGrad;
        ctx.beginPath();
        ctx.arc(q.x, q.y, QUARK_R, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(q.label, q.x, q.y);
      }

      // --- Energy bar ---
      const energy = brokenRef.current ? 0 : fluxTubeEnergy(sepFm, SIGMA, ALPHA_S);
      const maxEnergy = fluxTubeEnergy(BREAK_DIST, SIGMA, ALPHA_S);
      const energyFrac = Math.min(1, Math.max(0, energy / maxEnergy));

      const barX = 30;
      const barY = HEIGHT - 80;
      const barW = WIDTH - 60;
      const barH = 16;

      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 4);
      ctx.fill();

      const eGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      eGrad.addColorStop(0, '#22c55e');
      eGrad.addColorStop(0.5, '#f59e0b');
      eGrad.addColorStop(1, '#ef4444');
      ctx.fillStyle = eGrad;
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW * energyFrac, barH, 4);
      ctx.fill();

      // Break threshold marker
      const threshX = barX + barW * 1.0;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(threshX, barY - 4);
      ctx.lineTo(threshX, barY + barH + 4);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(`Energy: ${energy.toFixed(2)} GeV`, barX, barY - 6);
      ctx.textAlign = 'right';
      ctx.fillText(`Break at r = ${BREAK_DIST.toFixed(2)} fm`, barX + barW, barY - 6);

      // --- V(r) mini-plot ---
      const plotX = 30;
      const plotY = HEIGHT - 48;
      const plotW = WIDTH - 60;
      const plotH = 35;

      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(plotX, plotY, plotW, plotH);

      // Draw V(r) = sigma * r curve
      ctx.strokeStyle = '#f59e0b88';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let px = 0; px <= plotW; px++) {
        const r = (px / plotW) * (BREAK_DIST * 1.3);
        const v = fluxTubeEnergy(r, SIGMA, ALPHA_S);
        const vy = plotY + plotH - (Math.max(0, v) / maxEnergy) * plotH * 0.9;
        if (px === 0) ctx.moveTo(plotX + px, vy);
        else ctx.lineTo(plotX + px, vy);
      }
      ctx.stroke();

      // Current position indicator
      const curPx = Math.min(1, sepFm / (BREAK_DIST * 1.3)) * plotW;
      ctx.fillStyle = brokenRef.current ? '#ef4444' : '#22c55e';
      ctx.beginPath();
      ctx.arc(plotX + curPx, plotY + plotH - energyFrac * plotH * 0.9, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('V(r) = \u03C3r \u2212 4\u03B1\u209B\u0127c/3r', plotX + 4, plotY + 10);
      ctx.textAlign = 'right';
      ctx.fillText(`r = ${sepFm.toFixed(2)} fm`, plotX + plotW - 4, plotY + 10);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [broken]);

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
        onMouseLeave={handleMouseUp}
      />
      <div className="p-3 flex items-center gap-3">
        <ActionButton onClick={resetSim}>
          Reset
        </ActionButton>
        <div className="flex-1" />
        <span className="text-gray-500 text-xs">
          {broken ? 'String broken! Two mesons formed. Reset to try again.' : 'Drag quarks apart to stretch the flux tube'}
        </span>
      </div>
    </div>
  );
}
