'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const INDICES = ['\u2070', '\u00b9', '\u00b2', '\u00b3'];
const COORD_LABELS = ['t', 'x', 'y', 'z'];

interface TensorPreset {
  name: string;
  description: string;
  matrix: number[][];
  labels: string[][];
}

const PRESETS: TensorPreset[] = [
  {
    name: 'Perfect Fluid',
    description: 'T\u1d50\u1d5b = diag(\u03c1, p, p, p) in rest frame. Energy density \u03c1 and isotropic pressure p.',
    matrix: [
      [1, 0, 0, 0],
      [0, 0.3, 0, 0],
      [0, 0, 0.3, 0],
      [0, 0, 0, 0.3],
    ],
    labels: [
      ['\u03c1', '0', '0', '0'],
      ['0', 'p', '0', '0'],
      ['0', '0', 'p', '0'],
      ['0', '0', '0', 'p'],
    ],
  },
  {
    name: 'Dust',
    description: 'Pressureless matter. Only energy density, no stress or momentum flux.',
    matrix: [
      [1, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    labels: [
      ['\u03c1', '0', '0', '0'],
      ['0', '0', '0', '0'],
      ['0', '0', '0', '0'],
      ['0', '0', '0', '0'],
    ],
  },
  {
    name: 'EM Field',
    description: 'Electromagnetic stress-energy. Traceless (T\u1d50_\u1d50 = 0). Energy + Maxwell stress.',
    matrix: [
      [1, 0.2, 0, 0],
      [0.2, 0.33, 0.15, 0],
      [0, 0.15, 0.33, 0],
      [0, 0, 0, 0.33],
    ],
    labels: [
      ['u_em', 'S_x/c', 'S_y/c', 'S_z/c'],
      ['S_x/c', '\u03c3_xx', '\u03c3_xy', '\u03c3_xz'],
      ['S_y/c', '\u03c3_yx', '\u03c3_yy', '\u03c3_yz'],
      ['S_z/c', '\u03c3_zx', '\u03c3_zy', '\u03c3_zz'],
    ],
  },
  {
    name: 'Vacuum (\u039b)',
    description: 'T\u1d50\u1d5b = -(\u039b/8\u03c0G)g\u1d50\u1d5b. Dark energy / cosmological constant.',
    matrix: [
      [-1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
    labels: [
      ['-\u03c1_\u039b', '0', '0', '0'],
      ['0', '\u03c1_\u039b', '0', '0'],
      ['0', '0', '\u03c1_\u039b', '0'],
      ['0', '0', '0', '\u03c1_\u039b'],
    ],
  },
];

// What each component represents
function getPhysicalMeaning(mu: number, nu: number): string {
  if (mu === 0 && nu === 0) return 'Energy density';
  if ((mu === 0 && nu > 0) || (mu > 0 && nu === 0)) return `Momentum flux / energy current (${COORD_LABELS[mu]}-${COORD_LABELS[nu]})`;
  if (mu === nu) return `Normal stress (pressure) in ${COORD_LABELS[mu]}-direction`;
  return `Shear stress (${COORD_LABELS[mu]}-${COORD_LABELS[nu]} plane)`;
}

function getCellCategory(mu: number, nu: number): 'energy' | 'momentum' | 'diagonal-stress' | 'shear-stress' {
  if (mu === 0 && nu === 0) return 'energy';
  if (mu === 0 || nu === 0) return 'momentum';
  if (mu === nu) return 'diagonal-stress';
  return 'shear-stress';
}

const CATEGORY_COLORS: Record<string, string> = {
  'energy': '#f59e0b',
  'momentum': '#06b6d4',
  'diagonal-stress': '#a78bfa',
  'shear-stress': '#34d399',
};

export function StressEnergyVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [preset, setPreset] = useState(0);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const mouseRef = useRef<{ x: number; y: number } | null>(null);
  const cellRectsRef = useRef<{ mu: number; nu: number; x: number; y: number; w: number; h: number }[]>([]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    for (const cell of cellRectsRef.current) {
      if (mx >= cell.x && mx <= cell.x + cell.w && my >= cell.y && my <= cell.y + cell.h) {
        setSelectedCell((prev) => {
          if (prev && prev[0] === cell.mu && prev[1] === cell.nu) return null;
          return [cell.mu, cell.nu];
        });
        return;
      }
    }
    setSelectedCell(null);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    let animId: number;
    let time = 0;

    const draw = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = W / dpr;
      const h = H / dpr;

      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, h);

      const currentPreset = PRESETS[preset];
      const cellRects: typeof cellRectsRef.current = [];

      // Matrix display
      const matSize = Math.min(w * 0.5, h - 100);
      const cellSize = matSize / 4;
      const matX = (w * 0.5 - matSize) / 2 + 20;
      const matY = 60;

      // Title
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Stress-Energy Tensor T', 16, 24);
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('\u03bc\u03bd', 178, 28);

      // Preset name
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      fillMathText(ctx, currentPreset.name, matX + matSize / 2, matY - 10);

      // Column headers
      ctx.font = '11px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.textAlign = 'center';
      for (let j = 0; j < 4; j++) {
        fillMathText(ctx, `\u03bd=${j}(${COORD_LABELS[j]})`, matX + j * cellSize + cellSize / 2, matY - 24);
      }

      // Row headers
      ctx.textAlign = 'right';
      for (let i = 0; i < 4; i++) {
        fillMathText(ctx, `\u03bc=${i}(${COORD_LABELS[i]})`, matX - 6, matY + i * cellSize + cellSize / 2 + 4);
      }

      // Draw matrix cells
      for (let mu = 0; mu < 4; mu++) {
        for (let nu = 0; nu < 4; nu++) {
          const cx = matX + nu * cellSize;
          const cy = matY + mu * cellSize;
          const val = currentPreset.matrix[mu][nu];
          const category = getCellCategory(mu, nu);
          const color = CATEGORY_COLORS[category];

          cellRects.push({ mu, nu, x: cx, y: cy, w: cellSize, h: cellSize });

          const isSelected = selectedCell && selectedCell[0] === mu && selectedCell[1] === nu;
          const isHovered = mouseRef.current &&
            mouseRef.current.x >= cx && mouseRef.current.x <= cx + cellSize &&
            mouseRef.current.y >= cy && mouseRef.current.y <= cy + cellSize;

          // Cell background
          const intensity = Math.abs(val);
          const pulse = isSelected ? 0.15 + 0.05 * Math.sin(time * 4) : 0;
          ctx.fillStyle = val !== 0
            ? `rgba(${hexToRgb(color)},${Math.min(0.35, intensity * 0.25 + pulse)})`
            : 'rgba(255,255,255,0.02)';
          ctx.fillRect(cx + 1, cy + 1, cellSize - 2, cellSize - 2);

          // Highlight border
          if (isSelected) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.strokeRect(cx + 1, cy + 1, cellSize - 2, cellSize - 2);
          } else if (isHovered) {
            ctx.strokeStyle = `rgba(${hexToRgb(color)},0.5)`;
            ctx.lineWidth = 1;
            ctx.strokeRect(cx + 1, cy + 1, cellSize - 2, cellSize - 2);
          } else {
            ctx.strokeStyle = 'rgba(255,255,255,0.08)';
            ctx.lineWidth = 1;
            ctx.strokeRect(cx + 1, cy + 1, cellSize - 2, cellSize - 2);
          }

          // Cell value
          ctx.fillStyle = val !== 0 ? color : 'rgba(255,255,255,0.2)';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          fillMathText(ctx, currentPreset.labels[mu][nu], cx + cellSize / 2, cy + cellSize / 2 + 5);
        }
      }

      cellRectsRef.current = cellRects;

      // Brackets
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 2;
      const bPad = 4;
      // Left bracket
      ctx.beginPath();
      ctx.moveTo(matX - bPad + 8, matY - bPad);
      ctx.lineTo(matX - bPad, matY - bPad);
      ctx.lineTo(matX - bPad, matY + matSize + bPad);
      ctx.lineTo(matX - bPad + 8, matY + matSize + bPad);
      ctx.stroke();
      // Right bracket
      ctx.beginPath();
      ctx.moveTo(matX + matSize + bPad - 8, matY - bPad);
      ctx.lineTo(matX + matSize + bPad, matY - bPad);
      ctx.lineTo(matX + matSize + bPad, matY + matSize + bPad);
      ctx.lineTo(matX + matSize + bPad - 8, matY + matSize + bPad);
      ctx.stroke();

      // Right panel: info
      const infoX = w * 0.55;
      const infoY = 60;
      const infoW = w * 0.42;

      // Selected cell info
      if (selectedCell) {
        const [mu, nu] = selectedCell;
        const category = getCellCategory(mu, nu);
        const color = CATEGORY_COLORS[category];
        const meaning = getPhysicalMeaning(mu, nu);

        ctx.fillStyle = color;
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'left';
        fillMathText(ctx, `T${INDICES[mu]}${INDICES[nu]}  (T_${COORD_LABELS[mu]}${COORD_LABELS[nu]})`, infoX, infoY + 10);

        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '13px sans-serif';
        fillMathText(ctx, meaning, infoX, infoY + 36);

        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '12px sans-serif';
        fillMathText(ctx, `Value: ${currentPreset.labels[mu][nu]}`, infoX, infoY + 60);

        // Category badge
        const catLabels: Record<string, string> = {
          'energy': 'Energy Density',
          'momentum': 'Momentum / Energy Flux',
          'diagonal-stress': 'Normal Stress (Pressure)',
          'shear-stress': 'Shear Stress',
        };
        ctx.fillStyle = `rgba(${hexToRgb(color)},0.15)`;
        const badgeW = ctx.measureText(catLabels[category]).width + 16;
        ctx.fillRect(infoX, infoY + 72, badgeW, 22);
        ctx.fillStyle = color;
        ctx.font = '11px sans-serif';
        fillMathText(ctx, catLabels[category], infoX + 8, infoY + 86);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Click a cell to see its physical meaning', infoX, infoY + 10);
      }

      // Color legend
      const legendY = infoY + 120;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Component Types:', infoX, legendY);

      const legendItems = [
        { label: 'T\u2070\u2070: Energy density', color: CATEGORY_COLORS['energy'] },
        { label: 'T\u2070\u1d62: Momentum flux', color: CATEGORY_COLORS['momentum'] },
        { label: 'T\u1d62\u1d62: Normal stress', color: CATEGORY_COLORS['diagonal-stress'] },
        { label: 'T\u1d62\u2c7c: Shear stress', color: CATEGORY_COLORS['shear-stress'] },
      ];

      legendItems.forEach((item, i) => {
        const ly = legendY + 20 + i * 22;
        ctx.fillStyle = item.color;
        ctx.fillRect(infoX, ly - 6, 10, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '11px sans-serif';
        fillMathText(ctx, item.label, infoX + 16, ly + 2);
      });

      // Einstein equation reminder
      const eqY = legendY + 120;
      ctx.fillStyle = 'rgba(245,158,11,0.15)';
      ctx.fillRect(infoX - 4, eqY - 4, infoW, 40);
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('G\u03bc\u03bd + \u039bg\u03bc\u03bd = 8\u03c0G T\u03bc\u03bd', infoX + 4, eqY + 14);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Geometry = Energy-Momentum', infoX + 4, eqY + 28);

      // Description
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      wrapText(ctx, currentPreset.description, infoX, eqY + 56, infoW - 10, 16);

      time += 1 / 60;
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [preset, selectedCell]);

  return (
    <div className="w-full space-y-3">
      <div ref={containerRef} className="relative w-full h-[420px] bg-gray-900 rounded-lg overflow-hidden cursor-pointer">
        <canvas
          ref={canvasRef}
          className="absolute inset-0"
          onClick={handleClick}
          onMouseMove={handleMouseMove}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={preset === i}
            onPressedChange={() => { setPreset(i); setSelectedCell(null); }}
            key={p.name}
          >
            <MathText>{p.name}</MathText>
          </ToggleButton>
        ))}
      </div>
      <p className="text-xs text-gray-500">
        Click any cell in the matrix to see what that component of T<sub>μν</sub> represents physically.
      </p>
    </div>
  );
}

function hexToRgb(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const testLine = line + word + ' ';
    if (ctx.measureText(testLine).width > maxWidth && line !== '') {
      fillMathText(ctx, line.trim(), x, ly);
      line = word + ' ';
      ly += lineHeight;
    } else {
      line = testLine;
    }
  }
  fillMathText(ctx, line.trim(), x, ly);
}
