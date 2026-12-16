'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { STANDARD_MODEL_PARTICLES, formatMass } from '@/lib/particle-physics/particles';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { Particle } from '@/lib/particle-physics/types';
import { fillMathText } from '@/lib/math-text';
import { useWheelZoom } from '@/hooks/useWheelZoom';

/**
 * QuantumNumberTable -- A complete reference table of every Standard Model
 * particle and its quantum numbers, drawn entirely on a <canvas>.
 * Click column headers to sort.  Rows are grouped by particle type.
 */

const WIDTH = 800;
const HEIGHT = 640;

const TYPE_BG: Record<string, string> = {
  quark: 'rgba(244, 63, 94, 0.08)',
  lepton: 'rgba(59, 130, 246, 0.08)',
  gauge_boson: 'rgba(245, 158, 11, 0.08)',
  scalar_boson: 'rgba(16, 185, 129, 0.08)',
};

const TYPE_ACCENT: Record<string, string> = {
  quark: PARTICLE_COLORS.quark,
  lepton: PARTICLE_COLORS.lepton,
  gauge_boson: PARTICLE_COLORS.gaugeBoson,
  scalar_boson: PARTICLE_COLORS.higgs,
};

const TYPE_LABEL: Record<string, string> = {
  quark: 'Quarks',
  lepton: 'Leptons',
  gauge_boson: 'Gauge Bosons',
  scalar_boson: 'Scalar Boson',
};

interface Column {
  key: string;
  label: string;
  symbol: string;
  width: number;
  getValue: (p: Particle) => number | string;
  format: (v: number | string) => string;
}

const COLUMNS: Column[] = [
  {
    key: 'name',
    label: 'Name',
    symbol: '',
    width: 120,
    getValue: (p) => p.name,
    format: (v) => String(v),
  },
  {
    key: 'symbol',
    label: 'Symbol',
    symbol: '',
    width: 55,
    getValue: (p) => p.symbol,
    format: (v) => String(v),
  },
  {
    key: 'charge',
    label: 'Charge',
    symbol: 'Q',
    width: 62,
    getValue: (p) => p.charge,
    format: formatFrac,
  },
  {
    key: 'baryonNumber',
    label: 'Baryon',
    symbol: 'B',
    width: 60,
    getValue: (p) => p.baryonNumber,
    format: formatFrac,
  },
  {
    key: 'leptonNumber',
    label: 'Lepton',
    symbol: 'L',
    width: 56,
    getValue: (p) => p.leptonNumber,
    format: formatFrac,
  },
  {
    key: 'strangeness',
    label: 'Strange',
    symbol: 'S',
    width: 58,
    getValue: (p) => p.strangeness,
    format: formatFrac,
  },
  {
    key: 'charm',
    label: 'Charm',
    symbol: 'C',
    width: 54,
    getValue: (p) => p.charm,
    format: formatFrac,
  },
  {
    key: 'bottomness',
    label: 'Bottom',
    symbol: 'B\u0303',
    width: 56,
    getValue: (p) => p.bottomness,
    format: formatFrac,
  },
  {
    key: 'topness',
    label: 'Top',
    symbol: 'T',
    width: 46,
    getValue: (p) => p.topness,
    format: formatFrac,
  },
  {
    key: 'spin',
    label: 'Spin',
    symbol: 'J',
    width: 46,
    getValue: (p) => p.spin,
    format: formatFrac,
  },
  {
    key: 'mass',
    label: 'Mass',
    symbol: '',
    width: 90,
    getValue: (p) => p.mass,
    format: (v) => formatMass(Number(v)),
  },
];

// Layout
const TABLE_X = 12;
const TABLE_Y = 52;
const HEADER_H = 38;
const ROW_H = 28;
const GROUP_HEADER_H = 24;
const BOTTOM_FADE_H = 40;

export function QuantumNumberTable() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [sortCol, setSortCol] = useState<string>('');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedRow, setSelectedRow] = useState<string | null>(null);
  const [scrollY, setScrollY] = useState(0);
  const [hoverCol, setHoverCol] = useState<string | null>(null);

  // Build sorted/grouped particle list
  const particles = [...STANDARD_MODEL_PARTICLES];
  if (sortCol) {
    const col = COLUMNS.find((c) => c.key === sortCol);
    if (col) {
      particles.sort((a, b) => {
        const va = col.getValue(a);
        const vb = col.getValue(b);
        if (typeof va === 'string' && typeof vb === 'string') {
          return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
        }
        return sortAsc ? (va as number) - (vb as number) : (vb as number) - (va as number);
      });
    }
  }

  // Group by type for display
  const typeOrder = ['quark', 'lepton', 'gauge_boson', 'scalar_boson'];
  const grouped: { type: string; particles: Particle[] }[] = [];
  if (!sortCol) {
    // Default grouping
    for (const tp of typeOrder) {
      const ps = particles.filter((p) => p.type === tp);
      if (ps.length > 0) grouped.push({ type: tp, particles: ps });
    }
  } else {
    // When sorting, show flat list
    grouped.push({ type: '', particles });
  }

  const totalTableW = COLUMNS.reduce((s, c) => s + c.width, 0);

  const getCanvasCoords = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (WIDTH / rect.width),
        y: (e.clientY - rect.top) * (HEIGHT / rect.height),
      };
    },
    [],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);

      // Header click -> sort
      if (y >= TABLE_Y && y <= TABLE_Y + HEADER_H) {
        let cx = TABLE_X;
        for (const col of COLUMNS) {
          if (x >= cx && x <= cx + col.width) {
            if (sortCol === col.key) {
              setSortAsc((a) => !a);
            } else {
              setSortCol(col.key);
              setSortAsc(true);
            }
            return;
          }
          cx += col.width;
        }
        return;
      }

      // Row click -> select
      let ry = TABLE_Y + HEADER_H - scrollY;
      for (const group of grouped) {
        if (group.type) ry += GROUP_HEADER_H;
        for (const p of group.particles) {
          if (y >= ry && y < ry + ROW_H) {
            setSelectedRow((prev) => (prev === p.id ? null : p.id));
            return;
          }
          ry += ROW_H;
        }
      }
    },
    [getCanvasCoords, sortCol, grouped, scrollY],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);
      if (y >= TABLE_Y && y <= TABLE_Y + HEADER_H) {
        let cx = TABLE_X;
        for (const col of COLUMNS) {
          if (x >= cx && x <= cx + col.width) {
            setHoverCol(col.key);
            return;
          }
          cx += col.width;
        }
      }
      setHoverCol(null);
    },
    [getCanvasCoords],
  );

  // Rows scroll inside the canvas; at the top or bottom the page scrolls instead.
  const contentH = grouped.reduce((h, g) => h + (g.type ? GROUP_HEADER_H : 0) + g.particles.length * ROW_H, 0);
  const maxScroll = Math.max(0, contentH - (HEIGHT - TABLE_Y - HEADER_H - BOTTOM_FADE_H));
  useWheelZoom(
    canvasRef,
    ({ deltaY }) => {
      const next = Math.min(maxScroll, Math.max(0, scrollY + deltaY * 0.5));
      if (next === scrollY) return false;
      setScrollY(next);
      return true;
    },
    { pinch: false },
  );
  useEffect(() => {
    if (scrollY > maxScroll) setScrollY(maxScroll);
  }, [scrollY, maxScroll]);

  // --- Render loop ---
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
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 16px sans-serif';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText('Quantum Number Reference Table', 14, 14);

      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Click a column header to sort. Click a row to highlight it.', 14, 34);

      // Clip to table area
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, TABLE_Y, WIDTH, HEIGHT - TABLE_Y);
      ctx.clip();

      // --- Column headers ---
      let cx = TABLE_X;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(TABLE_X, TABLE_Y, totalTableW, HEADER_H);

      for (const col of COLUMNS) {
        const isSort = sortCol === col.key;
        const isHover = hoverCol === col.key;

        if (isHover) {
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(cx, TABLE_Y, col.width, HEADER_H);
        }

        ctx.fillStyle = isSort ? '#60a5fa' : 'rgba(255,255,255,0.7)';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(col.label, cx + col.width / 2, TABLE_Y + 6);

        if (col.symbol) {
          ctx.fillStyle = isSort ? '#93c5fd' : 'rgba(255,255,255,0.4)';
          ctx.font = 'italic 11px serif';
          ctx.fillText(col.symbol, cx + col.width / 2, TABLE_Y + 20);
        }

        if (isSort) {
          ctx.fillStyle = '#60a5fa';
          ctx.font = '10px sans-serif';
          ctx.fillText(sortAsc ? '\u25B2' : '\u25BC', cx + col.width / 2 + 20, TABLE_Y + 14);
        }

        cx += col.width;
      }

      // Header bottom border
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(TABLE_X, TABLE_Y + HEADER_H);
      ctx.lineTo(TABLE_X + totalTableW, TABLE_Y + HEADER_H);
      ctx.stroke();

      // --- Rows ---
      let ry = TABLE_Y + HEADER_H - scrollY;

      for (const group of grouped) {
        // Group header
        if (group.type) {
          const accent = TYPE_ACCENT[group.type] || '#888';

          ctx.fillStyle = TYPE_BG[group.type] || 'rgba(255,255,255,0.03)';
          ctx.fillRect(TABLE_X, ry, totalTableW, GROUP_HEADER_H);

          ctx.fillStyle = accent;
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(TYPE_LABEL[group.type] || group.type, TABLE_X + 10, ry + GROUP_HEADER_H / 2);

          // Colored left strip
          ctx.fillStyle = accent;
          ctx.fillRect(TABLE_X, ry, 3, GROUP_HEADER_H);

          ry += GROUP_HEADER_H;
        }

        for (let pi = 0; pi < group.particles.length; pi++) {
          const p = group.particles[pi];
          const isSelected = selectedRow === p.id;

          // Row background
          if (isSelected) {
            const accent = TYPE_ACCENT[p.type] || '#888';
            ctx.fillStyle = accent + '33';
            ctx.fillRect(TABLE_X, ry, totalTableW, ROW_H);

            // Selected border
            ctx.strokeStyle = accent + '88';
            ctx.lineWidth = 1;
            ctx.strokeRect(TABLE_X, ry, totalTableW, ROW_H);
          } else if (pi % 2 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.02)';
            ctx.fillRect(TABLE_X, ry, totalTableW, ROW_H);
          }

          // Type color strip
          if (!group.type) {
            const accent = TYPE_ACCENT[p.type] || '#888';
            ctx.fillStyle = accent + '66';
            ctx.fillRect(TABLE_X, ry, 3, ROW_H);
          }

          // Cell values
          let cellX = TABLE_X;
          for (const col of COLUMNS) {
            const val = col.getValue(p);
            const formatted = col.format(val);

            if (col.key === 'name') {
              ctx.fillStyle = 'rgba(255,255,255,0.85)';
              ctx.font = '11px sans-serif';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(formatted, cellX + 10, ry + ROW_H / 2);
            } else if (col.key === 'symbol') {
              const accent = TYPE_ACCENT[p.type] || '#aaa';
              ctx.fillStyle = accent;
              ctx.font = 'bold 12px serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              fillMathText(ctx, formatted, cellX + col.width / 2, ry + ROW_H / 2);
            } else if (col.key === 'mass') {
              ctx.fillStyle = 'rgba(255,255,255,0.55)';
              ctx.font = '10px monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(formatted, cellX + col.width / 2, ry + ROW_H / 2);
            } else {
              // Quantum number
              const numVal = Number(val);
              const isZero = Math.abs(numVal) < 1e-9;
              ctx.fillStyle = isZero ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.85)';
              ctx.font = isZero ? '10px monospace' : 'bold 11px monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(
                isZero ? '0' : formatted,
                cellX + col.width / 2,
                ry + ROW_H / 2,
              );
            }

            cellX += col.width;
          }

          ry += ROW_H;
        }
      }

      // Bottom fade
      ctx.restore();
      const fadeH = BOTTOM_FADE_H;
      const fade = ctx.createLinearGradient(0, HEIGHT - fadeH, 0, HEIGHT);
      fade.addColorStop(0, 'rgba(10, 10, 26, 0)');
      fade.addColorStop(1, 'rgba(10, 10, 26, 1)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, HEIGHT - fadeH, WIDTH, fadeH);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [grouped, sortCol, sortAsc, selectedRow, scrollY, hoverCol]);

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
    </div>
  );
}

// --- Helpers ---

function formatFrac(v: number | string): string {
  const n = Number(v);
  if (Math.abs(n) < 1e-9) return '0';
  if (Number.isInteger(n)) return n > 0 ? `+${n}` : `${n}`;

  // Common fractions
  const thirds = Math.round(n * 3);
  if (Math.abs(thirds / 3 - n) < 1e-9) {
    const sign = thirds > 0 ? '+' : '\u2212';
    return `${sign}${Math.abs(thirds)}/3`;
  }

  const halves = Math.round(n * 2);
  if (Math.abs(halves / 2 - n) < 1e-9) {
    if (halves === 1) return '1/2';
    if (halves === -1) return '\u22121/2';
    const sign = halves > 0 ? '+' : '\u2212';
    return `${sign}${Math.abs(halves)}/2`;
  }

  return n.toFixed(2);
}
