'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { checkConservation } from '@/lib/particle-physics/conservation';
import { getParticle } from '@/lib/particle-physics/particles';
import { ConservationResult } from '@/lib/particle-physics/types';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { useTouchAsMouse, type ClientPoint } from '@/hooks/useTouchDrag';

/**
 * ConservationChecker -- Drag particles into reactant/product zones and
 * verify quantum-number conservation in real time.  A palette of common
 * particles sits on the left; two drop zones ("Reactants" / "Products")
 * are on the right.  A results table below shows charge, baryon number,
 * lepton number, strangeness, etc.
 */

const WIDTH = 780;
const HEIGHT = 620;

// Palette particles (common ones the user will want to drag)
const PALETTE_IDS = [
  'up', 'down', 'charm', 'strange', 'top', 'bottom',
  'electron', 'electron-neutrino', 'muon', 'muon-neutrino',
  'tau', 'tau-neutrino',
  'photon', 'gluon', 'w-boson', 'z-boson', 'higgs',
];

interface DroppedParticle {
  id: string;
  uid: number; // unique instance id
}

const TYPE_COLOR: Record<string, string> = {
  quark: PARTICLE_COLORS.quark,
  lepton: PARTICLE_COLORS.lepton,
  gauge_boson: PARTICLE_COLORS.gaugeBoson,
  scalar_boson: PARTICLE_COLORS.higgs,
};

export function ConservationChecker() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [reactants, setReactants] = useState<DroppedParticle[]>([]);
  const [products, setProducts] = useState<DroppedParticle[]>([]);
  const [result, setResult] = useState<ConservationResult | null>(null);
  const [dragging, setDragging] = useState<{ id: string; x: number; y: number } | null>(null);
  const [hoverZone, setHoverZone] = useState<'reactants' | 'products' | null>(null);
  const [nextUid, setNextUid] = useState(1);
  const [isWeak, setIsWeak] = useState(false);

  // Layout constants
  const PALETTE_X = 10;
  const PALETTE_W = 140;
  const ZONE_GAP = 16;
  const ZONE_X = PALETTE_X + PALETTE_W + ZONE_GAP;
  const ZONE_W = (WIDTH - ZONE_X - 20) / 2 - 6;
  const ZONE_Y = 50;
  const ZONE_H = 220;
  const REACT_X = ZONE_X;
  const PROD_X = ZONE_X + ZONE_W + 12;
  const TABLE_Y = ZONE_Y + ZONE_H + 30;

  // Recompute conservation result whenever reactants/products change
  useEffect(() => {
    if (reactants.length === 0 && products.length === 0) {
      setResult(null);
      return;
    }
    const r = checkConservation(
      reactants.map((p) => p.id),
      products.map((p) => p.id),
      isWeak,
    );
    setResult(r);
  }, [reactants, products, isWeak]);

  // Canvas coordinate helper
  const getCanvasCoords = useCallback(
    (e: ClientPoint) => {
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

  // --- Mouse handlers ---
  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);

      // Check palette hit
      const palY0 = ZONE_Y;
      const rowH = 28;
      for (let i = 0; i < PALETTE_IDS.length; i++) {
        const row = i;
        const py = palY0 + row * rowH + 14;
        if (x >= PALETTE_X && x <= PALETTE_X + PALETTE_W && y >= py - 12 && y <= py + 12) {
          setDragging({ id: PALETTE_IDS[i], x, y });
          return;
        }
      }

      // Check zone hits for removing particles
      const tryRemove = (
        zoneX: number,
        particles: DroppedParticle[],
        setter: React.Dispatch<React.SetStateAction<DroppedParticle[]>>,
      ) => {
        const cols = 4;
        const cellW = ZONE_W / cols;
        const cellH = 36;
        for (let i = 0; i < particles.length; i++) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const cx = zoneX + col * cellW + cellW / 2;
          const cy = ZONE_Y + 30 + row * cellH + 14;
          if (Math.abs(x - cx) < cellW / 2 && Math.abs(y - cy) < 16) {
            setter((prev) => prev.filter((_, idx) => idx !== i));
            return true;
          }
        }
        return false;
      };

      // Right-click or just click to remove
      if (!tryRemove(REACT_X, reactants, setReactants)) {
        tryRemove(PROD_X, products, setProducts);
      }
    },
    [getCanvasCoords, reactants, products, PALETTE_X, PALETTE_W, ZONE_Y, REACT_X, PROD_X, ZONE_W],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!dragging) return;
      const { x, y } = getCanvasCoords(e);
      setDragging((prev) => (prev ? { ...prev, x, y } : null));

      // Determine hover zone
      if (x >= REACT_X && x <= REACT_X + ZONE_W && y >= ZONE_Y && y <= ZONE_Y + ZONE_H) {
        setHoverZone('reactants');
      } else if (x >= PROD_X && x <= PROD_X + ZONE_W && y >= ZONE_Y && y <= ZONE_Y + ZONE_H) {
        setHoverZone('products');
      } else {
        setHoverZone(null);
      }
    },
    [dragging, getCanvasCoords, REACT_X, PROD_X, ZONE_W, ZONE_Y, ZONE_H],
  );

  useTouchAsMouse(canvasRef, {
    grabs: (at) => {
      const { x, y } = getCanvasCoords(at);
      return x >= PALETTE_X && x <= PALETTE_X + PALETTE_W && PALETTE_IDS.some((_, i) => Math.abs(y - (ZONE_Y + i * 28 + 14)) <= 12);
    },
  });

  const handleMouseUp = useCallback(() => {
    if (!dragging) return;
    if (hoverZone === 'reactants') {
      setReactants((prev) => [...prev, { id: dragging.id, uid: nextUid }]);
      setNextUid((n) => n + 1);
    } else if (hoverZone === 'products') {
      setProducts((prev) => [...prev, { id: dragging.id, uid: nextUid }]);
      setNextUid((n) => n + 1);
    }
    setDragging(null);
    setHoverZone(null);
  }, [dragging, hoverZone, nextUid]);

  const handleReset = useCallback(() => {
    setReactants([]);
    setProducts([]);
    setResult(null);
  }, []);

  // --- Render loop ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let t = 0;

    const draw = () => {
      t += 0.014;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 16px sans-serif';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText('Conservation Law Checker', 14, 14);

      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Drag particles into Reactants / Products. Click a placed particle to remove it.', 14, 34);

      // --- Palette ---
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      roundRect(ctx, PALETTE_X, ZONE_Y, PALETTE_W, ZONE_H + 210, 8, true, true);

      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Particle Palette', PALETTE_X + PALETTE_W / 2, ZONE_Y + 4);

      const rowH = 28;
      for (let i = 0; i < PALETTE_IDS.length; i++) {
        const p = getParticle(PALETTE_IDS[i]);
        if (!p) continue;
        const py = ZONE_Y + 22 + i * rowH;
        const color = TYPE_COLOR[p.type] || '#888';

        // Circle
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(PALETTE_X + 22, py + 5, 8, 0, Math.PI * 2);
        ctx.fill();

        // Symbol in circle
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fillMathText(ctx, p.symbol, PALETTE_X + 22, py + 5);

        // Name
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.name, PALETTE_X + 36, py + 5);
      }

      // --- Drop Zones ---
      const drawZone = (
        x: number,
        label: string,
        particles: DroppedParticle[],
        highlighted: boolean,
        borderColor: string,
      ) => {
        ctx.fillStyle = highlighted ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = highlighted ? borderColor : 'rgba(255,255,255,0.15)';
        ctx.lineWidth = highlighted ? 2 : 1;
        roundRect(ctx, x, ZONE_Y, ZONE_W, ZONE_H, 8, true, true);

        ctx.fillStyle = borderColor;
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(label, x + ZONE_W / 2, ZONE_Y + 6);

        // Draw particles in zone
        const cols = 4;
        const cellW = ZONE_W / cols;
        const cellH = 36;
        for (let i = 0; i < particles.length; i++) {
          const p = getParticle(particles[i].id);
          if (!p) continue;
          const col = i % cols;
          const row = Math.floor(i / cols);
          const cx = x + col * cellW + cellW / 2;
          const cy = ZONE_Y + 30 + row * cellH + 14;
          const color = TYPE_COLOR[p.type] || '#888';

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(cx, cy, 12, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fff';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          fillMathText(ctx, p.symbol, cx, cy);

          // Tiny name below
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.font = '8px sans-serif';
          ctx.fillText(p.name.split(' ')[0], cx, cy + 18);
        }

        if (particles.length === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.15)';
          ctx.font = '11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('Drop here', x + ZONE_W / 2, ZONE_Y + ZONE_H / 2);
        }
      };

      drawZone(REACT_X, 'Reactants', reactants, hoverZone === 'reactants', '#3b82f6');
      drawZone(PROD_X, 'Products', products, hoverZone === 'products', '#10b981');

      // Arrow between zones
      const arrowX = REACT_X + ZONE_W + 6;
      const arrowY = ZONE_Y + ZONE_H / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('\u2192', arrowX, arrowY);

      // --- Results Table ---
      if (result) {
        const tableX = ZONE_X;
        const tableW = WIDTH - ZONE_X - 16;
        const rowH2 = 26;
        const cols = ['Quantum Number', 'Before', 'After', 'Status'];
        const colW = [tableW * 0.35, tableW * 0.2, tableW * 0.2, tableW * 0.25];

        // Overall verdict banner
        const verdictY = TABLE_Y - 4;
        const isAllowed = result.conserved;
        const glowAlpha = 0.15 + 0.08 * Math.sin(t * 3);

        ctx.fillStyle = isAllowed
          ? `rgba(16, 185, 129, ${glowAlpha})`
          : `rgba(239, 68, 68, ${glowAlpha})`;
        roundRect(ctx, tableX, verdictY, tableW, 28, 6, true, false);

        ctx.fillStyle = isAllowed ? '#10b981' : '#ef4444';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          isAllowed ? '\u2714  Reaction ALLOWED' : '\u2718  Reaction FORBIDDEN',
          tableX + tableW / 2,
          verdictY + 14,
        );

        // Table header
        const headerY = verdictY + 36;
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(tableX, headerY, tableW, rowH2);

        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = 'bold 11px sans-serif';
        ctx.textBaseline = 'middle';
        let cx = tableX;
        for (let c = 0; c < cols.length; c++) {
          ctx.textAlign = c === 0 ? 'left' : 'center';
          ctx.fillText(cols[c], c === 0 ? cx + 8 : cx + colW[c] / 2, headerY + rowH2 / 2);
          cx += colW[c];
        }

        // Data rows
        const quantumKeys: { key: string; label: string; symbol: string }[] = [
          { key: 'charge', label: 'Electric Charge', symbol: 'Q' },
          { key: 'baryonNumber', label: 'Baryon Number', symbol: 'B' },
          { key: 'leptonNumber', label: 'Lepton Number', symbol: 'L' },
          { key: 'strangeness', label: 'Strangeness', symbol: 'S' },
          { key: 'charm', label: 'Charm', symbol: 'C' },
          { key: 'bottomness', label: 'Bottomness', symbol: 'B\u0303' },
          { key: 'topness', label: 'Topness', symbol: 'T' },
        ];

        for (let r = 0; r < quantumKeys.length; r++) {
          const qk = quantumKeys[r];
          const entry = (result as unknown as Record<string, { before: number; after: number; conserved: boolean }>)[qk.key];
          if (!entry) continue;

          const ry = headerY + rowH2 + r * rowH2;

          // Alternating row bg
          if (r % 2 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.03)';
            ctx.fillRect(tableX, ry, tableW, rowH2);
          }

          cx = tableX;

          // Name column
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.font = '11px sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${qk.symbol}  ${qk.label}`, cx + 8, ry + rowH2 / 2);
          cx += colW[0];

          // Before
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.font = '12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(formatQN(entry.before), cx + colW[1] / 2, ry + rowH2 / 2);
          cx += colW[1];

          // After
          ctx.fillText(formatQN(entry.after), cx + colW[2] / 2, ry + rowH2 / 2);
          cx += colW[2];

          // Status
          ctx.fillStyle = entry.conserved ? '#10b981' : '#ef4444';
          ctx.font = 'bold 14px sans-serif';
          ctx.fillText(entry.conserved ? '\u2714' : '\u2718', cx + colW[3] / 2, ry + rowH2 / 2);
        }

        // Energy row
        const energyRowY = headerY + rowH2 + quantumKeys.length * rowH2;
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.fillRect(tableX, energyRowY, tableW, rowH2);

        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('Energy / Mass', tableX + 8, energyRowY + rowH2 / 2);

        ctx.fillStyle = result.energy.valid ? '#10b981' : '#f59e0b';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          result.energy.message,
          tableX + colW[0] + (tableW - colW[0]) / 2,
          energyRowY + rowH2 / 2,
        );
      }

      // --- Dragging ghost ---
      if (dragging) {
        const p = getParticle(dragging.id);
        if (p) {
          ctx.globalAlpha = 0.75;
          const color = TYPE_COLOR[p.type] || '#888';
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(dragging.x, dragging.y, 14, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fff';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          fillMathText(ctx, p.symbol, dragging.x, dragging.y);
          ctx.globalAlpha = 1;
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [reactants, products, result, dragging, hoverZone, isWeak, REACT_X, PROD_X, ZONE_X, ZONE_W, ZONE_H, ZONE_Y, TABLE_Y, PALETTE_X, PALETTE_W]);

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
      <div className="p-3 flex items-center gap-4 text-sm text-gray-400">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={isWeak}
            onChange={(e) => setIsWeak(e.target.checked)}
            className="accent-purple-500"
          />
          Weak interaction
        </label>
        <div className="flex-1" />
        <ActionButton onClick={handleReset}>
          Reset
        </ActionButton>
      </div>
    </div>
  );
}

// --- Helpers ---

function formatQN(n: number): string {
  if (Number.isInteger(n)) return n.toString();
  // Show as fraction
  const thirds = Math.round(n * 3);
  if (Math.abs(thirds / 3 - n) < 1e-9) {
    return thirds > 0 ? `${thirds}/3` : `\u2212${Math.abs(thirds)}/3`;
  }
  return n.toFixed(2);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: boolean,
  stroke: boolean,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}
