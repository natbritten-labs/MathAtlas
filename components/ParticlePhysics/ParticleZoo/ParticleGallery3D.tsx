'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { STANDARD_MODEL_PARTICLES, formatMass, formatLifetime } from '@/lib/particle-physics/particles';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { Particle } from '@/lib/particle-physics/types';
import { fillMathText } from '@/lib/math-text';

/**
 * ParticleGallery3D — Interactive Standard Model gallery arranged in
 * a periodic-table-style grid. Each particle is a glowing sphere with
 * colour keyed to type. Click to inspect details.
 */

// Grid layout: [row][col] -> particle id
const GRID_LAYOUT: (string | null)[][] = [
  // col 0        col 1        col 2        col 3       col 4       col 5
  ['up',          'charm',     'top',       null,        'photon',   'higgs'],
  ['down',        'strange',   'bottom',    null,        'gluon',    null],
  ['electron',    'muon',      'tau',       null,        'w-boson',  null],
  ['electron-neutrino', 'muon-neutrino', 'tau-neutrino', null, 'z-boson', null],
];

const ROW_LABELS = ['+2/3  Quarks', '-1/3  Quarks', '-1  Leptons', '0  Neutrinos'];
const COL_LABELS = ['I', 'II', 'III', '', 'Gauge', 'Scalar'];

function getParticleColor(p: Particle): string {
  if (p.type === 'quark') return PARTICLE_COLORS.quark;
  if (p.type === 'lepton') return PARTICLE_COLORS.lepton;
  if (p.type === 'gauge_boson') return PARTICLE_COLORS.gaugeBoson;
  if (p.type === 'scalar_boson') return PARTICLE_COLORS.higgs;
  return '#9ca3af';
}

function chargeLabel(charge: number): string {
  if (charge === 2 / 3) return '+2/3';
  if (charge === -1 / 3) return '-1/3';
  if (charge === 1) return '+1';
  if (charge === -1) return '-1';
  return String(charge);
}

export function ParticleGallery3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const WIDTH = 720;
  const HEIGHT = 520;
  const CELL_W = 100;
  const CELL_H = 100;
  const GRID_LEFT = 80;
  const GRID_TOP = 60;
  const SPHERE_R = 30;

  // Build a lookup for particle positions
  const particlePositions = useRef<Map<string, { cx: number; cy: number }>>(new Map());

  useEffect(() => {
    const map = new Map<string, { cx: number; cy: number }>();
    for (let row = 0; row < GRID_LAYOUT.length; row++) {
      for (let col = 0; col < GRID_LAYOUT[row].length; col++) {
        const id = GRID_LAYOUT[row][col];
        if (!id) continue;
        const cx = GRID_LEFT + col * CELL_W + CELL_W / 2;
        const cy = GRID_TOP + row * CELL_H + CELL_H / 2;
        map.set(id, { cx, cy });
      }
    }
    particlePositions.current = map;
  }, []);

  const selected = selectedId
    ? STANDARD_MODEL_PARTICLES.find((p) => p.id === selectedId) ?? null
    : null;

  // Hit-test helper
  const idAtPoint = useCallback(
    (mx: number, my: number): string | null => {
      for (const [id, pos] of particlePositions.current) {
        const dx = mx - pos.cx;
        const dy = my - pos.cy;
        if (dx * dx + dy * dy < SPHERE_R * SPHERE_R * 1.3) return id;
      }
      return null;
    },
    [],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;
      const id = idAtPoint(mx, my);
      setSelectedId((prev) => (prev === id ? null : id));
    },
    [idAtPoint],
  );

  const handleMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;
      setHoveredId(idAtPoint(mx, my));
    },
    [idAtPoint],
  );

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

      // Column labels (generation)
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px sans-serif';
      for (let col = 0; col < COL_LABELS.length; col++) {
        if (!COL_LABELS[col]) continue;
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        const x = GRID_LEFT + col * CELL_W + CELL_W / 2;
        ctx.fillText(COL_LABELS[col], x, GRID_TOP - 14);
      }

      // Row labels
      ctx.textAlign = 'right';
      ctx.font = '10px monospace';
      for (let row = 0; row < ROW_LABELS.length; row++) {
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        const y = GRID_TOP + row * CELL_H + CELL_H / 2 + 4;
        ctx.fillText(ROW_LABELS[row], GRID_LEFT - 8, y);
      }

      ctx.textAlign = 'center';

      // Draw each particle
      for (let row = 0; row < GRID_LAYOUT.length; row++) {
        for (let col = 0; col < GRID_LAYOUT[row].length; col++) {
          const id = GRID_LAYOUT[row][col];
          if (!id) continue;
          const particle = STANDARD_MODEL_PARTICLES.find((p) => p.id === id);
          if (!particle) continue;

          const cx = GRID_LEFT + col * CELL_W + CELL_W / 2;
          const cy = GRID_TOP + row * CELL_H + CELL_H / 2;

          // Gentle floating
          const floatY = Math.sin(time * 1.2 + col * 1.1 + row * 0.7) * 3;
          const floatX = Math.cos(time * 0.9 + col * 0.8 + row * 1.3) * 2;
          const px = cx + floatX;
          const py = cy + floatY;

          const baseColor = getParticleColor(particle);
          const isHovered = hoveredId === id;
          const isSelected = selectedId === id;
          const glowStrength = isSelected ? 0.7 : isHovered ? 0.45 : 0.2 + 0.05 * Math.sin(time * 2 + col + row);

          // Outer glow
          const outerGlow = ctx.createRadialGradient(px, py, 0, px, py, SPHERE_R * 2.2);
          outerGlow.addColorStop(0, baseColor + Math.round(glowStrength * 255).toString(16).padStart(2, '0'));
          outerGlow.addColorStop(0.5, baseColor + '15');
          outerGlow.addColorStop(1, baseColor + '00');
          ctx.fillStyle = outerGlow;
          ctx.beginPath();
          ctx.arc(px, py, SPHERE_R * 2.2, 0, Math.PI * 2);
          ctx.fill();

          // Main sphere gradient (3D-ish)
          const sphereGrad = ctx.createRadialGradient(
            px - SPHERE_R * 0.3,
            py - SPHERE_R * 0.3,
            SPHERE_R * 0.1,
            px,
            py,
            SPHERE_R,
          );
          sphereGrad.addColorStop(0, '#ffffff');
          sphereGrad.addColorStop(0.25, baseColor);
          sphereGrad.addColorStop(1, '#000000');
          ctx.fillStyle = sphereGrad;
          ctx.beginPath();
          ctx.arc(px, py, SPHERE_R, 0, Math.PI * 2);
          ctx.fill();

          // Specular highlight
          const specGrad = ctx.createRadialGradient(
            px - SPHERE_R * 0.35,
            py - SPHERE_R * 0.35,
            0,
            px - SPHERE_R * 0.35,
            py - SPHERE_R * 0.35,
            SPHERE_R * 0.5,
          );
          specGrad.addColorStop(0, 'rgba(255,255,255,0.55)');
          specGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = specGrad;
          ctx.beginPath();
          ctx.arc(px - SPHERE_R * 0.35, py - SPHERE_R * 0.35, SPHERE_R * 0.5, 0, Math.PI * 2);
          ctx.fill();

          // Selection ring
          if (isSelected) {
            ctx.strokeStyle = baseColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px, py, SPHERE_R + 6, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Symbol
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 16px serif';
          ctx.textBaseline = 'middle';
          fillMathText(ctx, particle.symbol, px, py + 1);

          // Name below
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.font = '9px sans-serif';
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(particle.name, px, py + SPHERE_R + 14);
        }
      }

      // Info overlay for selected particle
      if (selected) {
        const pos = particlePositions.current.get(selected.id);
        const panelW = 220;
        const panelH = 130;
        let panelX = WIDTH - panelW - 12;
        let panelY = HEIGHT - panelH - 12;

        // If particle is in the bottom-right area, place panel top-left instead
        if (pos && pos.cx > WIDTH * 0.55 && pos.cy > HEIGHT * 0.45) {
          panelX = 12;
          panelY = 12;
        }

        // Panel bg
        ctx.fillStyle = 'rgba(10, 10, 26, 0.92)';
        ctx.strokeStyle = getParticleColor(selected);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(panelX, panelY, panelW, panelH, 8);
        ctx.fill();
        ctx.stroke();

        const color = getParticleColor(selected);
        const tx = panelX + 14;
        let ty = panelY + 22;

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        // Title
        ctx.fillStyle = color;
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(selected.name, tx, ty);
        ty += 20;

        // Properties
        ctx.font = '12px monospace';
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        fillMathText(ctx, `Symbol:   ${selected.symbol}`, tx, ty);
        ty += 17;
        ctx.fillText(`Mass:     ${formatMass(selected.mass)}`, tx, ty);
        ty += 17;
        ctx.fillText(`Charge:   ${chargeLabel(selected.charge)} e`, tx, ty);
        ty += 17;
        ctx.fillText(`Spin:     ${selected.spin}`, tx, ty);
        ty += 17;
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.font = '10px sans-serif';
        ctx.fillText(`Lifetime: ${formatLifetime(selected.lifetime)}`, tx, ty);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [selectedId, hoveredId, selected]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
        onMouseMove={handleMove}
        onMouseLeave={() => setHoveredId(null)}
      />
      <div className="p-3 flex items-center justify-between text-sm text-gray-400">
        <span>Click a particle to inspect its properties</span>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-full" style={{ background: PARTICLE_COLORS.quark }} />
            Quarks
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-full" style={{ background: PARTICLE_COLORS.lepton }} />
            Leptons
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-full" style={{ background: PARTICLE_COLORS.gaugeBoson }} />
            Gauge Bosons
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-full" style={{ background: PARTICLE_COLORS.higgs }} />
            Higgs
          </span>
        </div>
      </div>
    </div>
  );
}
