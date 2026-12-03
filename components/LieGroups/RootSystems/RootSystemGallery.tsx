'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Root System Gallery — switch between rank-2 root systems:
 * A1xA1 (4 roots), A2 (6 roots), B2 (8 roots), G2 (12 roots).
 * Toggle Weyl chambers. Builder mode: click to place simple roots,
 * auto-generate the full system.
 */
type RootDef = { angle: number; length: number };
type SystemType = 'A1xA1' | 'A2' | 'B2' | 'G2';

const ROOT_SYSTEMS: Record<SystemType, { roots: RootDef[]; label: string; description: string; chambers: number }> = {
  'A1xA1': {
    label: 'A₁ \u00d7 A₁',
    description: '4 roots \u2014 square pattern',
    chambers: 4,
    roots: [
      { angle: 0, length: 1 },
      { angle: Math.PI / 2, length: 1 },
      { angle: Math.PI, length: 1 },
      { angle: (3 * Math.PI) / 2, length: 1 },
    ],
  },
  A2: {
    label: 'A\u2082',
    description: '6 roots \u2014 hexagonal pattern',
    chambers: 6,
    roots: Array.from({ length: 6 }, (_, i) => ({
      angle: (i * Math.PI) / 3,
      length: 1,
    })),
  },
  B2: {
    label: 'B\u2082',
    description: '8 roots \u2014 two lengths',
    chambers: 8,
    roots: [
      { angle: 0, length: 1 },
      { angle: Math.PI / 4, length: Math.SQRT2 },
      { angle: Math.PI / 2, length: 1 },
      { angle: (3 * Math.PI) / 4, length: Math.SQRT2 },
      { angle: Math.PI, length: 1 },
      { angle: (5 * Math.PI) / 4, length: Math.SQRT2 },
      { angle: (3 * Math.PI) / 2, length: 1 },
      { angle: (7 * Math.PI) / 4, length: Math.SQRT2 },
    ],
  },
  G2: {
    label: 'G\u2082',
    description: '12 roots \u2014 double hexagon',
    chambers: 12,
    roots: [
      ...Array.from({ length: 6 }, (_, i) => ({
        angle: (i * Math.PI) / 3,
        length: 1,
      })),
      ...Array.from({ length: 6 }, (_, i) => ({
        angle: (i * Math.PI) / 3 + Math.PI / 6,
        length: Math.sqrt(3),
      })),
    ],
  },
};

export function RootSystemGallery() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [system, setSystem] = useState<SystemType>('A2');
  const [showChambers, setShowChambers] = useState(false);
  const [builderMode, setBuilderMode] = useState(false);
  const [customRoots, setCustomRoots] = useState<RootDef[]>([]);

  const WIDTH = 600;
  const HEIGHT = 400;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2 + 10;
  const SCALE = 90;

  const generateFromSimple = useCallback((simples: RootDef[]): RootDef[] => {
    if (simples.length === 0) return [];
    const generated: RootDef[] = [...simples];
    // Add negatives
    for (const s of simples) {
      generated.push({ angle: s.angle + Math.PI, length: s.length });
    }
    // If two simple roots, add their sum and difference
    if (simples.length >= 2) {
      for (let i = 0; i < simples.length; i++) {
        for (let j = i + 1; j < simples.length; j++) {
          const ax = simples[i].length * Math.cos(simples[i].angle);
          const ay = simples[i].length * Math.sin(simples[i].angle);
          const bx = simples[j].length * Math.cos(simples[j].angle);
          const by = simples[j].length * Math.sin(simples[j].angle);
          // Sum
          const sx = ax + bx;
          const sy = ay + by;
          const sLen = Math.hypot(sx, sy);
          if (sLen > 0.01) {
            generated.push({ angle: Math.atan2(sy, sx), length: sLen });
            generated.push({ angle: Math.atan2(-sy, -sx), length: sLen });
          }
        }
      }
    }
    return generated;
  }, []);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!builderMode) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * scaleX - CX;
      const my = -((e.clientY - rect.top) * scaleY - CY);
      const angle = Math.atan2(my, mx);
      const len = Math.hypot(mx, my) / SCALE;
      if (len > 0.2) {
        setCustomRoots((prev) => [...prev, { angle, length: Math.min(len, 2) }]);
      }
    },
    [builderMode]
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

      const sys = ROOT_SYSTEMS[system];
      const displayRoots = builderMode ? generateFromSimple(customRoots) : sys.roots;

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(builderMode ? 'Builder Mode' : `Root System: ${sys.label}`, 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText(builderMode ? 'Click to place simple roots' : sys.description, 16, 48);

      // Draw Weyl chambers
      if (showChambers && !builderMode) {
        const n = sys.chambers;
        for (let i = 0; i < n; i++) {
          const startA = (i * 2 * Math.PI) / n - Math.PI / n;
          const endA = ((i + 1) * 2 * Math.PI) / n - Math.PI / n;
          const alpha = i % 2 === 0 ? 0.06 : 0.03;
          ctx.fillStyle = `rgba(244, 63, 94, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(CX, CY);
          ctx.arc(CX, CY, 200, -startA, -endA, true);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Origin
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.beginPath();
      ctx.arc(CX, CY, 3, 0, 2 * Math.PI);
      ctx.fill();

      // Faint grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CX - 250, CY);
      ctx.lineTo(CX + 250, CY);
      ctx.moveTo(CX, CY - 180);
      ctx.lineTo(CX, CY + 180);
      ctx.stroke();

      // Draw roots
      const maxLen = Math.max(...displayRoots.map((r) => r.length), 1);
      for (let i = 0; i < displayRoots.length; i++) {
        const root = displayRoots[i];
        const normLen = (root.length / maxLen) * SCALE * 1.3;
        const tipX = CX + normLen * Math.cos(root.angle);
        const tipY = CY - normLen * Math.sin(root.angle);

        // Color by length (short=rose, long=blue)
        const isLong = root.length > 1.01;
        const color = isLong ? '#60a5fa' : '#f43f5e';
        const glowColor = isLong ? 'rgba(96, 165, 250,' : 'rgba(244, 63, 94,';

        // Glow
        const grd = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 14);
        grd.addColorStop(0, `${glowColor}0.3)`);
        grd.addColorStop(1, `${glowColor}0)`);
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 14, 0, 2 * Math.PI);
        ctx.fill();

        // Line
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        // Arrowhead
        const aSize = 8;
        const a1 = root.angle + Math.PI + 0.35;
        const a2 = root.angle + Math.PI - 0.35;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX + aSize * Math.cos(a1), tipY - aSize * Math.sin(a1));
        ctx.lineTo(tipX + aSize * Math.cos(a2), tipY - aSize * Math.sin(a2));
        ctx.closePath();
        ctx.fill();

        // Tip
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Builder mode: show custom simple roots highlighted
      if (builderMode) {
        for (const sr of customRoots) {
          const normLen = (sr.length / Math.max(...customRoots.map((r) => r.length), 1)) * SCALE * 1.3;
          const tx = CX + normLen * Math.cos(sr.angle);
          const ty = CY - normLen * Math.sin(sr.angle);
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(tx, ty, 10, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }

      // Root count
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText(`Roots: ${displayRoots.length}`, WIDTH - 90, HEIGHT - 12);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [system, showChambers, builderMode, customRoots, generateFromSimple]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleCanvasClick}
      />
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          {(Object.keys(ROOT_SYSTEMS) as SystemType[]).map((key) => (
            <ToggleButton
              pressed={system === key && !builderMode}
              onPressedChange={() => {
                setSystem(key);
                setBuilderMode(false);
              }}
              key={key}
            >
              {ROOT_SYSTEMS[key].label}
            </ToggleButton>
          ))}
          <span className="text-gray-600">|</span>
          <ToggleButton
            pressed={builderMode}
            onPressedChange={() => {
              setBuilderMode(!builderMode);
              setCustomRoots([]);
            }}
            tone="emerald"
          >
            Builder
          </ToggleButton>
          {builderMode && (
            <ActionButton onClick={() => setCustomRoots([])}>
              Clear
            </ActionButton>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm">
          <label className="flex items-center gap-2 text-gray-300">
            <input
              type="checkbox"
              checked={showChambers}
              onChange={(e) => setShowChambers(e.target.checked)}
              className="rounded"
            />
            Weyl chambers
          </label>
        </div>
      </div>
    </div>
  );
}
