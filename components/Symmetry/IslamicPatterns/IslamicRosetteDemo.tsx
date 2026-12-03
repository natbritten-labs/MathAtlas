'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 500;

interface PatternConfig {
  label: string;
  fold: number;
  desc: string;
}

const PATTERNS: PatternConfig[] = [
  { label: '6-fold', fold: 6, desc: 'Hexagonal lattice' },
  { label: '8-fold', fold: 8, desc: 'Octagonal lattice' },
  { label: '10-fold', fold: 10, desc: 'Decagonal lattice' },
  { label: '12-fold', fold: 12, desc: 'Dodecagonal lattice' },
];

const REGION_COLORS = [
  'rgba(34,211,238,0.12)',  // cyan
  'rgba(167,139,250,0.10)', // violet
  'rgba(251,191,36,0.08)',  // amber
  'rgba(52,211,153,0.10)',  // emerald
];

/**
 * Islamic Rosette Patterns
 * Generates traditional Islamic rosette patterns using the "polygons in contact" method.
 * Stars are inscribed in a regular polygon grid and edges are extended to create interlocking geometry.
 */
export function IslamicRosetteDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [patternIdx, setPatternIdx] = useState(0);
  const [showConstruction, setShowConstruction] = useState(false);

  const pattern = PATTERNS[patternIdx];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Title
    ctx.font = 'bold 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#e0f7fa';
    ctx.textAlign = 'center';
    ctx.fillText('Islamic Rosette Patterns', WIDTH / 2, 30);

    ctx.font = '13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText(`${pattern.label} symmetry \u2014 ${pattern.desc}`, WIDTH / 2, 50);

    const fold = pattern.fold;
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2 + 15;

    // Determine grid layout based on fold
    if (fold === 6) {
      drawHexagonalRosettes(ctx, cx, cy, fold, showConstruction);
    } else if (fold === 8) {
      drawSquareRosettes(ctx, cx, cy, fold, showConstruction);
    } else if (fold === 10) {
      drawHexagonalRosettes(ctx, cx, cy, fold, showConstruction);
    } else {
      drawSquareRosettes(ctx, cx, cy, fold, showConstruction);
    }

    ctx.restore();
  }, [pattern, showConstruction]);

  // DPR scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Islamic Rosette Patterns
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Traditional Islamic rosettes are built by inscribing stars in a polygon grid and extending
          their edges until they interlock, creating complex interlacing geometry from simple rules.
        </p>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg border border-gray-700"
            style={{ width: WIDTH, height: HEIGHT, maxWidth: '100%' }}
          />
        </div>
      </div>

      <div className="border-t border-border bg-muted/50 p-4 rounded-b-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Pattern:
            </label>
            {PATTERNS.map((p, i) => (
              <ToggleButton
                pressed={i === patternIdx}
                onPressedChange={() => setPatternIdx(i)}
                size="default"
                key={p.label}
              >
                {p.label}
              </ToggleButton>
            ))}
          </div>

          <ToggleButton
            pressed={showConstruction}
            onPressedChange={() => setShowConstruction(!showConstruction)}
            size="default"
          >
            {showConstruction ? 'Hide Construction' : 'Show Construction'}
          </ToggleButton>
        </div>
      </div>
    </div>
  );
}

/** Draw a single rosette star at a position */
function drawRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fold: number,
  showConstruction: boolean
) {
  const n = fold;
  const innerRatio = fold === 6 ? 0.5 : fold === 8 ? 0.42 : fold === 10 ? 0.38 : 0.35;
  const innerRadius = radius * innerRatio;

  // Compute outer and inner vertices
  const outerVerts: { x: number; y: number }[] = [];
  const innerVerts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const aOuter = (2 * Math.PI * i) / n - Math.PI / 2;
    outerVerts.push({
      x: cx + radius * Math.cos(aOuter),
      y: cy + radius * Math.sin(aOuter),
    });
    const aInner = (2 * Math.PI * (i + 0.5)) / n - Math.PI / 2;
    innerVerts.push({
      x: cx + innerRadius * Math.cos(aInner),
      y: cy + innerRadius * Math.sin(aInner),
    });
  }

  // Construction lines: the underlying polygon
  if (showConstruction) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw underlying polygon
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const v = outerVerts[i];
      if (i === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Draw the star rosette
  // Alternating fill regions
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    ctx.beginPath();
    ctx.moveTo(outerVerts[i].x, outerVerts[i].y);
    ctx.lineTo(innerVerts[i].x, innerVerts[i].y);
    ctx.lineTo(outerVerts[next].x, outerVerts[next].y);
    ctx.closePath();
    ctx.fillStyle = REGION_COLORS[i % REGION_COLORS.length];
    ctx.fill();
  }

  // Draw the star outline
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    ctx.moveTo(outerVerts[i].x, outerVerts[i].y);
    ctx.lineTo(innerVerts[i].x, innerVerts[i].y);
    ctx.lineTo(outerVerts[next].x, outerVerts[next].y);
  }

  // Glow pass
  ctx.strokeStyle = '#22d3ee';
  ctx.globalAlpha = 0.15;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Main pass
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Extended petals (interlocking lines between rosettes)
  const extendRatio = 1.35;
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    const ex = cx + radius * extendRatio * Math.cos(a);
    const ey = cy + radius * extendRatio * Math.sin(a);

    // Petal sides
    ctx.beginPath();
    ctx.moveTo(outerVerts[i].x, outerVerts[i].y);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = '#22d3ee';
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Kite shape for the petal
    const sideAngle1 = (2 * Math.PI * (i - 0.3)) / n - Math.PI / 2;
    const sideAngle2 = (2 * Math.PI * (i + 0.3)) / n - Math.PI / 2;
    const sx1 = cx + radius * 1.15 * Math.cos(sideAngle1);
    const sy1 = cy + radius * 1.15 * Math.sin(sideAngle1);
    const sx2 = cx + radius * 1.15 * Math.cos(sideAngle2);
    const sy2 = cy + radius * 1.15 * Math.sin(sideAngle2);

    ctx.beginPath();
    ctx.moveTo(outerVerts[i].x, outerVerts[i].y);
    ctx.lineTo(sx1, sy1);
    ctx.lineTo(ex, ey);
    ctx.lineTo(sx2, sy2);
    ctx.closePath();
    ctx.fillStyle = REGION_COLORS[(i + 2) % REGION_COLORS.length];
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Center polygon fill
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    if (i === 0) ctx.moveTo(innerVerts[i].x, innerVerts[i].y);
    else ctx.lineTo(innerVerts[i].x, innerVerts[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(34,211,238,0.06)';
  ctx.fill();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** Draw rosettes in a hexagonal grid */
function drawHexagonalRosettes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  fold: number,
  showConstruction: boolean
) {
  const rosetteRadius = fold <= 6 ? 55 : fold <= 8 ? 50 : fold <= 10 ? 48 : 45;
  const spacing = rosetteRadius * 2.7;
  const rowHeight = spacing * Math.sin(Math.PI / 3);

  // Generate grid positions
  const positions: { x: number; y: number }[] = [];
  for (let row = -3; row <= 3; row++) {
    const cols = row % 2 === 0 ? 5 : 4;
    const offset = row % 2 === 0 ? 0 : spacing * 0.5;
    for (let col = -cols; col <= cols; col++) {
      const px = cx + col * spacing + offset;
      const py = cy + row * rowHeight;
      if (px > -rosetteRadius * 2 && px < WIDTH + rosetteRadius * 2 &&
          py > 40 && py < HEIGHT + rosetteRadius) {
        positions.push({ x: px, y: py });
      }
    }
  }

  for (const pos of positions) {
    drawRosette(ctx, pos.x, pos.y, rosetteRadius, fold, showConstruction);
  }
}

/** Draw rosettes in a square grid */
function drawSquareRosettes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  fold: number,
  showConstruction: boolean
) {
  const rosetteRadius = fold <= 8 ? 52 : fold <= 10 ? 48 : 44;
  const spacing = rosetteRadius * 2.7;

  const positions: { x: number; y: number }[] = [];
  for (let row = -3; row <= 3; row++) {
    for (let col = -4; col <= 4; col++) {
      const px = cx + col * spacing;
      const py = cy + row * spacing;
      if (px > -rosetteRadius * 2 && px < WIDTH + rosetteRadius * 2 &&
          py > 40 && py < HEIGHT + rosetteRadius) {
        positions.push({ x: px, y: py });
      }
    }
  }

  for (const pos of positions) {
    drawRosette(ctx, pos.x, pos.y, rosetteRadius, fold, showConstruction);
  }
}
