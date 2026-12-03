'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 480;

interface Partition {
  parts: number[];
  label: string;
  irrepDim: number;
  description: string;
}

// Partitions of n=4 (S4)
const S4_PARTITIONS: Partition[] = [
  { parts: [4], label: '[4]', irrepDim: 1, description: 'Trivial representation -- one long row' },
  { parts: [3, 1], label: '[3,1]', irrepDim: 3, description: 'Standard representation -- remove trivial from natural' },
  { parts: [2, 2], label: '[2,2]', irrepDim: 2, description: 'Two-dimensional irreducible' },
  { parts: [2, 1, 1], label: '[2,1,1]', irrepDim: 3, description: 'Sign tensor standard -- conjugate of [3,1]' },
  { parts: [1, 1, 1, 1], label: '[1,1,1,1]', irrepDim: 1, description: 'Sign representation -- one tall column' },
];

// Partitions of n=3 (S3)
const S3_PARTITIONS: Partition[] = [
  { parts: [3], label: '[3]', irrepDim: 1, description: 'Trivial representation' },
  { parts: [2, 1], label: '[2,1]', irrepDim: 2, description: 'Standard representation' },
  { parts: [1, 1, 1], label: '[1,1,1]', irrepDim: 1, description: 'Sign representation' },
];

// Partitions of n=5 (S5)
const S5_PARTITIONS: Partition[] = [
  { parts: [5], label: '[5]', irrepDim: 1, description: 'Trivial' },
  { parts: [4, 1], label: '[4,1]', irrepDim: 4, description: 'Standard' },
  { parts: [3, 2], label: '[3,2]', irrepDim: 5, description: 'Five-dimensional irreducible' },
  { parts: [3, 1, 1], label: '[3,1,1]', irrepDim: 6, description: 'Six-dimensional irreducible' },
  { parts: [2, 2, 1], label: '[2,2,1]', irrepDim: 5, description: 'Conjugate of [3,2]' },
  { parts: [2, 1, 1, 1], label: '[2,1,1,1]', irrepDim: 4, description: 'Conjugate of [4,1]' },
  { parts: [1, 1, 1, 1, 1], label: '[1,1,1,1,1]', irrepDim: 1, description: 'Sign' },
];

interface GroupChoice {
  name: string;
  n: number;
  partitions: Partition[];
  order: number;
}

const GROUPS: GroupChoice[] = [
  { name: 'S₃', n: 3, partitions: S3_PARTITIONS, order: 6 },
  { name: 'S₄', n: 4, partitions: S4_PARTITIONS, order: 24 },
  { name: 'S₅', n: 5, partitions: S5_PARTITIONS, order: 120 },
];

const BOX_COLORS = [
  '#f472b6', '#a78bfa', '#22d3ee', '#34d399', '#fbbf24', '#fb923c', '#f87171',
];

export function YoungDiagramBuilderDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [groupIdx, setGroupIdx] = useState(1); // S4
  const [hoveredPartition, setHoveredPartition] = useState<number | null>(null);
  const [selectedPartition, setSelectedPartition] = useState(0);

  const group = GROUPS[groupIdx];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Young Diagrams for ${group.name} (partitions of ${group.n})`, W / 2, 28);

    const partitions = group.partitions;
    const boxSize = Math.min(40, 200 / group.n);
    const gap = 20;

    // Calculate total width needed
    const diagramWidths = partitions.map((p) => p.parts[0] * boxSize);
    const totalWidth = diagramWidths.reduce((s, w) => s + w + gap, -gap);
    let startX = Math.max(30, (W - totalWidth) / 2);

    partitions.forEach((partition, pIdx) => {
      const maxRow = partition.parts[0];
      const diagramWidth = maxRow * boxSize;
      const diagramHeight = partition.parts.length * boxSize;
      const topY = 60;
      const isHovered = hoveredPartition === pIdx;
      const isSelected = selectedPartition === pIdx;

      // Draw boxes
      partition.parts.forEach((rowLen, row) => {
        for (let col = 0; col < rowLen; col++) {
          const x = startX + col * boxSize;
          const y = topY + row * boxSize;

          const color = BOX_COLORS[pIdx % BOX_COLORS.length];
          const alpha = isHovered || isSelected ? '60' : '30';
          ctx.fillStyle = color + alpha;
          ctx.fillRect(x + 1, y + 1, boxSize - 2, boxSize - 2);

          ctx.strokeStyle = isHovered || isSelected
            ? color
            : color + '80';
          ctx.lineWidth = isSelected ? 2 : 1;
          ctx.strokeRect(x + 1, y + 1, boxSize - 2, boxSize - 2);
        }
      });

      // Partition label
      const labelY = topY + diagramHeight + 16;
      ctx.fillStyle = isSelected
        ? BOX_COLORS[pIdx % BOX_COLORS.length]
        : '#94a3b8';
      ctx.font = isSelected ? 'bold 12px monospace' : '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(partition.label, startX + diagramWidth / 2, labelY);

      // Dimension
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.fillText(`dim ${partition.irrepDim}`, startX + diagramWidth / 2, labelY + 14);

      startX += diagramWidth + gap;
    });

    // Selected partition detail
    const sel = partitions[selectedPartition];
    const detailY = 280;

    // Draw larger version
    const largeBSize = 50;
    const largeStartX = 60;
    const largeStartY = detailY + 20;

    // Find max hook length for color scaling
    let maxHook = 1;
    sel.parts.forEach((rowLen, row) => {
      for (let col = 0; col < rowLen; col++) {
        const hookLen = (rowLen - col) + sel.parts.filter((_, r) => r > row && sel.parts[r] > col).length;
        maxHook = Math.max(maxHook, hookLen);
      }
    });

    sel.parts.forEach((rowLen, row) => {
      for (let col = 0; col < rowLen; col++) {
        const x = largeStartX + col * largeBSize;
        const y = largeStartY + row * largeBSize;
        const color = BOX_COLORS[selectedPartition % BOX_COLORS.length];

        // Hook length
        const hookLen = (rowLen - col) + sel.parts.filter((_, r) => r > row && sel.parts[r] > col).length;

        // Color intensity based on hook length
        const intensity = hookLen / maxHook;
        ctx.fillStyle = `rgba(${Math.floor(244 * intensity)}, ${Math.floor(114 * intensity)}, ${Math.floor(182 * intensity)}, ${0.15 + intensity * 0.35})`;
        ctx.fillRect(x + 1, y + 1, largeBSize - 2, largeBSize - 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, largeBSize - 2, largeBSize - 2);

        // Hook number
        ctx.fillStyle = intensity > 0.6 ? '#ffffff' : '#e2e8f0';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(hookLen), x + largeBSize / 2, y + largeBSize / 2);

        // Show hook arm/leg for top-left box (largest hook)
        if (row === 0 && col === 0) {
          // Arm (to the right)
          ctx.strokeStyle = '#fbbf2480';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + largeBSize / 2, y + largeBSize / 2);
          ctx.lineTo(x + rowLen * largeBSize - largeBSize / 2, y + largeBSize / 2);
          ctx.stroke();
          // Leg (downward)
          ctx.beginPath();
          ctx.moveTo(x + largeBSize / 2, y + largeBSize / 2);
          ctx.lineTo(x + largeBSize / 2, y + sel.parts.length * largeBSize - largeBSize / 2);
          ctx.stroke();
        }
      }
    });
    ctx.textBaseline = 'alphabetic';

    // Hook length formula
    const hooks: number[] = [];
    sel.parts.forEach((rowLen, row) => {
      for (let col = 0; col < rowLen; col++) {
        const hookLen = (rowLen - col) + sel.parts.filter((_, r) => r > row && sel.parts[r] > col).length;
        hooks.push(hookLen);
      }
    });
    const hookProduct = hooks.reduce((a, b) => a * b, 1);
    const factorial = Array.from({ length: group.n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
    const dimByHook = factorial / hookProduct;

    const formulaX = 400;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Partition: ${sel.label}`, formulaX, detailY + 10);
    ctx.fillText(sel.description, formulaX, detailY + 30);

    ctx.fillStyle = '#f472b6';
    ctx.font = '13px monospace';
    ctx.fillText(`Hook Length Formula:`, formulaX, detailY + 60);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText(`dim = ${group.n}! / (${hooks.join(' \u00B7 ')})`, formulaX, detailY + 80);
    ctx.fillText(`    = ${factorial} / ${hookProduct}`, formulaX, detailY + 100);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`    = ${dimByHook}`, formulaX, detailY + 120);

    // Dimension sum check
    const sumSq = partitions.reduce((s, p) => s + p.irrepDim * p.irrepDim, 0);
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    const checkY = H - 25;
    const dimParts = partitions.map((p) => `${p.irrepDim}\u00B2`).join(' + ');
    ctx.fillText(`${dimParts} = ${sumSq} = |${group.name}| = ${group.order}  ${sumSq === group.order ? '\u2713' : ''}`, W / 2, checkY);

  }, [groupIdx, hoveredPartition, selectedPartition, group]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * (H / rect.height);

      if (cy < 60 || cy > 260) return;

      // Find which partition was clicked
      const boxSize = Math.min(40, 200 / group.n);
      const gap = 20;
      const partitions = group.partitions;
      const diagramWidths = partitions.map((p) => p.parts[0] * boxSize);
      const totalWidth = diagramWidths.reduce((s, w) => s + w + gap, -gap);
      let startX = Math.max(30, (W - totalWidth) / 2);

      for (let pIdx = 0; pIdx < partitions.length; pIdx++) {
        const dw = partitions[pIdx].parts[0] * boxSize;
        if (cx >= startX && cx <= startX + dw) {
          setSelectedPartition(pIdx);
          return;
        }
        startX += dw + gap;
      }
    },
    [group],
  );

  const handleCanvasMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (W / rect.width);
      const cy = (e.clientY - rect.top) * (H / rect.height);

      if (cy < 60 || cy > 260) { setHoveredPartition(null); return; }

      const boxSize = Math.min(40, 200 / group.n);
      const gap = 20;
      const partitions = group.partitions;
      const diagramWidths = partitions.map((p) => p.parts[0] * boxSize);
      const totalWidth = diagramWidths.reduce((s, w) => s + w + gap, -gap);
      let startX = Math.max(30, (W - totalWidth) / 2);

      for (let pIdx = 0; pIdx < partitions.length; pIdx++) {
        const dw = partitions[pIdx].parts[0] * boxSize;
        if (cx >= startX && cx <= startX + dw) {
          setHoveredPartition(pIdx);
          return;
        }
        startX += dw + gap;
      }
      setHoveredPartition(null);
    },
    [group],
  );

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-pointer"
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMove}
        onMouseLeave={() => setHoveredPartition(null)}
      />
      <div className="p-4 border-t border-border bg-muted/50">
        <div className="flex items-center gap-2 mb-2">
          <label className="text-sm font-medium text-foreground/80">Group:</label>
          {GROUPS.map((g, idx) => (
            <ToggleButton
              pressed={groupIdx === idx}
              onPressedChange={() => { setGroupIdx(idx); setSelectedPartition(0); setHoveredPartition(null); }}
              key={g.name}
              className="font-mono"
            >
              {g.name}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Click a Young diagram to see its hook lengths and the hook length formula for computing
          the dimension. Each partition of n corresponds to an irreducible representation of Sn.
        </p>
      </div>
    </div>
  );
}
