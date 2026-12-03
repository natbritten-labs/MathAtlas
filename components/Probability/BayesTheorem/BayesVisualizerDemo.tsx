'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

export function BayesVisualizerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [priorA, setPriorA] = useState(0.5);
  const [likelihoodA, setLikelihoodA] = useState(0.8);
  const [likelihoodB, setLikelihoodB] = useState(0.3);

  const W = 700;
  const H = 350;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const priorB = 1 - priorA;
    const pEvidence = likelihoodA * priorA + likelihoodB * priorB;
    const posteriorA = (likelihoodA * priorA) / pEvidence;
    const posteriorB = 1 - posteriorA;

    const barAreaTop = 60;
    const barAreaBottom = H - 40;
    const barHeight = barAreaBottom - barAreaTop;
    const barWidth = 100;

    // Three columns: Prior, Likelihood, Posterior
    const col1 = 110;
    const col2 = W / 2;
    const col3 = W - 110;

    const drawStackedBar = (cx: number, topFrac: number, bottomFrac: number, topColor: string, bottomColor: string, topLabel: string, bottomLabel: string) => {
      const x = cx - barWidth / 2;
      const topH = topFrac * barHeight;
      const botH = bottomFrac * barHeight;

      // Top segment (Hypothesis A)
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.roundRect(x, barAreaTop, barWidth, topH, [6, 6, 0, 0]);
      ctx.fill();

      // Bottom segment (Hypothesis B)
      ctx.fillStyle = bottomColor;
      ctx.beginPath();
      ctx.roundRect(x, barAreaTop + topH, barWidth, botH, [0, 0, 6, 6]);
      ctx.fill();

      // Labels
      if (topFrac > 0.08) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${(topFrac * 100).toFixed(1)}%`, cx, barAreaTop + topH / 2 + 5);
      }
      if (bottomFrac > 0.08) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${(bottomFrac * 100).toFixed(1)}%`, cx, barAreaTop + topH + botH / 2 + 5);
      }

      // Side labels
      ctx.fillStyle = topColor;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      if (topFrac > 0.05) ctx.fillText(topLabel, cx + barWidth / 2 + 6, barAreaTop + topH / 2 + 4);
      ctx.fillStyle = bottomColor;
      if (bottomFrac > 0.05) ctx.fillText(bottomLabel, cx + barWidth / 2 + 6, barAreaTop + topH + botH / 2 + 4);
    };

    // Column headers
    ctx.fillStyle = '#9ca3af';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Prior', col1, 40);
    ctx.fillText('Likelihood', col2, 40);
    ctx.fillText('Posterior', col3, 40);

    // Prior
    drawStackedBar(col1, priorA, priorB, '#f59e0b', '#6366f1', 'H\u2081', 'H\u2082');

    // Likelihood: show as two separate bars side by side
    const lBarW = 40;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(col2 - lBarW - 5, barAreaTop + (1 - likelihoodA) * barHeight, lBarW, likelihoodA * barHeight);
    ctx.fillStyle = '#6366f1';
    ctx.fillRect(col2 + 5, barAreaTop + (1 - likelihoodB) * barHeight, lBarW, likelihoodB * barHeight);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`P(E|H\u2081)`, col2 - lBarW / 2 - 5, barAreaBottom + 14);
    ctx.fillText(`${(likelihoodA * 100).toFixed(0)}%`, col2 - lBarW / 2 - 5, barAreaTop + (1 - likelihoodA) * barHeight - 5);
    ctx.fillStyle = '#6366f1';
    ctx.fillText(`P(E|H\u2082)`, col2 + lBarW / 2 + 5, barAreaBottom + 14);
    ctx.fillText(`${(likelihoodB * 100).toFixed(0)}%`, col2 + lBarW / 2 + 5, barAreaTop + (1 - likelihoodB) * barHeight - 5);

    // Posterior
    drawStackedBar(col3, posteriorA, posteriorB, '#f59e0b', '#6366f1', 'H\u2081', 'H\u2082');

    // Arrows
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    const arrowY = barAreaTop + barHeight / 2;
    // Arrow 1
    ctx.beginPath();
    ctx.moveTo(col1 + barWidth / 2 + 15, arrowY);
    ctx.lineTo(col2 - lBarW - 20, arrowY);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(col2 - lBarW - 20, arrowY);
    ctx.lineTo(col2 - lBarW - 28, arrowY - 4);
    ctx.lineTo(col2 - lBarW - 28, arrowY + 4);
    ctx.fill();

    // Arrow 2
    ctx.beginPath();
    ctx.moveTo(col2 + lBarW + 20, arrowY);
    ctx.lineTo(col3 - barWidth / 2 - 15, arrowY);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(col3 - barWidth / 2 - 15, arrowY);
    ctx.lineTo(col3 - barWidth / 2 - 23, arrowY - 4);
    ctx.lineTo(col3 - barWidth / 2 - 23, arrowY + 4);
    ctx.fill();

    // Multiplication signs
    ctx.fillStyle = '#9ca3af';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u00D7', (col1 + col2) / 2, arrowY - 10);
    ctx.fillText('=', (col2 + col3) / 2, arrowY - 10);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("Bayes' Theorem: Prior \u00D7 Likelihood \u221D Posterior", W / 2, 18);
  }, [priorA, likelihoodA, likelihoodB]);

  useEffect(() => { draw(); }, [draw]);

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

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Prior P(H&#x2081;): {(priorA * 100).toFixed(0)}%
            </label>
            <RangeInput
              min={0.01}
              max={0.99}
              step={0.01}
              value={priorA}
              onChange={(e) => setPriorA(Number(e.target.value))}
              className="w-28"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              P(E|H&#x2081;): {(likelihoodA * 100).toFixed(0)}%
            </label>
            <RangeInput
              min={0.01}
              max={0.99}
              step={0.01}
              value={likelihoodA}
              onChange={(e) => setLikelihoodA(Number(e.target.value))}
              className="w-28"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              P(E|H&#x2082;): {(likelihoodB * 100).toFixed(0)}%
            </label>
            <RangeInput
              min={0.01}
              max={0.99}
              step={0.01}
              value={likelihoodB}
              onChange={(e) => setLikelihoodB(Number(e.target.value))}
              className="w-28"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Bayes&apos; theorem combines your prior belief with new evidence (likelihood) to produce
          an updated posterior belief. Drag the sliders to see how prior and evidence compete.
        </p>
      </div>
    </div>
  );
}
