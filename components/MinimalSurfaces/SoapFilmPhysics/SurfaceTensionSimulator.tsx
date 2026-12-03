'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Molecule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isSurface: boolean;
}

export function SurfaceTensionSimulator({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const moleculesRef = useRef<Molecule[]>([]);

  const [tension, setTension] = useState(0.5);
  const [isRunning, setIsRunning] = useState(true);

  const tensionRef = useRef(tension);
  const isRunningRef = useRef(isRunning);

  useEffect(() => { tensionRef.current = tension; }, [tension]);
  useEffect(() => { isRunningRef.current = isRunning; }, [isRunning]);

  const initMolecules = useCallback(() => {
    const molecules: Molecule[] = [];
    const filmTop = 120;
    const filmBottom = 280;
    const filmLeft = 100;
    const filmRight = 500;

    // Interior molecules
    for (let i = 0; i < 60; i++) {
      molecules.push({
        x: filmLeft + Math.random() * (filmRight - filmLeft),
        y: filmTop + 30 + Math.random() * (filmBottom - filmTop - 60),
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        isSurface: false,
      });
    }

    // Top surface molecules
    for (let i = 0; i < 20; i++) {
      molecules.push({
        x: filmLeft + (i / 19) * (filmRight - filmLeft),
        y: filmTop + Math.random() * 15,
        vx: (Math.random() - 0.5) * 0.2,
        vy: 0,
        isSurface: true,
      });
    }

    // Bottom surface molecules
    for (let i = 0; i < 20; i++) {
      molecules.push({
        x: filmLeft + (i / 19) * (filmRight - filmLeft),
        y: filmBottom - Math.random() * 15,
        vx: (Math.random() - 0.5) * 0.2,
        vy: 0,
        isSurface: true,
      });
    }

    moleculesRef.current = molecules;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    initMolecules();

    const filmTop = 120;
    const filmBottom = 280;
    const filmLeft = 100;
    const filmRight = 500;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, w, h);

      // Wire frame (boundaries)
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(filmLeft - 5, filmTop - 20);
      ctx.lineTo(filmLeft - 5, filmBottom + 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(filmRight + 5, filmTop - 20);
      ctx.lineTo(filmRight + 5, filmBottom + 20);
      ctx.stroke();

      // Film region (translucent)
      const gamma = tensionRef.current;
      const contractedTop = filmTop + (1 - gamma) * 20;
      const contractedBottom = filmBottom - (1 - gamma) * 20;

      ctx.fillStyle = `rgba(34, 211, 238, ${0.05 + gamma * 0.08})`;
      ctx.fillRect(filmLeft, contractedTop, filmRight - filmLeft, contractedBottom - contractedTop);

      // Surface tension arrows on top surface
      const arrowLen = 15 + gamma * 25;
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const x = filmLeft + 40 + i * 90;
        const y = contractedTop;

        // Left arrow
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - arrowLen, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - arrowLen, y);
        ctx.lineTo(x - arrowLen + 6, y - 4);
        ctx.moveTo(x - arrowLen, y);
        ctx.lineTo(x - arrowLen + 6, y + 4);
        ctx.stroke();

        // Right arrow
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + arrowLen, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + arrowLen, y);
        ctx.lineTo(x + arrowLen - 6, y - 4);
        ctx.moveTo(x + arrowLen, y);
        ctx.lineTo(x + arrowLen - 6, y + 4);
        ctx.stroke();
      }

      // Molecules
      const molecules = moleculesRef.current;
      if (isRunningRef.current) {
        for (const m of molecules) {
          if (m.isSurface) {
            // Surface molecules: pulled inward by tension
            m.vy += (m.y < (filmTop + filmBottom) / 2 ? 1 : -1) * gamma * 0.02;
            m.vy *= 0.98;
            m.x += m.vx;
            m.y += m.vy;
            // Keep on surface
            if (m.y < filmTop) { m.y = filmTop; m.vy = 0; }
            if (m.y > filmBottom) { m.y = filmBottom; m.vy = 0; }
          } else {
            // Interior: brownian motion
            m.vx += (Math.random() - 0.5) * 0.1;
            m.vy += (Math.random() - 0.5) * 0.1;
            m.vx *= 0.95;
            m.vy *= 0.95;
            m.x += m.vx;
            m.y += m.vy;
            // Boundaries
            if (m.x < filmLeft + 5) { m.x = filmLeft + 5; m.vx = Math.abs(m.vx); }
            if (m.x > filmRight - 5) { m.x = filmRight - 5; m.vx = -Math.abs(m.vx); }
            if (m.y < contractedTop + 10) { m.y = contractedTop + 10; m.vy = Math.abs(m.vy); }
            if (m.y > contractedBottom - 10) { m.y = contractedBottom - 10; m.vy = -Math.abs(m.vy); }
          }

          // Draw molecule
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.isSurface ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fillStyle = m.isSurface ? '#22d3ee' : '#38bdf8';
          ctx.globalAlpha = m.isSurface ? 1.0 : 0.5;
          ctx.fill();
          ctx.globalAlpha = 1.0;

          // Force arrows on surface molecules
          if (m.isSurface) {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 1;
            // Net inward force arrow
            const forceDir = m.y < (filmTop + filmBottom) / 2 ? 1 : -1;
            const forceLen = gamma * 12;
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(m.x, m.y + forceDir * forceLen);
            ctx.stroke();
          }
        }
      } else {
        // Still draw molecules when paused
        for (const m of molecules) {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.isSurface ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fillStyle = m.isSurface ? '#22d3ee' : '#38bdf8';
          ctx.globalAlpha = m.isSurface ? 1.0 : 0.5;
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }
      }

      // Labels
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText(`γ = ${tension.toFixed(2)} N/m`, 20, 30);

      ctx.fillStyle = '#f97316';
      ctx.fillText('← surface tension →', filmLeft + 140, contractedTop - 15);

      // Legend
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(20, h - 40, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Surface molecule', 32, h - 36);

      ctx.fillStyle = '#38bdf8';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(20, h - 20, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Interior molecule', 32, h - 16);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, [initMolecules, tension]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Surface Tension (γ): {tension.toFixed(2)} N/m
          </label>
          <RangeInput
            min={0.05}
            max={1.0}
            step={0.05}
            value={tension}
            onChange={(e) => setTension(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <ToggleButton
          pressed={isRunning}
          onPressedChange={() => setIsRunning(!isRunning)}
          size="default"
        >
          {isRunning ? 'Pause' : 'Play'}
        </ToggleButton>
      </div>

      <canvas
        ref={canvasRef}
        width={600}
        height={400}
        className="w-full rounded-lg border border-border"
      />
    </div>
  );
}
