'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface CohomologyGenerator {
  name: string;
  degree: number;
  description: string;
}

interface CohomologySpace {
  name: string;
  shortName: string;
  generators: CohomologyGenerator[];
  /** Multiplication table: products[i][j] gives the product of generators[i] * generators[j] */
  products: string[][];
  /** Geometric descriptions for each product */
  productDescriptions: string[][];
  ringDescription: string;
}

const SPACES: Record<string, CohomologySpace> = {
  sphere: {
    name: 'Sphere S\u00B2',
    shortName: 'S\u00B2',
    generators: [
      { name: '1', degree: 0, description: 'Unit (H\u2070)' },
      { name: '\u03BC', degree: 2, description: 'Fundamental class (H\u00B2)' },
    ],
    products: [
      ['1', '\u03BC'],
      ['\u03BC', '0'],
    ],
    productDescriptions: [
      ['Unit times anything is itself', 'Unit times \u03BC = \u03BC'],
      ['\u03BC times unit = \u03BC', '\u03BC\u00B2 = 0 (degree 4 is trivial for S\u00B2)'],
    ],
    ringDescription: '\u2124[\u03BC]/(\u03BC\u00B2) \u2014 trivial ring, all products of generators vanish',
  },
  torus: {
    name: 'Torus T\u00B2',
    shortName: 'T\u00B2',
    generators: [
      { name: '1', degree: 0, description: 'Unit (H\u2070)' },
      { name: '\u03B1', degree: 1, description: 'Horizontal loop (H\u00B9)' },
      { name: '\u03B2', degree: 1, description: 'Vertical loop (H\u00B9)' },
      { name: '\u03BC', degree: 2, description: 'Fundamental class (H\u00B2)' },
    ],
    products: [
      ['1', '\u03B1', '\u03B2', '\u03BC'],
      ['\u03B1', '0', '\u03BC', '0'],
      ['\u03B2', '-\u03BC', '0', '0'],
      ['\u03BC', '0', '0', '0'],
    ],
    productDescriptions: [
      ['1\u00B71 = 1', '1\u00B7\u03B1 = \u03B1', '1\u00B7\u03B2 = \u03B2', '1\u00B7\u03BC = \u03BC'],
      ['\u03B1\u00B71 = \u03B1', '\u03B1\u00B2 = 0 (graded commutativity)', '\u03B1 \u222A \u03B2 = \u03BC (generates H\u00B2!)', '\u03B1\u00B7\u03BC = 0 (degree 3 trivial)'],
      ['\u03B2\u00B71 = \u03B2', '\u03B2 \u222A \u03B1 = -\u03BC (anticommutativity)', '\u03B2\u00B2 = 0 (graded commutativity)', '\u03B2\u00B7\u03BC = 0 (degree 3 trivial)'],
      ['\u03BC\u00B71 = \u03BC', '\u03BC\u00B7\u03B1 = 0', '\u03BC\u00B7\u03B2 = 0', '\u03BC\u00B2 = 0 (degree 4 trivial)'],
    ],
    ringDescription: '\u039B[\u03B1,\u03B2] \u2014 exterior algebra; \u03B1 \u222A \u03B2 = \u03BC generates H\u00B2',
  },
  cp2: {
    name: 'Complex Projective Plane \u2102P\u00B2',
    shortName: '\u2102P\u00B2',
    generators: [
      { name: '1', degree: 0, description: 'Unit (H\u2070)' },
      { name: '\u03B1', degree: 2, description: 'Hyperplane class (H\u00B2)' },
      { name: '\u03B1\u00B2', degree: 4, description: 'Fundamental class (H\u2074)' },
    ],
    products: [
      ['1', '\u03B1', '\u03B1\u00B2'],
      ['\u03B1', '\u03B1\u00B2', '0'],
      ['\u03B1\u00B2', '0', '0'],
    ],
    productDescriptions: [
      ['1\u00B71 = 1', '1\u00B7\u03B1 = \u03B1', '1\u00B7\u03B1\u00B2 = \u03B1\u00B2'],
      ['\u03B1\u00B71 = \u03B1', '\u03B1 \u222A \u03B1 = \u03B1\u00B2 (nontrivial!)', '\u03B1\u00B3 = 0 (truncated)'],
      ['\u03B1\u00B2\u00B71 = \u03B1\u00B2', '\u03B1\u00B2\u00B7\u03B1 = 0 (degree 6 trivial)', '\u03B1\u2074 = 0'],
    ],
    ringDescription: '\u2124[\u03B1]/(\u03B1\u00B3) \u2014 truncated polynomial ring',
  },
  rp2: {
    name: 'Real Projective Plane \u211DP\u00B2 (\u2124/2 coefficients)',
    shortName: '\u211DP\u00B2',
    generators: [
      { name: '1', degree: 0, description: 'Unit (H\u2070)' },
      { name: '\u03B1', degree: 1, description: 'Generator (H\u00B9)' },
      { name: '\u03B1\u00B2', degree: 2, description: 'Fundamental class (H\u00B2)' },
    ],
    products: [
      ['1', '\u03B1', '\u03B1\u00B2'],
      ['\u03B1', '\u03B1\u00B2', '0'],
      ['\u03B1\u00B2', '0', '0'],
    ],
    productDescriptions: [
      ['1\u00B71 = 1', '1\u00B7\u03B1 = \u03B1', '1\u00B7\u03B1\u00B2 = \u03B1\u00B2'],
      ['\u03B1\u00B71 = \u03B1', '\u03B1 \u222A \u03B1 = \u03B1\u00B2 (nontrivial over \u2124/2!)', '\u03B1\u00B3 = 0 (truncated at dim 2)'],
      ['\u03B1\u00B2\u00B71 = \u03B1\u00B2', '\u03B1\u00B2\u00B7\u03B1 = 0', '\u03B1\u2074 = 0'],
    ],
    ringDescription: '(\u2124/2)[\u03B1]/(\u03B1\u00B3) \u2014 truncated polynomial over \u2124/2',
  },
  wedge: {
    name: 'Wedge S\u00B9 \u2228 S\u00B9 \u2228 S\u00B2',
    shortName: 'S\u00B9\u2228S\u00B9\u2228S\u00B2',
    generators: [
      { name: '1', degree: 0, description: 'Unit (H\u2070)' },
      { name: '\u03B1', degree: 1, description: 'First circle (H\u00B9)' },
      { name: '\u03B2', degree: 1, description: 'Second circle (H\u00B9)' },
      { name: '\u03BC', degree: 2, description: 'Sphere (H\u00B2)' },
    ],
    products: [
      ['1', '\u03B1', '\u03B2', '\u03BC'],
      ['\u03B1', '0', '0', '0'],
      ['\u03B2', '0', '0', '0'],
      ['\u03BC', '0', '0', '0'],
    ],
    productDescriptions: [
      ['1\u00B71 = 1', '1\u00B7\u03B1 = \u03B1', '1\u00B7\u03B2 = \u03B2', '1\u00B7\u03BC = \u03BC'],
      ['\u03B1\u00B71 = \u03B1', '\u03B1\u00B2 = 0', '\u03B1 \u222A \u03B2 = 0 (trivial!)', '\u03B1\u00B7\u03BC = 0'],
      ['\u03B2\u00B71 = \u03B2', '\u03B2 \u222A \u03B1 = 0', '\u03B2\u00B2 = 0', '\u03B2\u00B7\u03BC = 0'],
      ['\u03BC\u00B71 = \u03BC', '\u03BC\u00B7\u03B1 = 0', '\u03BC\u00B7\u03B2 = 0', '\u03BC\u00B2 = 0'],
    ],
    ringDescription: 'Trivial ring \u2014 all cup products of positive-degree classes vanish',
  },
};

const CANVAS_W = 520;
const CANVAS_H = 300;

/**
 * Demo 3: Cohomology Ring Explorer
 * Interactive multiplication table showing the ring structure H*(X; Z).
 */
export function CohomologyRingExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [spaceKey, setSpaceKey] = useState('torus');
  const [compareKey, setCompareKey] = useState<string | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ row: number; col: number } | null>(null);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);

  const space = SPACES[spaceKey];
  const compareSpace = compareKey ? SPACES[compareKey] : null;

  const isNonzero = (val: string) => val !== '0';

  // Draw the multiplication table on canvas
  const drawTable = useCallback(
    (ctx: CanvasRenderingContext2D, sp: CohomologySpace, offsetX: number, tableW: number) => {
      const n = sp.generators.length;
      const cellSize = Math.min(60, (tableW - 40) / (n + 1));
      const startX = offsetX + 20 + cellSize;
      const startY = 50 + cellSize;

      // Header row
      ctx.font = 'bold 13px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Cup product symbol
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.fillText('\u222A', offsetX + 20 + cellSize / 2, 50 + cellSize / 2);

      for (let i = 0; i < n; i++) {
        const x = startX + i * cellSize + cellSize / 2;
        ctx.fillStyle = 'rgba(244, 63, 94, 0.8)';
        ctx.fillText(sp.generators[i].name, x, 50 + cellSize / 2);

        const y = startY + i * cellSize + cellSize / 2;
        ctx.fillText(sp.generators[i].name, offsetX + 20 + cellSize / 2, y);
      }

      // Table cells
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const x = startX + c * cellSize;
          const y = startY + r * cellSize;
          const val = sp.products[r][c];
          const nonzero = isNonzero(val);

          const isHovered = hoveredCell && hoveredCell.row === r && hoveredCell.col === c;
          const isSelected = selectedCell && selectedCell.row === r && selectedCell.col === c;

          // Cell background
          if (nonzero) {
            const glowAlpha = isHovered ? 0.35 : isSelected ? 0.4 : 0.15;
            ctx.fillStyle = `rgba(244, 63, 94, ${glowAlpha})`;
            ctx.fillRect(x, y, cellSize, cellSize);

            // Glow border
            ctx.strokeStyle = `rgba(244, 63, 94, ${isSelected ? 0.8 : 0.4})`;
            ctx.lineWidth = isSelected ? 2 : 1;
            ctx.strokeRect(x, y, cellSize, cellSize);
          } else {
            ctx.fillStyle = isHovered
              ? 'rgba(100, 116, 139, 0.12)'
              : 'rgba(100, 116, 139, 0.04)';
            ctx.fillRect(x, y, cellSize, cellSize);
            ctx.strokeStyle = 'rgba(100, 116, 139, 0.15)';
            ctx.lineWidth = 0.5;
            ctx.strokeRect(x, y, cellSize, cellSize);
          }

          // Cell text
          ctx.font = nonzero ? 'bold 13px serif' : '12px serif';
          ctx.fillStyle = nonzero
            ? '#e11d48'
            : 'rgba(100, 116, 139, 0.5)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(val, x + cellSize / 2, y + cellSize / 2);
        }
      }

      // Title
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = '#e11d48';
      ctx.textAlign = 'center';
      ctx.fillText(sp.name, offsetX + tableW / 2, 28);
    },
    [hoveredCell, selectedCell]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (compareSpace) {
      drawTable(ctx, space, 0, CANVAS_W / 2 - 10);
      drawTable(ctx, compareSpace, CANVAS_W / 2 + 10, CANVAS_W / 2 - 10);

      // Separator
      ctx.beginPath();
      ctx.moveTo(CANVAS_W / 2, 20);
      ctx.lineTo(CANVAS_W / 2, CANVAS_H - 10);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      drawTable(ctx, space, 0, CANVAS_W);
    }
  }, [space, compareSpace, drawTable]);

  // Handle mouse move on canvas for hover
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      const n = space.generators.length;
      const tableW = compareSpace ? CANVAS_W / 2 - 10 : CANVAS_W;
      const cellSize = Math.min(60, (tableW - 40) / (n + 1));
      const startX = 20 + cellSize;
      const startY = 50 + cellSize;

      const col = Math.floor((mx - startX) / cellSize);
      const row = Math.floor((my - startY) / cellSize);

      if (row >= 0 && row < n && col >= 0 && col < n) {
        setHoveredCell({ row, col });
      } else {
        setHoveredCell(null);
      }
    },
    [space, compareSpace]
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      const n = space.generators.length;
      const tableW = compareSpace ? CANVAS_W / 2 - 10 : CANVAS_W;
      const cellSize = Math.min(60, (tableW - 40) / (n + 1));
      const startX = 20 + cellSize;
      const startY = 50 + cellSize;

      const col = Math.floor((mx - startX) / cellSize);
      const row = Math.floor((my - startY) / cellSize);

      if (row >= 0 && row < n && col >= 0 && col < n) {
        setSelectedCell(
          selectedCell && selectedCell.row === row && selectedCell.col === col
            ? null
            : { row, col }
        );
      } else {
        setSelectedCell(null);
      }
    },
    [space, compareSpace, selectedCell]
  );

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select
          value={spaceKey}
          onChange={(e) => {
            setSpaceKey(e.target.value);
            setSelectedCell(null);
            setHoveredCell(null);
          }}
          className="px-3 py-1.5 text-xs bg-secondary rounded-lg border-0 font-medium"
        >
          {Object.entries(SPACES).map(([key, s]) => (
            <option key={key} value={key}>
              {s.shortName}
            </option>
          ))}
        </select>
        <ToggleButton
          pressed={compareKey !== null}
          onPressedChange={() => {
            if (compareKey) {
              setCompareKey(null);
            } else {
              // Pick a good default comparison
              setCompareKey(spaceKey === 'torus' ? 'wedge' : 'torus');
            }
          }}
        >
          <ArrowLeftRight className="inline w-3 h-3 mr-1" />
          Compare
        </ToggleButton>
        {compareKey && (
          <select
            value={compareKey}
            onChange={(e) => {
              setCompareKey(e.target.value);
              setSelectedCell(null);
            }}
            className="px-3 py-1.5 text-xs bg-secondary rounded-lg border-0 font-medium"
          >
            {Object.entries(SPACES)
              .filter(([key]) => key !== spaceKey)
              .map(([key, s]) => (
                <option key={key} value={key}>
                  {s.shortName}
                </option>
              ))}
          </select>
        )}
      </div>

      {/* Canvas */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="w-full cursor-pointer"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredCell(null)}
          onClick={handleCanvasClick}
        />
      </div>

      {/* Info panel */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-card rounded-lg p-4 shadow-sm">
          <div className="text-xs text-muted-foreground mb-1">Ring structure</div>
          <div className="font-mono text-sm text-foreground">
            {space.ringDescription}
          </div>
        </div>
        <div className="bg-card rounded-lg p-4 shadow-sm">
          <div className="text-xs text-muted-foreground mb-1">
            {selectedCell
              ? `Product: ${space.generators[selectedCell.row].name} \u222A ${space.generators[selectedCell.col].name}`
              : 'Click a cell for details'}
          </div>
          <div className="text-sm text-foreground/80">
            {selectedCell
              ? space.productDescriptions[selectedCell.row][selectedCell.col]
              : 'Hover over cells to preview, click to select and see geometric meaning.'}
          </div>
        </div>
      </div>

      {/* Generator legend */}
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
        {space.generators.map((g, i) => (
          <span key={i} className="flex items-center gap-1">
            <span className="font-serif font-semibold text-module">
              {g.name}
            </span>
            <span>deg {g.degree}: {g.description}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
