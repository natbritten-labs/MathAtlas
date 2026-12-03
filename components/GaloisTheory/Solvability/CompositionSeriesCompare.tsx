'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import {
  COMPOSITION_SERIES,
  COMPOSITION_CHAINS,
  GROUP_ORDERS,
  groupLabel,
  isSolvableGroup,
} from '@/lib/galois/radicals';
import { ToggleButton } from '@/components/shared/DemoControls';

/** Draw a regular n-gon representing a cyclic group */
function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  n: number,
  color: string,
  fill: boolean
) {
  if (n < 2) {
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    return;
  }
  const sides = Math.min(n, 12); // cap polygon sides for large orders
  ctx.beginPath();
  for (let i = 0; i <= sides; i++) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / sides;
    const px = cx + r * Math.cos(angle);
    const py = cy + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = color + '30';
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vertices
  for (let i = 0; i < sides; i++) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / sides;
    const px = cx + r * Math.cos(angle);
    const py = cy + r * Math.sin(angle);
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

interface SeriesPanelProps {
  groupName: string;
}

function SeriesPanel({ groupName }: SeriesPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const factors = useMemo(() => COMPOSITION_SERIES[groupName] || [], [groupName]);
  const chain = useMemo(() => COMPOSITION_CHAINS[groupName] || [], [groupName]);
  const solvable = isSolvableGroup(groupName);
  const order = GROUP_ORDERS[groupName] || 0;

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

    const startY = 30;
    const stepH = (h - 60) / Math.max(factors.length, 1);
    const centerX = w / 2;

    // Draw chain of subgroups on the left
    chain.forEach((name, i) => {
      const y = startY + i * stepH;
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillStyle = isDark ? '#e5e7eb' : '#374151';
      ctx.textAlign = 'left';
      ctx.fillText(groupLabel(name), 12, y + 4);

      // Vertical connector
      if (i < chain.length - 1) {
        ctx.beginPath();
        ctx.moveTo(20, y + 10);
        ctx.lineTo(20, y + stepH - 6);
        ctx.strokeStyle = isDark ? '#4b5563' : '#d1d5db';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    // Draw composition factors as labeled boxes / polygons on the right
    factors.forEach((factor, i) => {
      const y = startY + i * stepH + stepH / 2;
      const boxX = centerX + 10;
      const isNonAbelian = !factor.isAbelian;

      if (isNonAbelian) {
        // Large red block for A5
        const blockW = w - boxX - 10;
        const blockH = Math.min(stepH - 12, 50);
        ctx.fillStyle = isDark ? '#7f1d1d' : '#fee2e2';
        ctx.strokeStyle = isDark ? '#ef4444' : '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(boxX, y - blockH / 2, blockW, blockH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.font = 'bold 12px ui-monospace, monospace';
        ctx.fillStyle = isDark ? '#fca5a5' : '#b91c1c';
        ctx.textAlign = 'center';
        ctx.fillText(groupLabel(factor.groupName), boxX + blockW / 2, y + 1);

        ctx.font = '9px system-ui, sans-serif';
        ctx.fillStyle = isDark ? '#f87171' : '#dc2626';
        ctx.fillText(`simple, non-abelian (order ${factor.order})`, boxX + blockW / 2, y + 16);
      } else {
        // Cyclic polygon for abelian factor
        const polyR = Math.min(14, stepH / 4);
        const polyX = boxX + 24;
        drawPolygon(ctx, polyX, y, polyR, factor.order, isDark ? '#a78bfa' : '#8b5cf6', true);

        ctx.font = '10px ui-monospace, monospace';
        ctx.fillStyle = isDark ? '#c4b5fd' : '#6d28d9';
        ctx.textAlign = 'left';
        ctx.fillText(groupLabel(factor.groupName), polyX + polyR + 10, y + 4);
      }

      // Arrow from chain to factor
      ctx.beginPath();
      ctx.moveTo(centerX - 10, y);
      ctx.lineTo(centerX + 6, y);
      ctx.strokeStyle = isDark ? '#6b7280' : '#9ca3af';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX + 6, y);
      ctx.lineTo(centerX + 1, y - 3);
      ctx.lineTo(centerX + 1, y + 3);
      ctx.closePath();
      ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
      ctx.fill();
    });

  }, [factors, chain, groupName]);

  return (
    <div className="flex-1 min-w-[260px]">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-semibold text-foreground">
          {groupLabel(groupName)}
          <span className="text-xs font-normal text-muted-foreground ml-1.5">
            (order {order})
          </span>
        </h4>
        <span
          className={`text-xs px-2 py-0.5 rounded font-medium ${
            solvable
              ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300'
              : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
          }`}
        >
          {solvable ? 'solvable' : 'not solvable'}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        className="w-full rounded-lg border border-border"
        style={{ height: 220 }}
      />
      <div className="mt-2 space-y-1">
        {factors.map((f, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                f.isAbelian ? 'bg-purple-500' : 'bg-red-500'
              }`}
            />
            <span className="font-mono text-foreground/80">{groupLabel(f.groupName)}</span>
            <span className="text-muted-foreground">
              order {f.order}, {f.isAbelian ? 'abelian' : 'non-abelian'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CompositionSeriesCompare() {
  const [leftGroup, setLeftGroup] = useState('S4');
  const [rightGroup, setRightGroup] = useState('S5');

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-module mb-2">
          Composition Series Comparison
        </h3>
        <p className="text-xs text-muted-foreground">
          Compare composition series side by side. A group is solvable iff all composition factors are abelian (cyclic of prime order).
        </p>
      </div>

      <div className="p-4 border-b border-border flex gap-4">
        <div className="flex-1">
          <label className="text-xs text-muted-foreground mb-1 block">Left</label>
          <div className="flex flex-wrap gap-1">
            {(['S3', 'S4', 'A4'] as const).map((g) => (
              <ToggleButton
                pressed={g === leftGroup}
                onPressedChange={() => setLeftGroup(g)}
                key={g}
              >
                {groupLabel(g)}
              </ToggleButton>
            ))}
          </div>
        </div>
        <div className="flex-1">
          <label className="text-xs text-muted-foreground mb-1 block">Right</label>
          <div className="flex flex-wrap gap-1">
            {(['S5', 'A5', 'S4'] as const).map((g) => (
              <ToggleButton
                pressed={g === rightGroup}
                onPressedChange={() => setRightGroup(g)}
                key={g}
              >
                {groupLabel(g)}
              </ToggleButton>
            ))}
          </div>
        </div>
      </div>

      <div className="p-5 flex gap-6 flex-col md:flex-row">
        <SeriesPanel groupName={leftGroup} />
        <div className="hidden md:flex items-center">
          <div className="w-px h-full bg-muted" />
        </div>
        <div className="md:hidden w-full h-px bg-muted" />
        <SeriesPanel groupName={rightGroup} />
      </div>

      <div className="p-4 border-t border-border bg-muted">
        <p className="text-xs text-muted-foreground">
          <strong className="text-foreground">Key insight:</strong>{' '}
          S<sub>4</sub> has composition factors Z/2Z, Z/3Z, Z/2Z, Z/2Z — all cyclic of prime order.
          S<sub>5</sub> has A<sub>5</sub> as a composition factor, which is simple but non-abelian (order 60).
          This single obstruction is why the general quintic cannot be solved by radicals.
        </p>
      </div>
    </div>
  );
}
