'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 450;

interface Tableau {
  shape: number[];
  filling: number[][];
}

// All standard Young tableaux for partitions of 3 and 4
const TABLEAUX: Record<string, Tableau[]> = {
  '[3]': [
    { shape: [3], filling: [[1, 2, 3]] },
  ],
  '[2,1]': [
    { shape: [2, 1], filling: [[1, 2], [3]] },
    { shape: [2, 1], filling: [[1, 3], [2]] },
  ],
  '[1,1,1]': [
    { shape: [1, 1, 1], filling: [[1], [2], [3]] },
  ],
  '[4]': [
    { shape: [4], filling: [[1, 2, 3, 4]] },
  ],
  '[3,1]': [
    { shape: [3, 1], filling: [[1, 2, 3], [4]] },
    { shape: [3, 1], filling: [[1, 2, 4], [3]] },
    { shape: [3, 1], filling: [[1, 3, 4], [2]] },
  ],
  '[2,2]': [
    { shape: [2, 2], filling: [[1, 2], [3, 4]] },
    { shape: [2, 2], filling: [[1, 3], [2, 4]] },
  ],
  '[2,1,1]': [
    { shape: [2, 1, 1], filling: [[1, 2], [3], [4]] },
    { shape: [2, 1, 1], filling: [[1, 3], [2], [4]] },
    { shape: [2, 1, 1], filling: [[1, 4], [2], [3]] },
  ],
  '[1,1,1,1]': [
    { shape: [1, 1, 1, 1], filling: [[1], [2], [3], [4]] },
  ],
};

const PARTITION_LABELS_3 = ['[3]', '[2,1]', '[1,1,1]'];
const PARTITION_LABELS_4 = ['[4]', '[3,1]', '[2,2]', '[2,1,1]', '[1,1,1,1]'];

const BOX_COLORS = ['#f472b6', '#a78bfa', '#22d3ee', '#34d399', '#fbbf24'];

export function StandardTableauxDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(4);
  const [selectedPartition, setSelectedPartition] = useState('[3,1]');
  const [highlightedTableau, setHighlightedTableau] = useState<number | null>(null);

  const partitionLabels = n === 3 ? PARTITION_LABELS_3 : PARTITION_LABELS_4;
  const tableaux = useMemo(() => TABLEAUX[selectedPartition] || [], [selectedPartition]);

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
    ctx.fillText(`Standard Young Tableaux for ${selectedPartition}`, W / 2, 28);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText(
      `${tableaux.length} standard tableau${tableaux.length !== 1 ? 'x' : ''} = dimension of irreducible representation`,
      W / 2,
      50,
    );

    // Draw each standard tableau
    const boxSize = 50;
    const gap = 40;
    const totalWidth = tableaux.reduce((sum, t) => sum + t.shape[0] * boxSize, 0) + (tableaux.length - 1) * gap;
    let startX = Math.max(40, (W - totalWidth) / 2);
    const startY = 80;

    const pIdx = partitionLabels.indexOf(selectedPartition);
    const color = BOX_COLORS[pIdx % BOX_COLORS.length];

    tableaux.forEach((tab, tIdx) => {
      const isHighlighted = highlightedTableau === tIdx;
      const maxCols = tab.shape[0];
      const tabWidth = maxCols * boxSize;

      // Tableau number
      ctx.fillStyle = isHighlighted ? color : '#64748b';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`T${tIdx + 1}`, startX + tabWidth / 2, startY - 8);

      tab.filling.forEach((row, rowIdx) => {
        row.forEach((val, colIdx) => {
          const x = startX + colIdx * boxSize;
          const y = startY + rowIdx * boxSize;

          // Box fill
          const alpha = isHighlighted ? '50' : '25';
          ctx.fillStyle = color + alpha;
          ctx.fillRect(x + 1, y + 1, boxSize - 2, boxSize - 2);

          // Box border
          ctx.strokeStyle = isHighlighted ? color : color + '80';
          ctx.lineWidth = isHighlighted ? 2.5 : 1.5;
          ctx.strokeRect(x + 1, y + 1, boxSize - 2, boxSize - 2);

          // Number
          ctx.fillStyle = isHighlighted ? '#ffffff' : '#e2e8f0';
          ctx.font = 'bold 18px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(val), x + boxSize / 2, y + boxSize / 2);
        });
      });
      ctx.textBaseline = 'alphabetic';

      // Check arrows showing "increasing" condition
      if (isHighlighted && tab.filling.length > 0) {
        // Show that rows increase left-to-right
        ctx.fillStyle = '#34d399';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        const arrowY = startY + tab.shape.length * boxSize + 15;
        ctx.fillText('rows increase \u2192', startX + tabWidth / 2, arrowY);

        // Show columns increase downward
        ctx.save();
        ctx.translate(startX - 12, startY + (tab.shape.length * boxSize) / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('cols increase \u2192', 0, 0);
        ctx.restore();
      }

      startX += tabWidth + gap;
    });

    // Key insight at bottom
    const insightY = H - 80;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A standard Young tableau has entries 1,...,n increasing along each row and down each column.', W / 2, insightY);
    ctx.fillStyle = '#f472b6';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(
      `Number of standard tableaux = dim of irrep = ${tableaux.length}`,
      W / 2,
      insightY + 24,
    );

    // Conjugate partition visualization
    const conjY = insightY + 50;
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    const shape = tableaux[0]?.shape || [];
    const conjugate = [];
    if (shape.length > 0) {
      for (let c = 0; c < shape[0]; c++) {
        conjugate.push(shape.filter((r) => r > c).length);
      }
    }
    ctx.fillText(
      `Partition: ${selectedPartition}  |  Conjugate: [${conjugate.join(',')}]`,
      W / 2,
      conjY,
    );

  }, [selectedPartition, tableaux, highlightedTableau, partitionLabels]);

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

  const handleCanvasMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (tableaux.length === 0) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (W / rect.width);

      const boxSize = 50;
      const gap = 40;
      const totalWidth = tableaux.length * tableaux[0].shape[0] * boxSize + (tableaux.length - 1) * gap;
      let startX = Math.max(40, (W - totalWidth) / 2);

      for (let tIdx = 0; tIdx < tableaux.length; tIdx++) {
        const tabWidth = tableaux[tIdx].shape[0] * boxSize;
        if (cx >= startX && cx <= startX + tabWidth) {
          setHighlightedTableau(tIdx);
          return;
        }
        startX += tabWidth + gap;
      }
      setHighlightedTableau(null);
    },
    [tableaux],
  );

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-pointer"
        onMouseMove={handleCanvasMove}
        onMouseLeave={() => setHighlightedTableau(null)}
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-sm font-medium text-foreground/80">n:</label>
          {[3, 4].map((val) => (
            <ToggleButton
              pressed={n === val}
              onPressedChange={() => {
                setN(val);
                setSelectedPartition(val === 3 ? '[3]' : '[4]');
                setHighlightedTableau(null);
              }}
              key={val}
              className="font-mono"
            >
              S{val}
            </ToggleButton>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-sm font-medium text-foreground/80">Shape:</label>
          {partitionLabels.map((label) => (
            <ToggleButton
              pressed={selectedPartition === label}
              onPressedChange={() => { setSelectedPartition(label); setHighlightedTableau(null); }}
              key={label}
              className="font-mono"
            >
              {label}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Hover over a tableau to highlight it. The count of standard tableaux for a given shape
          equals the dimension of the corresponding irreducible representation.
        </p>
      </div>
    </div>
  );
}
