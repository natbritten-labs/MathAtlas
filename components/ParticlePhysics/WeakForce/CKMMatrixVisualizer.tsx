'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  wolfensteinCKM,
  CKM_LABELS,
  CKM_QUARK_LABELS,
} from '@/lib/particle-physics/ckm';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const WIDTH = 700;
const HEIGHT = 520;

interface CellInfo {
  row: number;
  col: number;
  label: string;
  magnitude: number;
  magSq: number;
  rowQuark: string;
  colQuark: string;
}

/**
 * CKMMatrixVisualizer -- Interactive 3x3 CKM quark mixing matrix heatmap.
 * Color intensity is proportional to |V_ij|^2. Click a cell to see exact
 * values and physical meaning. Sliders for Wolfenstein parameters (lambda,
 * A, rho-bar, eta-bar) update the matrix via wolfensteinCKM().
 */
export function CKMMatrixVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [lambda, setLambda] = useState(0.2265);
  const [A, setA] = useState(0.79);
  const [rhoBar, setRhoBar] = useState(0.141);
  const [etaBar, setEtaBar] = useState(0.357);
  const [selectedCell, setSelectedCell] = useState<CellInfo | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ row: number; col: number } | null>(null);

  // Grid layout constants
  const gridLeft = 100;
  const gridTop = 90;
  const cellSize = 120;

  const getCanvasCoords = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    },
    [],
  );

  const getCellAt = useCallback(
    (x: number, y: number): { row: number; col: number } | null => {
      const col = Math.floor((x - gridLeft) / cellSize);
      const row = Math.floor((y - gridTop) / cellSize);
      if (row >= 0 && row < 3 && col >= 0 && col < 3) {
        return { row, col };
      }
      return null;
    },
    [],
  );

  const PHYSICAL_MEANINGS: string[][] = [
    [
      'Dominant: u-d coupling.\nGoverns nuclear beta decay.\n|V_ud| ~ cos(Cabibbo angle)',
      'Cabibbo-suppressed.\nStrangeness-changing decays\nlike K -> pi + leptons.',
      'Extremely small.\nCritical for CP violation\nin B meson system.',
    ],
    [
      'Cabibbo-suppressed.\nCharm production in\nneutrino scattering.',
      'Dominant: c-s coupling.\nCharm -> strange decays\n(D mesons).',
      'Small but measurable.\nB -> charm transitions,\nkey for |V_cb| extraction.',
    ],
    [
      'Very small.\nTop-down coupling.\nB_d meson mixing.',
      'Small.\nTop-strange coupling.\nB_s meson mixing.',
      'Dominant: t-b coupling.\nDirect top quark decays\nt -> b + W.',
    ],
  ];

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);
      const cell = getCellAt(x, y);
      if (cell) {
        const matrix = wolfensteinCKM(lambda, A, rhoBar, etaBar);
        const mag = matrix[cell.row][cell.col];
        setSelectedCell({
          row: cell.row,
          col: cell.col,
          label: CKM_LABELS[cell.row][cell.col],
          magnitude: mag,
          magSq: mag * mag,
          rowQuark: CKM_QUARK_LABELS.rows[cell.row],
          colQuark: CKM_QUARK_LABELS.cols[cell.col],
        });
      } else {
        setSelectedCell(null);
      }
    },
    [getCanvasCoords, getCellAt, lambda, A, rhoBar, etaBar],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);
      const cell = getCellAt(x, y);
      setHoveredCell(cell);
    },
    [getCanvasCoords, getCellAt],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const matrix = wolfensteinCKM(lambda, A, rhoBar, etaBar);

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(168, 85, 247, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('CKM Quark Mixing Matrix', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      fillMathText(ctx, 'Color intensity \u221D |V_ij|\u00B2. Click a cell for details.', 16, 48);

      // Column labels (down-type quarks)
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      const colLabels = CKM_QUARK_LABELS.cols;
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = PARTICLE_COLORS.quark;
        fillMathText(ctx, colLabels[c], gridLeft + c * cellSize + cellSize / 2, gridTop - 14);
      }

      // Row labels (up-type quarks)
      ctx.textAlign = 'right';
      const rowLabels = CKM_QUARK_LABELS.rows;
      for (let r = 0; r < 3; r++) {
        ctx.fillStyle = PARTICLE_COLORS.quark;
        fillMathText(ctx, rowLabels[r], gridLeft - 16, gridTop + r * cellSize + cellSize / 2 + 6);
      }

      // Draw grid cells
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const cx = gridLeft + c * cellSize;
          const cy = gridTop + r * cellSize;
          const mag = matrix[r][c];
          const magSq = mag * mag;

          // Purple gradient intensity based on |V|^2
          const intensity = Math.min(magSq, 1);
          const purpleR = Math.round(88 + intensity * 80);
          const purpleG = Math.round(28 + intensity * 10);
          const purpleB = Math.round(135 + intensity * 100);
          const alpha = 0.15 + intensity * 0.75;

          ctx.fillStyle = `rgba(${purpleR}, ${purpleG}, ${purpleB}, ${alpha})`;
          ctx.beginPath();
          ctx.roundRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4, 4);
          ctx.fill();

          // Hover highlight
          if (hoveredCell && hoveredCell.row === r && hoveredCell.col === c) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4, 4);
            ctx.stroke();
          }

          // Selected highlight
          if (selectedCell && selectedCell.row === r && selectedCell.col === c) {
            const pulse = 0.5 + 0.5 * Math.sin(time * 5);
            ctx.strokeStyle = `rgba(168, 85, 247, ${0.6 + pulse * 0.4})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(cx + 1, cy + 1, cellSize - 2, cellSize - 2, 5);
            ctx.stroke();
          }

          // Cell text: label
          ctx.textAlign = 'center';
          ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + intensity * 0.5})`;
          ctx.font = 'bold 13px monospace';
          fillMathText(ctx, CKM_LABELS[r][c], cx + cellSize / 2, cy + cellSize / 2 - 14);

          // Cell text: magnitude
          ctx.font = '16px monospace';
          ctx.fillStyle = `rgba(255, 255, 255, ${0.6 + intensity * 0.4})`;
          ctx.fillText(mag.toFixed(4), cx + cellSize / 2, cy + cellSize / 2 + 8);

          // Cell text: |V|^2
          ctx.font = '10px monospace';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          fillMathText(ctx, `|V|\u00B2 = ${magSq.toFixed(5)}`, cx + cellSize / 2, cy + cellSize / 2 + 28);
        }
      }

      // Outer grid border
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gridLeft, gridTop, cellSize * 3, cellSize * 3, 6);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('down-type quarks \u2192', gridLeft + cellSize * 1.5, gridTop - 32);
      ctx.save();
      ctx.translate(gridLeft - 44, gridTop + cellSize * 1.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('up-type quarks \u2192', 0, 0);
      ctx.restore();

      // Selected cell detail panel
      if (selectedCell) {
        const panelX = 490;
        const panelY = 90;
        const panelW = 195;
        const panelH = 280;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.beginPath();
        ctx.roundRect(panelX, panelY, panelW, panelH, 8);
        ctx.fill();

        ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(panelX, panelY, panelW, panelH, 8);
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(168, 85, 247, 0.9)';
        ctx.font = 'bold 14px monospace';
        fillMathText(ctx, selectedCell.label, panelX + 14, panelY + 28);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '12px sans-serif';
        fillMathText(ctx, `${selectedCell.rowQuark} \u2192 ${selectedCell.colQuark} transition`, panelX + 14, panelY + 52);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '11px monospace';
        fillMathText(ctx, `|V| = ${selectedCell.magnitude.toFixed(6)}`, panelX + 14, panelY + 80);
        fillMathText(ctx, `|V|\u00B2 = ${selectedCell.magSq.toFixed(6)}`, panelX + 14, panelY + 98);

        // Physical meaning
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '10px sans-serif';
        const meaning = PHYSICAL_MEANINGS[selectedCell.row][selectedCell.col];
        const meaningLines = meaning.split('\n');
        meaningLines.forEach((line, i) => {
          fillMathText(ctx, line, panelX + 14, panelY + 130 + i * 15);
        });
      }

      // Wolfenstein parameters display
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.font = '11px monospace';
      fillMathText(ctx, `\u03BB = ${lambda.toFixed(4)}`, 490, HEIGHT - 58);
      fillMathText(ctx, `A = ${A.toFixed(3)}`, 490, HEIGHT - 42);
      fillMathText(ctx, `\u03C1\u0304 = ${rhoBar.toFixed(3)}`, 600, HEIGHT - 58);
      fillMathText(ctx, `\u03B7\u0304 = ${etaBar.toFixed(3)}`, 600, HEIGHT - 42);

      // Unitarity check: sum of |V_ui|^2 for each row should be ~1
      ctx.fillStyle = 'rgba(52, 211, 153, 0.5)';
      ctx.font = '10px monospace';
      for (let r = 0; r < 3; r++) {
        const rowSum = matrix[r].reduce((s, v) => s + v * v, 0);
        fillMathText(ctx, `\u2211|V_${rowLabels[r]}j|\u00B2 = ${rowSum.toFixed(4)}`,
          gridLeft,
          gridTop + cellSize * 3 + 20 + r * 16,
        );
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [lambda, A, rhoBar, etaBar, selectedCell, hoveredCell]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
        onMouseMove={handleMouseMove}
      />
      <div className="p-3 flex flex-wrap items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono text-xs">&lambda;</span>
          <RangeInput
            min={0.15}
            max={0.3}
            step={0.001}
            value={lambda}
            onChange={(e) => setLambda(parseFloat(e.target.value))}
            className="w-24"
          />
          <span className="text-gray-400 w-14 font-mono text-xs">{lambda.toFixed(4)}</span>
        </label>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono text-xs">A</span>
          <RangeInput
            min={0.5}
            max={1.1}
            step={0.01}
            value={A}
            onChange={(e) => setA(parseFloat(e.target.value))}
            className="w-24"
          />
          <span className="text-gray-400 w-10 font-mono text-xs">{A.toFixed(2)}</span>
        </label>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono text-xs">&rho;&#772;</span>
          <RangeInput
            min={0.0}
            max={0.5}
            step={0.01}
            value={rhoBar}
            onChange={(e) => setRhoBar(parseFloat(e.target.value))}
            className="w-24"
          />
          <span className="text-gray-400 w-10 font-mono text-xs">{rhoBar.toFixed(2)}</span>
        </label>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono text-xs">&eta;&#772;</span>
          <RangeInput
            min={0.0}
            max={0.5}
            step={0.01}
            value={etaBar}
            onChange={(e) => setEtaBar(parseFloat(e.target.value))}
            className="w-24"
          />
          <span className="text-gray-400 w-10 font-mono text-xs">{etaBar.toFixed(2)}</span>
        </label>
      </div>
    </div>
  );
}
