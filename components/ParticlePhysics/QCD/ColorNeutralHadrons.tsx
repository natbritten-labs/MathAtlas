'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { isColorNeutral, HADRONS } from '@/lib/particle-physics/qcd';
import { COLOR_CHARGE_COLORS } from '@/lib/particle-physics/constants';
import { ColorCharge } from '@/lib/particle-physics/types';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 560;

interface PaletteQuark {
  color: ColorCharge;
  label: string;
  hex: string;
}

const PALETTE_QUARKS: PaletteQuark[] = [
  { color: 'red', label: 'R', hex: COLOR_CHARGE_COLORS.red },
  { color: 'green', label: 'G', hex: COLOR_CHARGE_COLORS.green },
  { color: 'blue', label: 'B', hex: COLOR_CHARGE_COLORS.blue },
];

const PALETTE_ANTIQUARKS: PaletteQuark[] = [
  { color: 'anti-red', label: 'R\u0304', hex: COLOR_CHARGE_COLORS['anti-red'] },
  { color: 'anti-green', label: 'G\u0304', hex: COLOR_CHARGE_COLORS['anti-green'] },
  { color: 'anti-blue', label: 'B\u0304', hex: COLOR_CHARGE_COLORS['anti-blue'] },
];

const PALETTE_X = 50;
const PALETTE_Y = 100;
const PALETTE_SPACING = 55;
const QUARK_R = 20;

const BUILD_ZONE_X = 260;
const BUILD_ZONE_Y = 100;
const BUILD_ZONE_W = 200;
const BUILD_ZONE_H = 200;
const BUILD_CX = BUILD_ZONE_X + BUILD_ZONE_W / 2;
const BUILD_CY = BUILD_ZONE_Y + BUILD_ZONE_H / 2;

const TARGETS_X = 510;
const TARGETS_Y = 80;

interface BuildQuark {
  color: ColorCharge;
  label: string;
  hex: string;
  x: number;
  y: number;
}

// Target hadrons user should try to build
const TARGET_HADRONS = [
  { name: 'Proton', symbol: 'p', recipe: 'R + G + B', colors: ['red', 'green', 'blue'] as ColorCharge[] },
  { name: 'Neutron', symbol: 'n', recipe: 'R + G + B', colors: ['red', 'green', 'blue'] as ColorCharge[] },
  { name: '\u03C0+', symbol: '\u03C0\u207A', recipe: 'R + R\u0304 (or G+G\u0304 ...)', colors: ['red', 'anti-red'] as ColorCharge[] },
  { name: 'J/\u03C8', symbol: 'J/\u03C8', recipe: 'any q + q\u0304', colors: ['red', 'anti-red'] as ColorCharge[] },
  { name: 'Kaon+', symbol: 'K\u207A', recipe: 'any q + q\u0304', colors: ['blue', 'anti-blue'] as ColorCharge[] },
];

/**
 * ColorNeutralHadrons -- Drag coloured quarks and antiquarks into a build
 * zone to assemble colour-neutral hadrons. Uses isColorNeutral() to validate.
 * Shows green checkmark for valid combinations and red X for invalid ones.
 * Tracks which target hadrons the user has successfully built.
 */
export function ColorNeutralHadrons() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const dragRef = useRef<{ type: 'palette' | 'build'; idx: number } | null>(null);
  const dragPosRef = useRef({ x: 0, y: 0 });

  const [buildZone, setBuildZone] = useState<BuildQuark[]>([]);
  const [built, setBuilt] = useState<Set<string>>(new Set());

  const buildRef = useRef<BuildQuark[]>([]);
  buildRef.current = buildZone;

  const builtRef = useRef<Set<string>>(new Set());
  builtRef.current = built;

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
    const { x, y } = getCanvasCoords(e);
    dragPosRef.current = { x, y };

    // Check build zone quarks first (for removing)
    for (let i = buildRef.current.length - 1; i >= 0; i--) {
      const bq = buildRef.current[i];
      if (Math.hypot(bq.x - x, bq.y - y) < QUARK_R + 4) {
        dragRef.current = { type: 'build', idx: i };
        return;
      }
    }

    // Check palette quarks
    const allPalette = [...PALETTE_QUARKS, ...PALETTE_ANTIQUARKS];
    for (let i = 0; i < allPalette.length; i++) {
      const py = PALETTE_Y + (i % 3) * PALETTE_SPACING;
      const px = i < 3 ? PALETTE_X : PALETTE_X + 60;
      if (Math.hypot(px - x, py - y) < QUARK_R + 4) {
        dragRef.current = { type: 'palette', idx: i };
        return;
      }
    }
  }, [getCanvasCoords]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    dragPosRef.current = { x, y };
  }, [getCanvasCoords]);

  useTouchAsMouse(canvasRef, { held: () => dragRef.current !== null });

  const handleMouseUp = useCallback(() => {
    const d = dragRef.current;
    if (!d) return;
    const { x, y } = dragPosRef.current;

    if (d.type === 'palette') {
      // If dropped inside build zone, add quark
      if (
        x >= BUILD_ZONE_X && x <= BUILD_ZONE_X + BUILD_ZONE_W &&
        y >= BUILD_ZONE_Y && y <= BUILD_ZONE_Y + BUILD_ZONE_H &&
        buildRef.current.length < 3
      ) {
        const allPalette = [...PALETTE_QUARKS, ...PALETTE_ANTIQUARKS];
        const pq = allPalette[d.idx];
        // Position quarks in a ring inside build zone
        const count = buildRef.current.length;
        const angle = (count / 3) * Math.PI * 2 - Math.PI / 2;
        const r = count === 0 ? 0 : 40;
        const bx = BUILD_CX + Math.cos(angle) * r;
        const by = BUILD_CY + Math.sin(angle) * r;
        const newBuild = [...buildRef.current, { ...pq, x: bx, y: by }];
        setBuildZone(newBuild);

        // Check if color neutral
        const colors = newBuild.map((q) => q.color);
        if (isColorNeutral(colors)) {
          // Find matching hadron
          const match = HADRONS.find((h) => {
            if (h.colors.length !== colors.length) return false;
            const sortedH = [...h.colors].sort();
            const sortedC = [...colors].sort();
            return sortedH.every((c, i) => c === sortedC[i]);
          });
          if (match) {
            setBuilt((prev) => new Set([...prev, match.name]));
          }
          // Also mark any target with matching length
          for (const target of TARGET_HADRONS) {
            if (isColorNeutral(colors) && colors.length === target.colors.length) {
              setBuilt((prev) => new Set([...prev, target.name]));
            }
          }
        }
      }
    } else if (d.type === 'build') {
      // If dragged outside build zone, remove it
      if (
        x < BUILD_ZONE_X || x > BUILD_ZONE_X + BUILD_ZONE_W ||
        y < BUILD_ZONE_Y || y > BUILD_ZONE_Y + BUILD_ZONE_H
      ) {
        const newBuild = buildRef.current.filter((_, i) => i !== d.idx);
        setBuildZone(newBuild);
      }
    }

    dragRef.current = null;
  }, []);

  const handleReset = useCallback(() => {
    setBuildZone([]);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;


    const draw = () => {
      const bz = buildRef.current;
      const builtSet = builtRef.current;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // --- Title ---
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('Color-Neutral Hadron Builder', 16, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Drag quarks into the build zone to create colour-neutral hadrons', 16, 48);

      // --- Palette labels ---
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Quarks', PALETTE_X, PALETTE_Y - 25);
      ctx.fillText('Anti-Q', PALETTE_X + 60, PALETTE_Y - 25);

      // --- Draw palette quarks ---
      const drawQuarkCircle = (x: number, y: number, hex: string, label: string, isGhost?: boolean) => {
        if (!isGhost) {
          const glow = ctx.createRadialGradient(x, y, 0, x, y, QUARK_R * 1.8);
          glow.addColorStop(0, hex + '33');
          glow.addColorStop(1, hex + '00');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(x, y, QUARK_R * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        const sg = ctx.createRadialGradient(x - 4, y - 4, 1, x, y, QUARK_R);
        sg.addColorStop(0, isGhost ? '#888' : '#ffffff');
        sg.addColorStop(0.3, isGhost ? hex + '88' : hex);
        sg.addColorStop(1, '#111');
        ctx.fillStyle = sg;
        ctx.globalAlpha = isGhost ? 0.4 : 1;
        ctx.beginPath();
        ctx.arc(x, y, QUARK_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x, y);
      };

      for (let i = 0; i < PALETTE_QUARKS.length; i++) {
        const pq = PALETTE_QUARKS[i];
        drawQuarkCircle(PALETTE_X, PALETTE_Y + i * PALETTE_SPACING, pq.hex, pq.label);
      }
      for (let i = 0; i < PALETTE_ANTIQUARKS.length; i++) {
        const pq = PALETTE_ANTIQUARKS[i];
        drawQuarkCircle(PALETTE_X + 60, PALETTE_Y + i * PALETTE_SPACING, pq.hex, pq.label);
      }

      // --- Build zone ---
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.roundRect(BUILD_ZONE_X, BUILD_ZONE_Y, BUILD_ZONE_W, BUILD_ZONE_H, 12);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      if (bz.length === 0) {
        ctx.fillText('Drop quarks here', BUILD_CX, BUILD_CY);
      }

      // Color neutral check
      const colors = bz.map((q) => q.color);
      const neutral = bz.length >= 2 && isColorNeutral(colors);

      // Build zone background glow if neutral
      if (neutral) {
        const nGlow = ctx.createRadialGradient(BUILD_CX, BUILD_CY, 0, BUILD_CX, BUILD_CY, BUILD_ZONE_W / 2);
        nGlow.addColorStop(0, 'rgba(34, 197, 94, 0.12)');
        nGlow.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = nGlow;
        ctx.beginPath();
        ctx.arc(BUILD_CX, BUILD_CY, BUILD_ZONE_W / 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw quarks in build zone
      for (const bq of bz) {
        drawQuarkCircle(bq.x, bq.y, bq.hex, bq.label);
      }

      // Result indicator below build zone
      const resultY = BUILD_ZONE_Y + BUILD_ZONE_H + 30;

      if (bz.length >= 2) {
        if (neutral) {
          // Green checkmark
          ctx.fillStyle = '#22c55e';
          ctx.font = 'bold 22px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('\u2713', BUILD_CX - 60, resultY + 6);

          // Find matching hadron name
          const match = HADRONS.find((h) => {
            if (h.colors.length !== colors.length) return false;
            const sortedH = [...h.colors].sort();
            const sortedC = [...colors].sort();
            return sortedH.every((c, i) => c === sortedC[i]);
          });

          ctx.fillStyle = '#22c55e';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('Color Neutral!', BUILD_CX - 40, resultY);
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.font = '12px sans-serif';
          ctx.fillText(
            match ? `Matches: ${match.name} (${match.symbol})` : 'Valid hadron configuration',
            BUILD_CX - 40,
            resultY + 18,
          );
        } else {
          // Red X
          ctx.fillStyle = '#ef4444';
          ctx.font = 'bold 22px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('\u2717', BUILD_CX - 60, resultY + 6);

          ctx.fillStyle = '#ef4444';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('Not color neutral', BUILD_CX - 40, resultY);
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.font = '12px sans-serif';
          ctx.fillText('Try a different combination', BUILD_CX - 40, resultY + 18);
        }
      } else if (bz.length === 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Add more quarks (2 for meson, 3 for baryon)', BUILD_CX, resultY);
      }

      // --- Target hadrons (right side) ---
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('Targets to Build:', TARGETS_X, TARGETS_Y);

      for (let i = 0; i < TARGET_HADRONS.length; i++) {
        const target = TARGET_HADRONS[i];
        const ty = TARGETS_Y + 28 + i * 42;
        const isBuilt = builtSet.has(target.name);

        // Background
        ctx.fillStyle = isBuilt ? 'rgba(34, 197, 94, 0.08)' : 'rgba(255,255,255,0.03)';
        ctx.beginPath();
        ctx.roundRect(TARGETS_X, ty - 14, 170, 36, 6);
        ctx.fill();

        // Checkmark or empty circle
        if (isBuilt) {
          ctx.fillStyle = '#22c55e';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('\u2713', TARGETS_X + 14, ty + 8);
        } else {
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(TARGETS_X + 14, ty + 2, 7, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Name
        ctx.fillStyle = isBuilt ? '#22c55e' : 'rgba(255,255,255,0.6)';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${target.symbol}  ${target.name}`, TARGETS_X + 30, ty + 4);

        // Recipe hint
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.font = '9px sans-serif';
        ctx.fillText(target.recipe, TARGETS_X + 30, ty + 17);
      }

      // --- Score ---
      const totalBuilt = builtSet.size;
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Built: ${totalBuilt}/${TARGET_HADRONS.length}`, TARGETS_X, TARGETS_Y + 28 + TARGET_HADRONS.length * 42 + 10);

      if (totalBuilt === TARGET_HADRONS.length) {
        ctx.fillStyle = '#22c55e';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('All hadrons built!', TARGETS_X, TARGETS_Y + 28 + TARGET_HADRONS.length * 42 + 30);
      }

      // --- Dragging ghost ---
      if (dragRef.current) {
        const { x, y } = dragPosRef.current;
        if (dragRef.current.type === 'palette') {
          const allPalette = [...PALETTE_QUARKS, ...PALETTE_ANTIQUARKS];
          const pq = allPalette[dragRef.current.idx];
          if (pq) {
            drawQuarkCircle(x, y, pq.hex, pq.label, true);
          }
        }
      }

      // --- Instructions ---
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Drag quarks out of the build zone to remove them', 30, HEIGHT - 20);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [buildZone, built]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div className="p-3 flex items-center gap-3">
        <ActionButton onClick={handleReset}>
          Clear Build Zone
        </ActionButton>
        <ActionButton onClick={() => { setBuildZone([]); setBuilt(new Set()); }}>
          Reset All Progress
        </ActionButton>
        <div className="flex-1" />
        <span className="text-gray-500 text-xs">
          {built.size} of {TARGET_HADRONS.length} hadrons built
        </span>
      </div>
    </div>
  );
}
