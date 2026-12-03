'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { drawPropagator, drawVertex } from '@/lib/particle-physics/feynman';
import { PropagatorType } from '@/lib/particle-physics/types';
import { fillMathText } from '@/lib/math-text';

const WIDTH = 700;
const HEIGHT = 520;

interface VertexRule {
  id: string;
  name: string;
  force: 'QED' | 'QCD' | 'Weak' | 'Higgs';
  legs: { type: PropagatorType; label: string; angle: number }[];
  explanation: string;
}

const FORCE_COLORS: Record<string, string> = {
  QED: '#3b82f6',
  QCD: '#ef4444',
  Weak: '#a855f7',
  Higgs: '#10b981',
};

const LEG_COLORS: Record<string, string> = {
  fermion: '#ffffff',
  photon: '#3b82f6',
  gluon: '#ef4444',
  weak_boson: '#a855f7',
  higgs: '#10b981',
  scalar: '#10b981',
};

const VERTEX_RULES: VertexRule[] = [
  // QED
  {
    id: 'qed-ffg',
    name: 'f-f-\u03B3',
    force: 'QED',
    legs: [
      { type: 'fermion', label: 'f', angle: (5 * Math.PI) / 4 },
      { type: 'fermion', label: 'f', angle: (7 * Math.PI) / 4 },
      { type: 'photon', label: '\u03B3', angle: Math.PI / 2 },
    ],
    explanation:
      'QED vertex: a charged fermion emits or absorbs a photon. Coupling strength \u03B1 \u2248 1/137. Conserves charge, lepton number, and baryon number.',
  },
  // QCD
  {
    id: 'qcd-qqg',
    name: 'q-q-g',
    force: 'QCD',
    legs: [
      { type: 'fermion', label: 'q', angle: (5 * Math.PI) / 4 },
      { type: 'fermion', label: 'q', angle: (7 * Math.PI) / 4 },
      { type: 'gluon', label: 'g', angle: Math.PI / 2 },
    ],
    explanation:
      'QCD vertex: a quark emits or absorbs a gluon, changing its color charge. Coupling \u03B1s ~ 0.12 at the Z mass. Only quarks (not leptons) participate.',
  },
  {
    id: 'qcd-ggg',
    name: 'g-g-g',
    force: 'QCD',
    legs: [
      { type: 'gluon', label: 'g', angle: (7 * Math.PI) / 6 },
      { type: 'gluon', label: 'g', angle: (11 * Math.PI) / 6 },
      { type: 'gluon', label: 'g', angle: Math.PI / 2 },
    ],
    explanation:
      'Triple gluon vertex: gluons carry color charge and self-interact. This non-abelian coupling is responsible for asymptotic freedom and confinement.',
  },
  {
    id: 'qcd-gggg',
    name: 'g-g-g-g',
    force: 'QCD',
    legs: [
      { type: 'gluon', label: 'g', angle: (3 * Math.PI) / 4 },
      { type: 'gluon', label: 'g', angle: (5 * Math.PI) / 4 },
      { type: 'gluon', label: 'g', angle: (7 * Math.PI) / 4 },
      { type: 'gluon', label: 'g', angle: Math.PI / 4 },
    ],
    explanation:
      'Quartic gluon vertex: four gluons meet at a single point. Another consequence of the non-abelian SU(3) gauge symmetry of QCD.',
  },
  // Weak
  {
    id: 'weak-ffW',
    name: 'f-f\u2032-W',
    force: 'Weak',
    legs: [
      { type: 'fermion', label: 'f', angle: (5 * Math.PI) / 4 },
      { type: 'fermion', label: "f\u2032", angle: (7 * Math.PI) / 4 },
      { type: 'weak_boson', label: 'W^{\u00B1}', angle: Math.PI / 2 },
    ],
    explanation:
      'Charged-current weak vertex: a W boson changes a fermion\u2019s flavor (e.g. u \u2194 d, e \u2194 \u03BD_e). Responsible for beta decay. Coupling g_W \u2248 0.65.',
  },
  {
    id: 'weak-ffZ',
    name: 'f-f-Z',
    force: 'Weak',
    legs: [
      { type: 'fermion', label: 'f', angle: (5 * Math.PI) / 4 },
      { type: 'fermion', label: 'f', angle: (7 * Math.PI) / 4 },
      { type: 'weak_boson', label: 'Z\u2070', angle: Math.PI / 2 },
    ],
    explanation:
      'Neutral-current weak vertex: a Z boson couples to all fermions without changing flavor. Mediates neutrino scattering and parity violation.',
  },
  // Higgs
  {
    id: 'higgs-ffH',
    name: 'f-f-H',
    force: 'Higgs',
    legs: [
      { type: 'fermion', label: 'f', angle: (5 * Math.PI) / 4 },
      { type: 'fermion', label: 'f', angle: (7 * Math.PI) / 4 },
      { type: 'higgs', label: 'H', angle: Math.PI / 2 },
    ],
    explanation:
      'Yukawa coupling: the Higgs boson couples to fermions proportional to their mass. Top quark has the strongest coupling (y_t \u2248 1).',
  },
  {
    id: 'higgs-WWH',
    name: 'W-W-H',
    force: 'Higgs',
    legs: [
      { type: 'weak_boson', label: 'W', angle: (5 * Math.PI) / 4 },
      { type: 'weak_boson', label: 'W', angle: (7 * Math.PI) / 4 },
      { type: 'higgs', label: 'H', angle: Math.PI / 2 },
    ],
    explanation:
      'Higgs-W coupling: the Higgs field gives mass to the W bosons through electroweak symmetry breaking. Coupling proportional to M_W\u00B2.',
  },
  {
    id: 'higgs-ZZH',
    name: 'Z-Z-H',
    force: 'Higgs',
    legs: [
      { type: 'weak_boson', label: 'Z', angle: (5 * Math.PI) / 4 },
      { type: 'weak_boson', label: 'Z', angle: (7 * Math.PI) / 4 },
      { type: 'higgs', label: 'H', angle: Math.PI / 2 },
    ],
    explanation:
      'Higgs-Z coupling: identical mechanism to W coupling. The Z boson acquires mass via the Higgs mechanism. Coupling proportional to M_Z\u00B2.',
  },
];

/** Layout: 3 columns x 3 rows grid */
const COLS = 3;
const CELL_W = (WIDTH - 40) / COLS;
const CELL_H = 110;
const GRID_TOP = 65;
const GRID_LEFT = 20;
const LEG_LEN = 36;

/**
 * VertexRuleExplorer -- Interactive reference for allowed Standard Model vertices.
 * Grouped by force: QED, QCD, Weak, Higgs. Click any vertex to see its explanation.
 */
export function VertexRuleExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>('qed-ffg');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  /** Get the grid cell center for a given rule index */
  const getCellCenter = useCallback((index: number) => {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    return {
      cx: GRID_LEFT + col * CELL_W + CELL_W / 2,
      cy: GRID_TOP + row * CELL_H + CELL_H / 2 - 5,
    };
  }, []);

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
    []
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);
      for (let i = 0; i < VERTEX_RULES.length; i++) {
        const { cx, cy } = getCellCenter(i);
        if (Math.abs(x - cx) < CELL_W / 2 && Math.abs(y - cy) < CELL_H / 2) {
          setSelectedId(VERTEX_RULES[i].id);
          return;
        }
      }
    },
    [getCanvasCoords, getCellCenter]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);
      let found: string | null = null;
      for (let i = 0; i < VERTEX_RULES.length; i++) {
        const { cx, cy } = getCellCenter(i);
        if (Math.abs(x - cx) < CELL_W / 2 && Math.abs(y - cy) < CELL_H / 2) {
          found = VERTEX_RULES[i].id;
          break;
        }
      }
      setHoveredId(found);
    },
    [getCanvasCoords, getCellCenter]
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
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Standard Model Vertex Rules', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Click a vertex to see its explanation', 16, 48);

      // Draw each vertex rule in the grid
      for (let i = 0; i < VERTEX_RULES.length; i++) {
        const rule = VERTEX_RULES[i];
        const { cx, cy } = getCellCenter(i);
        const forceColor = FORCE_COLORS[rule.force];
        const isSelected = rule.id === selectedId;
        const isHovered = rule.id === hoveredId;

        // Cell background
        if (isSelected) {
          ctx.fillStyle = forceColor + '18';
          ctx.strokeStyle = forceColor + '55';
          ctx.lineWidth = 1.5;
          const pad = 6;
          ctx.beginPath();
          ctx.roundRect(cx - CELL_W / 2 + pad, cy - CELL_H / 2 + pad, CELL_W - pad * 2, CELL_H - pad * 2, 6);
          ctx.fill();
          ctx.stroke();
        } else if (isHovered) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
          const pad = 6;
          ctx.beginPath();
          ctx.roundRect(cx - CELL_W / 2 + pad, cy - CELL_H / 2 + pad, CELL_W - pad * 2, CELL_H - pad * 2, 6);
          ctx.fill();
        }

        // Draw legs from center
        for (const leg of rule.legs) {
          const endX = cx + LEG_LEN * Math.cos(leg.angle);
          const endY = cy - LEG_LEN * Math.sin(leg.angle);
          const color = LEG_COLORS[leg.type] || '#ffffff';
          drawPropagator(ctx, cx, cy, endX, endY, leg.type, color, 2);

          // Leg label
          const labelDist = LEG_LEN + 14;
          const lx = cx + labelDist * Math.cos(leg.angle);
          const ly = cy - labelDist * Math.sin(leg.angle);
          ctx.fillStyle = color;
          ctx.font = '10px serif';
          ctx.textAlign = 'center';
          fillMathText(ctx, leg.label, lx, ly + 4);
          ctx.textAlign = 'left';
        }

        // Center vertex dot (pulsing if selected)
        const dotR = isSelected ? 4.5 + 1.2 * Math.sin(time * 4) : 4;
        drawVertex(ctx, cx, cy, dotR, forceColor);

        // Vertex name
        ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.6)';
        ctx.font = isSelected ? 'bold 11px monospace' : '11px monospace';
        ctx.textAlign = 'center';
        fillMathText(ctx, rule.name, cx, cy + CELL_H / 2 - 14);
        ctx.textAlign = 'left';

        // Force badge
        ctx.fillStyle = forceColor + '99';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        fillMathText(ctx, rule.force, cx, cy - CELL_H / 2 + 18);
        ctx.textAlign = 'left';
      }

      // Explanation panel at bottom
      const selected = VERTEX_RULES.find((r) => r.id === selectedId);
      if (selected) {
        const panelY = GRID_TOP + Math.ceil(VERTEX_RULES.length / COLS) * CELL_H + 10;
        const forceColor = FORCE_COLORS[selected.force];

        // Panel background
        ctx.fillStyle = forceColor + '0d';
        ctx.strokeStyle = forceColor + '40';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(16, panelY, WIDTH - 32, 68, 6);
        ctx.fill();
        ctx.stroke();

        // Vertex name
        ctx.fillStyle = forceColor;
        ctx.font = 'bold 13px sans-serif';
        fillMathText(ctx, selected.name + '  \u2014  ' + selected.force, 28, panelY + 20);

        // Explanation text (word-wrap)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '11px sans-serif';
        const words = selected.explanation.split(' ');
        let line = '';
        let lineY = panelY + 38;
        const maxW = WIDTH - 60;
        for (const word of words) {
          const test = line + word + ' ';
          if (ctx.measureText(test).width > maxW && line.length > 0) {
            fillMathText(ctx, line.trim(), 28, lineY);
            line = word + ' ';
            lineY += 15;
          } else {
            line = test;
          }
        }
        if (line.trim()) fillMathText(ctx, line.trim(), 28, lineY);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [selectedId, hoveredId, getCellCenter]);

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
