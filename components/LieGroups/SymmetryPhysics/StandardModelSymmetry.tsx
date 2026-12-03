'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Standard Model Symmetry — SU(3)xSU(2)xU(1) particle table as a grid.
 * Click particles for representation info. Symmetry breaking slider
 * animates SU(2)xU(1) -> U(1)_em showing W,Z gaining mass.
 */
interface Particle {
  name: string;
  symbol: string;
  type: 'quark' | 'lepton' | 'gauge' | 'scalar';
  charge: number;
  su3: string;
  su2: string;
  u1: string;
  mass: string;
  massValue: number; // for animation, 0=massless
}

const PARTICLES: Particle[] = [
  // Quarks
  { name: 'Up', symbol: 'u', type: 'quark', charge: 2 / 3, su3: '3', su2: '2', u1: '1/6', mass: '2.2 MeV', massValue: 2.2 },
  { name: 'Down', symbol: 'd', type: 'quark', charge: -1 / 3, su3: '3', su2: '2', u1: '1/6', mass: '4.7 MeV', massValue: 4.7 },
  { name: 'Charm', symbol: 'c', type: 'quark', charge: 2 / 3, su3: '3', su2: '2', u1: '1/6', mass: '1.27 GeV', massValue: 1270 },
  { name: 'Strange', symbol: 's', type: 'quark', charge: -1 / 3, su3: '3', su2: '2', u1: '1/6', mass: '96 MeV', massValue: 96 },
  { name: 'Top', symbol: 't', type: 'quark', charge: 2 / 3, su3: '3', su2: '2', u1: '1/6', mass: '173 GeV', massValue: 173000 },
  { name: 'Bottom', symbol: 'b', type: 'quark', charge: -1 / 3, su3: '3', su2: '2', u1: '1/6', mass: '4.18 GeV', massValue: 4180 },
  // Leptons
  { name: 'Electron', symbol: 'e', type: 'lepton', charge: -1, su3: '1', su2: '2', u1: '-1/2', mass: '0.511 MeV', massValue: 0.511 },
  { name: 'Electron neutrino', symbol: '\u03bd_e', type: 'lepton', charge: 0, su3: '1', su2: '2', u1: '-1/2', mass: '< 1 eV', massValue: 0.001 },
  { name: 'Muon', symbol: '\u03bc', type: 'lepton', charge: -1, su3: '1', su2: '2', u1: '-1/2', mass: '105.7 MeV', massValue: 105.7 },
  { name: 'Muon neutrino', symbol: '\u03bd_\u03bc', type: 'lepton', charge: 0, su3: '1', su2: '2', u1: '-1/2', mass: '< 0.17 MeV', massValue: 0.001 },
  { name: 'Tau', symbol: '\u03c4', type: 'lepton', charge: -1, su3: '1', su2: '2', u1: '-1/2', mass: '1.777 GeV', massValue: 1777 },
  { name: 'Tau neutrino', symbol: '\u03bd_\u03c4', type: 'lepton', charge: 0, su3: '1', su2: '2', u1: '-1/2', mass: '< 18.2 MeV', massValue: 0.001 },
  // Gauge bosons
  { name: 'Photon', symbol: '\u03b3', type: 'gauge', charge: 0, su3: '1', su2: '1', u1: '0', mass: '0', massValue: 0 },
  { name: 'W+', symbol: 'W\u207a', type: 'gauge', charge: 1, su3: '1', su2: '3', u1: '0', mass: '80.4 GeV', massValue: 80400 },
  { name: 'W-', symbol: 'W\u207b', type: 'gauge', charge: -1, su3: '1', su2: '3', u1: '0', mass: '80.4 GeV', massValue: 80400 },
  { name: 'Z', symbol: 'Z\u2070', type: 'gauge', charge: 0, su3: '1', su2: '3', u1: '0', mass: '91.2 GeV', massValue: 91200 },
  { name: 'Gluon', symbol: 'g', type: 'gauge', charge: 0, su3: '8', su2: '1', u1: '0', mass: '0', massValue: 0 },
  // Higgs
  { name: 'Higgs', symbol: 'H', type: 'scalar', charge: 0, su3: '1', su2: '2', u1: '1/2', mass: '125.1 GeV', massValue: 125100 },
];

export function StandardModelSymmetry() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [breaking, setBreaking] = useState(0); // 0=unbroken, 1=fully broken

  const WIDTH = 650;
  const HEIGHT = 420;

  const typeColors: Record<string, string> = {
    quark: '#f43f5e',
    lepton: '#60a5fa',
    gauge: '#fbbf24',
    scalar: '#4ade80',
  };

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;

      // Check each particle grid cell
      const startX = 30;
      const startY = 70;
      const cellW = 55;
      const cellH = 48;

      // Quarks: rows 0-1, Leptons: rows 2-3, Gauge: row 4, Higgs: row 4
      const allCells: { px: number; py: number; idx: number }[] = [];

      // Quarks (6 in a row x 1... actually 2 rows x 3)
      for (let i = 0; i < 6; i++) {
        allCells.push({ px: startX + (i % 3) * cellW, py: startY + Math.floor(i / 3) * cellH, idx: i });
      }
      // Leptons
      for (let i = 0; i < 6; i++) {
        allCells.push({ px: startX + (i % 3) * cellW + 200, py: startY + Math.floor(i / 3) * cellH, idx: 6 + i });
      }
      // Gauge bosons
      for (let i = 0; i < 5; i++) {
        allCells.push({ px: startX + i * cellW, py: startY + 3 * cellH, idx: 12 + i });
      }
      // Higgs
      allCells.push({ px: startX + 5 * cellW, py: startY + 3 * cellH, idx: 17 });

      for (const cell of allCells) {
        if (mx >= cell.px && mx <= cell.px + cellW - 4 && my >= cell.py && my <= cell.py + cellH - 4) {
          setSelected(cell.idx === selected ? null : cell.idx);
          return;
        }
      }
      setSelected(null);
    },
    [selected]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Standard Model: SU(3) \u00d7 SU(2) \u00d7 U(1)', 16, 24);

      // Symmetry breaking display
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      if (breaking < 0.5) {
        fillMathText(ctx, 'SU(3)_C \u00d7 SU(2)_L \u00d7 U(1)_Y', 16, 44);
      } else {
        fillMathText(ctx, 'SU(3)_C \u00d7 U(1)_{em}  (broken phase)', 16, 44);
      }

      const startX = 30;
      const startY = 70;
      const cellW = 55;
      const cellH = 48;

      // Draw particle grid
      const drawParticleCell = (p: Particle, px: number, py: number, idx: number) => {
        const isSelected = selected === idx;
        const color = typeColors[p.type];

        // Cell background
        ctx.fillStyle = isSelected ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(px, py, cellW - 4, cellH - 4);

        // Border
        ctx.strokeStyle = isSelected ? color : 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.strokeRect(px, py, cellW - 4, cellH - 4);

        // Symbol
        ctx.fillStyle = color;
        ctx.font = 'bold 16px serif';
        ctx.textAlign = 'center';
        fillMathText(ctx, p.symbol, px + (cellW - 4) / 2, py + 22);

        // Name
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '8px sans-serif';
        fillMathText(ctx, p.name, px + (cellW - 4) / 2, py + 36);
        ctx.textAlign = 'left';

        // Mass indicator for symmetry breaking (W, Z get bigger)
        if (p.type === 'gauge' && p.massValue > 0 && breaking > 0) {
          const massScale = breaking * 4;
          const glow = ctx.createRadialGradient(
            px + (cellW - 4) / 2, py + cellH / 2 - 2, 0,
            px + (cellW - 4) / 2, py + cellH / 2 - 2, 10 + massScale * 3
          );
          glow.addColorStop(0, `rgba(251, 191, 36, ${0.3 * breaking})`);
          glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px + (cellW - 4) / 2, py + cellH / 2 - 2, 10 + massScale * 3, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Photon stays massless glow
        if (p.symbol === '\u03b3' && breaking > 0.5) {
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.4)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.strokeRect(px - 2, py - 2, cellW, cellH);
          ctx.setLineDash([]);
        }
      };

      // Section labels
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.font = '10px sans-serif';
      ctx.fillText('QUARKS', startX, startY - 6);

      ctx.fillStyle = 'rgba(96, 165, 250, 0.6)';
      ctx.fillText('LEPTONS', startX + 200, startY - 6);

      // Quarks
      for (let i = 0; i < 6; i++) {
        drawParticleCell(PARTICLES[i], startX + (i % 3) * cellW, startY + Math.floor(i / 3) * cellH, i);
      }

      // Leptons
      for (let i = 0; i < 6; i++) {
        drawParticleCell(PARTICLES[6 + i], startX + (i % 3) * cellW + 200, startY + Math.floor(i / 3) * cellH, 6 + i);
      }

      // Gauge bosons label
      ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
      ctx.font = '10px sans-serif';
      ctx.fillText('GAUGE BOSONS', startX, startY + 2 * cellH + cellH - 6);

      for (let i = 0; i < 5; i++) {
        drawParticleCell(PARTICLES[12 + i], startX + i * cellW, startY + 3 * cellH, 12 + i);
      }

      // Higgs
      ctx.fillStyle = 'rgba(74, 222, 128, 0.6)';
      ctx.font = '10px sans-serif';
      ctx.fillText('SCALAR', startX + 5 * cellW, startY + 2 * cellH + cellH - 6);
      drawParticleCell(PARTICLES[17], startX + 5 * cellW, startY + 3 * cellH, 17);

      // Selected particle info panel
      if (selected !== null) {
        const p = PARTICLES[selected];
        const panelX = 400;
        const panelY = 70;
        const panelW = 230;
        const panelH = 140;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.strokeStyle = typeColors[p.type];
        ctx.lineWidth = 1;
        ctx.strokeRect(panelX, panelY, panelW, panelH);

        ctx.fillStyle = typeColors[p.type];
        ctx.font = 'bold 14px sans-serif';
        fillMathText(ctx, p.name, panelX + 10, panelY + 22);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '11px monospace';
        const lines = [
          `Charge: ${p.charge}`,
          `SU(3): ${p.su3}`,
          `SU(2): ${p.su2}`,
          `U(1)_Y: ${p.u1}`,
          `Mass: ${p.mass}`,
        ];
        for (let i = 0; i < lines.length; i++) {
          fillMathText(ctx, lines[i], panelX + 10, panelY + 44 + i * 18);
        }
      }

      // Breaking label
      if (breaking > 0.01) {
        const alpha = Math.min(breaking * 2, 1);
        ctx.fillStyle = `rgba(251, 191, 36, ${alpha * 0.7})`;
        ctx.font = '11px monospace';
        fillMathText(ctx, `SSB: SU(2)\u00d7U(1) \u2192 U(1)_em`, 16, HEIGHT - 14);
        if (breaking > 0.5) {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.6)';
          ctx.fillText('\u03b3 massless  |  W\u00b1, Z\u2070 massive', 280, HEIGHT - 14);
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [selected, breaking]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
      />
      <div className="p-3 space-y-2 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span className="w-36">Symmetry breaking</span>
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={breaking}
            onChange={(e) => setBreaking(parseFloat(e.target.value))}
            className="w-48"
          />
          <span className="text-gray-500 font-mono w-12">{(breaking * 100).toFixed(0)}%</span>
        </label>
        <span className="text-gray-500 text-xs">Click particles for representation info</span>
      </div>
    </div>
  );
}
