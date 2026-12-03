'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

export function SumFormulaDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(5);
  const [showFormula, setShowFormula] = useState(false);
  const [showDoubling, setShowDoubling] = useState(false);

  // Calculate sum
  const sum = (n * (n + 1)) / 2;

  // Draw visualization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const blockSize = Math.min(30, (canvas.width - 100) / (n + 2));
    const startX = 40;
    const startY = canvas.height - 40;

    // Draw staircase of blocks (1 + 2 + 3 + ... + n)
    for (let col = 1; col <= n; col++) {
      for (let row = 1; row <= col; row++) {
        const x = startX + (col - 1) * blockSize;
        const y = startY - row * blockSize;

        ctx.fillStyle = '#93c5fd';
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 1;
        ctx.fillRect(x, y, blockSize - 2, blockSize - 2);
        ctx.strokeRect(x, y, blockSize - 2, blockSize - 2);
      }

      // Column label
      ctx.fillStyle = '#374151';
      ctx.font = '12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(`${col}`, startX + (col - 0.5) * blockSize, startY + 15);
    }

    // If showing doubling trick
    if (showDoubling) {
      // Draw mirrored staircase (rotated 180 degrees)
      for (let col = 1; col <= n; col++) {
        for (let row = col + 1; row <= n + 1; row++) {
          const x = startX + (col - 1) * blockSize;
          const y = startY - row * blockSize;

          ctx.fillStyle = '#fca5a5';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1;
          ctx.fillRect(x, y, blockSize - 2, blockSize - 2);
          ctx.strokeRect(x, y, blockSize - 2, blockSize - 2);
        }
      }

      // Draw rectangle outline
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.strokeRect(startX, startY - (n + 1) * blockSize, n * blockSize, (n + 1) * blockSize);

      // Label the rectangle
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText(`n × (n+1) = ${n} × ${n + 1} = ${n * (n + 1)}`, startX + n * blockSize + 20, startY - (n * blockSize) / 2);
      ctx.fillText(`So sum = ${n * (n + 1)} ÷ 2 = ${sum}`, startX + n * blockSize + 20, startY - (n * blockSize) / 2 + 20);
    }

    // Draw sum equation
    ctx.fillStyle = '#374151';
    ctx.font = '14px system-ui';
    ctx.textAlign = 'left';

    let sumStr = '';
    for (let i = 1; i <= n; i++) {
      sumStr += i;
      if (i < n) sumStr += ' + ';
    }
    sumStr += ` = ${sum}`;

    ctx.fillText(sumStr, 10, 25);

    if (showFormula) {
      ctx.fillStyle = '#059669';
      ctx.font = 'bold 14px system-ui';
      ctx.fillText(`Formula: n(n+1)/2 = ${n}×${n + 1}/2 = ${sum}`, 10, 45);
    }
  }, [n, showFormula, showDoubling, sum]);

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Sum Formula: 1 + 2 + ... + n
      </h3>
      <p className="text-muted-foreground mb-4">
        Visualize why the sum of the first n positive integers equals n(n+1)/2.
        This classic formula can be proven by induction!
      </p>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <ActionButton onClick={() => setN(Math.max(1, n - 1))} disabled={n <= 1}>
            <ChevronLeft className="w-5 h-5" />
          </ActionButton>
          <span className="text-lg font-mono w-12 text-center text-foreground">
            n = {n}
          </span>
          <ActionButton onClick={() => setN(Math.min(10, n + 1))} disabled={n >= 10}>
            <ChevronRight className="w-5 h-5" />
          </ActionButton>
        </div>

        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={showFormula}
            onChange={(e) => setShowFormula(e.target.checked)}
            className="rounded"
          />
          Show formula
        </label>

        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={showDoubling}
            onChange={(e) => setShowDoubling(e.target.checked)}
            className="rounded"
          />
          Show doubling trick
        </label>
      </div>

      {/* Canvas */}
      <div className="bg-muted/50 rounded-lg p-2 border border-border">
        <canvas ref={canvasRef} width={500} height={280} className="w-full" />
      </div>

      {/* Explanation */}
      {showDoubling && (
        <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-800 dark:text-green-200 mb-1">
            The Doubling Trick
          </h4>
          <p className="text-sm text-green-700 dark:text-green-300">
            Take two copies of the staircase. Flip one upside-down and combine them to form
            a rectangle of size n × (n+1). Since this rectangle represents 2× the sum,
            we get: <strong>Sum = n(n+1)/2</strong>
          </p>
        </div>
      )}

      {/* Induction connection */}
      <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">
          Proving by Induction
        </h4>
        <p className="text-sm text-rose-700 dark:text-rose-300">
          <strong>Base case (n=1):</strong> 1 = 1(2)/2 = 1 ✓
          <br />
          <strong>Inductive step:</strong> If 1+2+...+k = k(k+1)/2, then
          <br />
          1+2+...+k+(k+1) = k(k+1)/2 + (k+1) = (k+1)(k+2)/2 ✓
        </p>
      </div>
    </div>
  );
}
