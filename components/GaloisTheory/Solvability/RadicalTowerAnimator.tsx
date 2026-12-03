'use client';

import React, { useState, useEffect, useRef } from 'react';
import { RADICAL_TOWERS, COMPOSITION_SERIES, type RadicalTower } from '@/lib/galois/radicals';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/** Draw a regular polygon (cyclic group visual) centered at (cx, cy) */
function drawCyclicPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  n: number,
  color: string
) {
  if (n < 2) {
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    return;
  }
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const px = cx + r * Math.cos(angle);
    const py = cy + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let i = 0; i < n; i++) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const px = cx + r * Math.cos(angle);
    const py = cy + r * Math.sin(angle);
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function RadicalTowerAnimator() {
  const [selectedIdx, setSelectedIdx] = useState(1);
  const [animStep, setAnimStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const tower: RadicalTower = RADICAL_TOWERS[selectedIdx];

  // Determine composition factors for the selected polynomial
  const compositionFactors = selectedIdx === 1
    ? COMPOSITION_SERIES['S3']
    : COMPOSITION_SERIES['S3'].slice(0, 1); // Z/2Z factor only

  useEffect(() => {
    setAnimStep(0);
    setIsAnimating(false);
  }, [selectedIdx]);

  const buildNext = () => {
    if (animStep < tower.steps.length - 1) {
      setIsAnimating(true);
      setAnimStep((prev) => prev + 1);
      setTimeout(() => setIsAnimating(false), 500);
    }
  };

  const resetTower = () => {
    setAnimStep(0);
    setIsAnimating(false);
  };

  // Draw the SVG-style tower on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#1f2937' : '#f9fafb';
    ctx.fillRect(0, 0, w, h);

    const towerX = w * 0.35;
    const towerWidth = 120;
    const floorHeight = 60;
    const baseY = h - 40;
    const visibleSteps = tower.steps.slice(0, animStep + 1);

    // Draw each floor of the tower
    visibleSteps.forEach((step, i) => {
      const y = baseY - i * floorHeight;
      const alpha = i === animStep && isAnimating ? 0.6 : 1.0;
      ctx.globalAlpha = alpha;

      // Floor rectangle
      const gradient = ctx.createLinearGradient(towerX - towerWidth / 2, y, towerX + towerWidth / 2, y);
      gradient.addColorStop(0, isDark ? '#581c87' : '#f3e8ff');
      gradient.addColorStop(1, isDark ? '#6b21a8' : '#e9d5ff');
      ctx.fillStyle = gradient;
      ctx.strokeStyle = isDark ? '#a855f7' : '#a78bfa';
      ctx.lineWidth = 1.5;

      const floorW = towerWidth - i * 8;
      const rx = towerX - floorW / 2;
      const ry = y - floorHeight + 10;
      const rh = floorHeight - 10;

      ctx.beginPath();
      ctx.roundRect(rx, ry, floorW, rh, 6);
      ctx.fill();
      ctx.stroke();

      // Field label
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillStyle = isDark ? '#e9d5ff' : '#6b21a8';
      ctx.textAlign = 'center';
      ctx.fillText(step.field, towerX, y - floorHeight / 2 + 14);

      // Adjoin label on the left
      if (step.adjoin) {
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillStyle = isDark ? '#c084fc' : '#7c3aed';
        ctx.textAlign = 'right';
        ctx.fillText('adjoin ' + step.adjoin, rx - 10, y - floorHeight / 2 + 14);

        // Vertical arrow between floors
        const arrowX = rx - 40;
        const arrowTop = y - floorHeight + 15;
        const arrowBottom = y + 5;
        ctx.beginPath();
        ctx.moveTo(arrowX, arrowBottom);
        ctx.lineTo(arrowX, arrowTop);
        ctx.strokeStyle = isDark ? '#a855f7' : '#8b5cf6';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(arrowX - 4, arrowTop + 6);
        ctx.lineTo(arrowX, arrowTop);
        ctx.lineTo(arrowX + 4, arrowTop + 6);
        ctx.stroke();
      }

      // Cyclic polygon on the right side for Galois group of extension step
      if (step.galoisGroup && step.groupOrder > 0) {
        const polyX = towerX + floorW / 2 + 45;
        const polyY = y - floorHeight / 2 + 8;
        drawCyclicPolygon(ctx, polyX, polyY, 14, step.groupOrder, isDark ? '#c084fc' : '#8b5cf6');

        ctx.font = '9px ui-monospace, monospace';
        ctx.fillStyle = isDark ? '#a78bfa' : '#7c3aed';
        ctx.textAlign = 'left';
        ctx.fillText(step.galoisGroup, polyX + 20, polyY + 3);
      }

      ctx.globalAlpha = 1;
    });

    // Draw composition series panel on the right
    const panelX = w * 0.72;
    const panelY = 20;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
    ctx.textAlign = 'left';
    ctx.fillText('Composition Factors', panelX, panelY);

    compositionFactors.forEach((factor, i) => {
      const fy = panelY + 24 + i * 36;
      const boxW = 90;
      const boxH = 26;

      ctx.fillStyle = factor.isAbelian
        ? (isDark ? '#065f46' : '#d1fae5')
        : (isDark ? '#7f1d1d' : '#fee2e2');
      ctx.strokeStyle = factor.isAbelian
        ? (isDark ? '#10b981' : '#6ee7b7')
        : (isDark ? '#ef4444' : '#fca5a5');
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(panelX, fy, boxW, boxH, 4);
      ctx.fill();
      ctx.stroke();

      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = factor.isAbelian
        ? (isDark ? '#6ee7b7' : '#047857')
        : (isDark ? '#fca5a5' : '#b91c1c');
      ctx.textAlign = 'center';
      ctx.fillText(factor.groupName, panelX + boxW / 2, fy + 16);

      ctx.font = '8px system-ui, sans-serif';
      ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
      ctx.textAlign = 'left';
      ctx.fillText(`|${factor.groupName}| = ${factor.order}`, panelX + boxW + 6, fy + 16);
    });

  }, [animStep, isAnimating, tower, compositionFactors, selectedIdx]);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-module mb-3">
          Radical Tower Builder
        </h3>
        <div className="flex flex-wrap gap-2 mb-3">
          {RADICAL_TOWERS.map((t, i) => (
            <ToggleButton
              pressed={i === selectedIdx}
              onPressedChange={() => setSelectedIdx(i)}
              key={t.polynomial}
            >
              {t.polynomial}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Build the radical tower step by step. Each floor adjoins a root to the field.
        </p>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: 340 }}
      />

      <div className="p-4 border-t border-border flex gap-2">
        <ActionButton primary onClick={buildNext} disabled={animStep >= tower.steps.length - 1}>
          Adjoin Next Root
        </ActionButton>
        <ActionButton onClick={resetTower}>
          Reset
        </ActionButton>
        <span className="ml-auto text-xs text-muted-foreground self-center">
          Step {animStep + 1} / {tower.steps.length}
        </span>
      </div>
    </div>
  );
}
