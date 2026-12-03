'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

export function MedicalTestDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [prevalence, setPrevalence] = useState(0.01);
  const [sensitivity, setSensitivity] = useState(0.95);
  const [specificity, setSpecificity] = useState(0.95);

  const W = 700;
  const H = 420;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Bayes calculation
    const pDisease = prevalence;
    const pNoDisease = 1 - prevalence;
    const pPosGivenDisease = sensitivity;
    const pPosGivenNoDisease = 1 - specificity;
    const pPos = pPosGivenDisease * pDisease + pPosGivenNoDisease * pNoDisease;
    const pDiseaseGivenPos = (pPosGivenDisease * pDisease) / pPos;

    // Visualize as a population of 10000
    const pop = 10000;
    const sick = Math.round(pop * pDisease);
    const healthy = pop - sick;
    const truePos = Math.round(sick * sensitivity);
    const falseNeg = sick - truePos;
    const falsePos = Math.round(healthy * (1 - specificity));
    const trueNeg = healthy - falsePos;

    // Draw tree diagram
    const centerX = W / 2;

    // Level 0: Population
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Population: ${pop.toLocaleString()}`, centerX, 30);

    // Level 1: Sick vs Healthy
    const sickX = 180;
    const healthyX = 520;
    const y1 = 100;

    // Branches
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = Math.max(1, (sick / pop) * 20);
    ctx.beginPath();
    ctx.moveTo(centerX, 40);
    ctx.lineTo(sickX, y1 - 15);
    ctx.stroke();

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = Math.max(1, (healthy / pop) * 20);
    ctx.beginPath();
    ctx.moveTo(centerX, 40);
    ctx.lineTo(healthyX, y1 - 15);
    ctx.stroke();

    // Sick box
    ctx.fillStyle = '#ef444430';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(sickX - 70, y1 - 15, 140, 45, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('Has Disease', sickX, y1 + 2);
    ctx.font = '11px sans-serif';
    ctx.fillText(`${sick} (${(pDisease * 100).toFixed(1)}%)`, sickX, y1 + 18);

    // Healthy box
    ctx.fillStyle = '#34d39930';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(healthyX - 70, y1 - 15, 140, 45, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('No Disease', healthyX, y1 + 2);
    ctx.font = '11px sans-serif';
    ctx.fillText(`${healthy.toLocaleString()} (${(pNoDisease * 100).toFixed(1)}%)`, healthyX, y1 + 18);

    // Level 2: Test results
    const y2 = 210;
    const tpX = 100;
    const fnX = 260;
    const fpX = 440;
    const tnX = 600;

    const drawBranch = (fromX: number, toX: number, fromY: number, toY: number, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.5, width);
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();
    };

    drawBranch(sickX, tpX, y1 + 30, y2 - 15, '#f59e0b', (truePos / pop) * 80);
    drawBranch(sickX, fnX, y1 + 30, y2 - 15, '#6b7280', (falseNeg / pop) * 80);
    drawBranch(healthyX, fpX, y1 + 30, y2 - 15, '#f59e0b', (falsePos / pop) * 80);
    drawBranch(healthyX, tnX, y1 + 30, y2 - 15, '#6b7280', (trueNeg / pop) * 80);

    // True Positive
    ctx.fillStyle = '#f59e0b30';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tpX - 55, y2 - 15, 110, 48, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('True +', tpX, y2 + 2);
    ctx.font = '10px sans-serif';
    ctx.fillText(`${truePos}`, tpX, y2 + 18);

    // False Negative
    ctx.fillStyle = '#37415130';
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(fnX - 55, y2 - 15, 110, 48, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9ca3af';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('False -', fnX, y2 + 2);
    ctx.font = '10px sans-serif';
    ctx.fillText(`${falseNeg}`, fnX, y2 + 18);

    // False Positive
    ctx.fillStyle = '#f59e0b30';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(fpX - 55, y2 - 15, 110, 48, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('False +', fpX, y2 + 2);
    ctx.font = '10px sans-serif';
    ctx.fillText(`${falsePos}`, fpX, y2 + 18);

    // True Negative
    ctx.fillStyle = '#37415130';
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(tnX - 55, y2 - 15, 110, 48, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9ca3af';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('True -', tnX, y2 + 2);
    ctx.font = '10px sans-serif';
    ctx.fillText(`${trueNeg.toLocaleString()}`, tnX, y2 + 18);

    // Result: all positive tests
    const y3 = 310;
    const allPos = truePos + falsePos;

    ctx.fillStyle = '#f59e0b20';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(centerX - 160, y3 - 15, 320, 55, 10);
    ctx.fill();
    ctx.stroke();

    drawBranch(tpX, centerX - 80, y2 + 33, y3 - 15, '#f59e0b', 1.5);
    drawBranch(fpX, centerX + 80, y2 + 33, y3 - 15, '#f59e0b', 1.5);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`All Positive Tests: ${allPos}`, centerX, y3 + 5);
    ctx.font = '11px sans-serif';
    ctx.fillText(`True positives: ${truePos}  |  False positives: ${falsePos}`, centerX, y3 + 22);

    // Final result
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(
      `P(disease | positive test) = ${truePos} / ${allPos} = ${(pDiseaseGivenPos * 100).toFixed(1)}%`,
      centerX, y3 + 65,
    );

    if (pDiseaseGivenPos < 0.5) {
      ctx.fillStyle = '#ef4444';
      ctx.font = '12px sans-serif';
      ctx.fillText(
        'Even with a positive test, you are more likely HEALTHY than sick!',
        centerX, y3 + 85,
      );
    }
  }, [prevalence, sensitivity, specificity]);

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
              Prevalence: {(prevalence * 100).toFixed(1)}%
            </label>
            <RangeInput
              min={0.001}
              max={0.2}
              step={0.001}
              value={prevalence}
              onChange={(e) => setPrevalence(Number(e.target.value))}
              className="w-32"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Sensitivity: {(sensitivity * 100).toFixed(0)}%
            </label>
            <RangeInput
              min={0.5}
              max={0.999}
              step={0.005}
              value={sensitivity}
              onChange={(e) => setSensitivity(Number(e.target.value))}
              className="w-32"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Specificity: {(specificity * 100).toFixed(0)}%
            </label>
            <RangeInput
              min={0.5}
              max={0.999}
              step={0.005}
              value={specificity}
              onChange={(e) => setSpecificity(Number(e.target.value))}
              className="w-32"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          The base rate fallacy: when a disease is rare, most positive tests are false positives.
          Drag prevalence to see how prior probability dominates the result.
        </p>
      </div>
    </div>
  );
}
