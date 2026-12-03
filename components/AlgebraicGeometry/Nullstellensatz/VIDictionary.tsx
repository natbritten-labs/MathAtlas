'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface IdealPreset {
  label: string;
  generators: string[];
  description: string;
  f: (x: number, y: number) => number[];
  /** 'curve' draws zero contour, 'points' draws discrete points */
  type: 'curve' | 'points';
  /** For 'points' type: the expected points to highlight */
  points?: { x: number; y: number }[];
}

const PRESETS: IdealPreset[] = [
  {
    label: 'Circle',
    generators: ['x\u00b2 + y\u00b2 - 1'],
    description: 'V(I) is a circle of radius 1 centered at the origin.',
    f: (_x, _y) => [_x * _x + _y * _y - 1],
    type: 'curve',
  },
  {
    label: 'Circle \u2229 Line',
    generators: ['x\u00b2 + y\u00b2 - 1', 'y - x'],
    description: 'V(I) is two points where the line y=x meets the unit circle.',
    f: (x, y) => [x * x + y * y - 1, y - x],
    type: 'points',
    points: [
      { x: Math.SQRT1_2, y: Math.SQRT1_2 },
      { x: -Math.SQRT1_2, y: -Math.SQRT1_2 },
    ],
  },
  {
    label: 'Origin',
    generators: ['x', 'y'],
    description: 'V(I) is the single point (0, 0) \u2014 the origin.',
    f: (x, y) => [x, y],
    type: 'points',
    points: [{ x: 0, y: 0 }],
  },
  {
    label: 'Parabola',
    generators: ['y - x\u00b2'],
    description: 'V(I) is the parabola y = x\u00b2.',
    f: (x, y) => [y - x * x],
    type: 'curve',
  },
  {
    label: 'Parabola \u2229 Line',
    generators: ['y - x\u00b2', 'y - x'],
    description: 'V(I) consists of two points where y=x meets y=x\u00b2: (0,0) and (1,1).',
    f: (x, y) => [y - x * x, y - x],
    type: 'points',
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ],
  },
];

const CANVAS_W = 600;
const CANVAS_H = 450;

// Left panel width for ideal display
const LEFT_W = 180;
const RIGHT_X = LEFT_W;
const RIGHT_W = CANVAS_W - LEFT_W;

export function VIDictionary({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);

  const xMin = -2.5, xMax = 2.5;
  const yMin = -2, yMax = 2;

  const toScreen = useCallback((px: number, py: number): [number, number] => {
    const sx = RIGHT_X + ((px - xMin) / (xMax - xMin)) * RIGHT_W;
    const sy = CANVAS_H - ((py - yMin) / (yMax - yMin)) * CANVAS_H;
    return [sx, sy];
  }, [xMin, xMax, yMin, yMax]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const preset = PRESETS[presetIdx];

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Left panel background
    ctx.fillStyle = '#0f0f23';
    ctx.fillRect(0, 0, LEFT_W, CANVAS_H);

    // Divider
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LEFT_W, 0);
    ctx.lineTo(LEFT_W, CANVAS_H);
    ctx.stroke();

    // Left panel: Ideal info
    ctx.fillStyle = '#8b5cf6';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('Ideal I', 12, 30);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText('Generators:', 12, 55);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = '13px monospace';
    for (let i = 0; i < preset.generators.length; i++) {
      ctx.fillText(preset.generators[i], 16, 80 + i * 22);
    }

    // Arrow
    ctx.fillStyle = '#8b5cf6';
    ctx.font = 'bold 16px monospace';
    const arrowY = 80 + preset.generators.length * 22 + 30;
    ctx.fillText('V(I) \u2192', 12, arrowY);

    // Right panel label
    ctx.fillStyle = '#8b5cf6';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('Variety V(I)', RIGHT_X + 8, 30);

    // Grid on right panel
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(xMin); gx <= xMax; gx++) {
      const [sx] = toScreen(gx, 0);
      if (sx > LEFT_W) {
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, CANVAS_H); ctx.stroke();
      }
    }
    for (let gy = Math.ceil(yMin); gy <= yMax; gy++) {
      const [, sy] = toScreen(0, gy);
      ctx.beginPath(); ctx.moveTo(RIGHT_X, sy); ctx.lineTo(CANVAS_W, sy); ctx.stroke();
    }

    // Axes on right panel
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    const [, axisY] = toScreen(0, 0);
    ctx.beginPath(); ctx.moveTo(RIGHT_X, axisY); ctx.lineTo(CANVAS_W, axisY); ctx.stroke();
    const [axisX] = toScreen(0, 0);
    if (axisX > LEFT_W) {
      ctx.beginPath(); ctx.moveTo(axisX, 0); ctx.lineTo(axisX, CANVAS_H); ctx.stroke();
    }

    // Clip to right panel
    ctx.save();
    ctx.beginPath();
    ctx.rect(RIGHT_X, 0, RIGHT_W, CANVAS_H);
    ctx.clip();

    if (preset.type === 'curve') {
      // Draw zero contour using marching squares on the first function
      const gridRes = 300;
      const dx = (xMax - xMin) / gridRes;
      const dy = (yMax - yMin) / gridRes;

      // For curve type, we render the zero set of each generator
      for (let gi = 0; gi < preset.f(0, 0).length; gi++) {
        const singleF = (x: number, y: number) => preset.f(x, y)[gi];

        const vals: number[][] = [];
        for (let i = 0; i <= gridRes; i++) {
          vals[i] = [];
          for (let j = 0; j <= gridRes; j++) {
            vals[i][j] = singleF(xMin + i * dx, yMin + j * dy);
          }
        }

        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#8b5cf6';
        ctx.shadowBlur = 8;

        for (let i = 0; i < gridRes; i++) {
          for (let j = 0; j < gridRes; j++) {
            const v00 = vals[i][j];
            const v10 = vals[i + 1][j];
            const v01 = vals[i][j + 1];
            const v11 = vals[i + 1][j + 1];

            const sx0 = RIGHT_X + (i / gridRes) * RIGHT_W;
            const sx1 = RIGHT_X + ((i + 1) / gridRes) * RIGHT_W;
            const sy0 = CANVAS_H - (j / gridRes) * CANVAS_H;
            const sy1 = CANVAS_H - ((j + 1) / gridRes) * CANVAS_H;

            const lerp = (a: number, b: number, va: number, vb: number) => {
              if (Math.abs(va - vb) < 1e-12) return (a + b) / 2;
              return a + (b - a) * (-va / (vb - va));
            };

            const bottom = { x: lerp(sx0, sx1, v00, v10), y: sy0 };
            const top = { x: lerp(sx0, sx1, v01, v11), y: sy1 };
            const left = { x: sx0, y: lerp(sy0, sy1, v00, v01) };
            const right = { x: sx1, y: lerp(sy0, sy1, v10, v11) };

            const idx =
              (v00 > 0 ? 1 : 0) |
              (v10 > 0 ? 2 : 0) |
              (v01 > 0 ? 4 : 0) |
              (v11 > 0 ? 8 : 0);

            const segments: { x: number; y: number }[][] = [];
            switch (idx) {
              case 1: case 14: segments.push([bottom, left]); break;
              case 2: case 13: segments.push([bottom, right]); break;
              case 3: case 12: segments.push([left, right]); break;
              case 4: case 11: segments.push([left, top]); break;
              case 5: case 10: {
                const center = (v00 + v10 + v01 + v11) / 4;
                if ((idx === 5 && center > 0) || (idx === 10 && center <= 0)) {
                  segments.push([bottom, right], [left, top]);
                } else {
                  segments.push([bottom, left], [right, top]);
                }
                break;
              }
              case 6: case 9: segments.push([bottom, top]); break;
              case 7: case 8: segments.push([right, top]); break;
              default: break;
            }

            for (const seg of segments) {
              ctx.beginPath();
              ctx.moveTo(seg[0].x, seg[0].y);
              ctx.lineTo(seg[1].x, seg[1].y);
              ctx.stroke();
            }
          }
        }
        ctx.shadowBlur = 0;
      }
    } else {
      // Draw discrete points
      const pts = preset.points || [];
      for (const pt of pts) {
        const [sx, sy] = toScreen(pt.x, pt.y);

        // Glow
        const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 18);
        grad.addColorStop(0, '#8b5cf6');
        grad.addColorStop(0.5, '#8b5cf640');
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(sx - 18, sy - 18, 36, 36);

        // Dot
        ctx.beginPath();
        ctx.arc(sx, sy, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#8b5cf6';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Coordinate label
        ctx.fillStyle = '#c4b5fd';
        ctx.font = '11px monospace';
        ctx.fillText(
          `(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`,
          sx + 10,
          sy - 10
        );
      }

      // Also draw the individual generator curves faintly for context
      for (let gi = 0; gi < preset.f(0, 0).length; gi++) {
        const singleF = (x: number, y: number) => preset.f(x, y)[gi];
        const gridRes = 250;
        const ddx = (xMax - xMin) / gridRes;
        const ddy = (yMax - yMin) / gridRes;

        const vals: number[][] = [];
        for (let i = 0; i <= gridRes; i++) {
          vals[i] = [];
          for (let jj = 0; jj <= gridRes; jj++) {
            vals[i][jj] = singleF(xMin + i * ddx, yMin + jj * ddy);
          }
        }

        ctx.strokeStyle = gi === 0 ? '#8b5cf640' : '#22d3ee40';
        ctx.lineWidth = 1.5;

        for (let i = 0; i < gridRes; i++) {
          for (let jj = 0; jj < gridRes; jj++) {
            const v00 = vals[i][jj];
            const v10 = vals[i + 1][jj];
            const v01 = vals[i][jj + 1];
            const v11 = vals[i + 1][jj + 1];

            const sx0 = RIGHT_X + (i / gridRes) * RIGHT_W;
            const sx1 = RIGHT_X + ((i + 1) / gridRes) * RIGHT_W;
            const sy0 = CANVAS_H - (jj / gridRes) * CANVAS_H;
            const sy1 = CANVAS_H - ((jj + 1) / gridRes) * CANVAS_H;

            const lerp = (a: number, b: number, va: number, vb: number) => {
              if (Math.abs(va - vb) < 1e-12) return (a + b) / 2;
              return a + (b - a) * (-va / (vb - va));
            };

            const bottom = { x: lerp(sx0, sx1, v00, v10), y: sy0 };
            const topPt = { x: lerp(sx0, sx1, v01, v11), y: sy1 };
            const leftPt = { x: sx0, y: lerp(sy0, sy1, v00, v01) };
            const rightPt = { x: sx1, y: lerp(sy0, sy1, v10, v11) };

            const msIdx =
              (v00 > 0 ? 1 : 0) |
              (v10 > 0 ? 2 : 0) |
              (v01 > 0 ? 4 : 0) |
              (v11 > 0 ? 8 : 0);

            const segments: { x: number; y: number }[][] = [];
            switch (msIdx) {
              case 1: case 14: segments.push([bottom, leftPt]); break;
              case 2: case 13: segments.push([bottom, rightPt]); break;
              case 3: case 12: segments.push([leftPt, rightPt]); break;
              case 4: case 11: segments.push([leftPt, topPt]); break;
              case 5: case 10: {
                const center = (v00 + v10 + v01 + v11) / 4;
                if ((msIdx === 5 && center > 0) || (msIdx === 10 && center <= 0)) {
                  segments.push([bottom, rightPt], [leftPt, topPt]);
                } else {
                  segments.push([bottom, leftPt], [rightPt, topPt]);
                }
                break;
              }
              case 6: case 9: segments.push([bottom, topPt]); break;
              case 7: case 8: segments.push([rightPt, topPt]); break;
              default: break;
            }

            for (const seg of segments) {
              ctx.beginPath();
              ctx.moveTo(seg[0].x, seg[0].y);
              ctx.lineTo(seg[1].x, seg[1].y);
              ctx.stroke();
            }
          }
        }
      }
    }

    ctx.restore();

    // Description box at bottom of left panel
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    const words = preset.description.split(' ');
    let line = '';
    let lineY = CANVAS_H - 80;
    const maxLineW = LEFT_W - 24;
    for (const word of words) {
      const test = line + (line ? ' ' : '') + word;
      if (ctx.measureText(test).width > maxLineW && line) {
        ctx.fillText(line, 12, lineY);
        line = word;
        lineY += 16;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 12, lineY);
  }, [presetIdx, toScreen, xMin, xMax, yMin, yMax]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={presetIdx === i}
            onPressedChange={() => setPresetIdx(i)}
            size="default"
            key={i}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-lg border border-border"
      />

      <p className="text-xs text-muted-foreground">
        The left panel shows the ideal I (its generators), and the right panel renders V(I) — the variety (zero set). The Nullstellensatz guarantees a bijection between radical ideals and varieties.
      </p>
    </div>
  );
}
