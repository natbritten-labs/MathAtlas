'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface PolyPair {
  label: string;
  dividend: number[]; // coefficients in descending degree order
  divisor: number[];
}

const PRESETS: PolyPair[] = [
  { label: '(x\u00B3+2x+1) \u00F7 (x+1)', dividend: [1, 0, 2, 1], divisor: [1, 1] },
  { label: '(x\u2074\u22121) \u00F7 (x\u00B2+1)', dividend: [1, 0, 0, 0, -1], divisor: [1, 0, 1] },
  { label: '(2x\u00B3+3x\u00B2+x+5) \u00F7 (x+2)', dividend: [2, 3, 1, 5], divisor: [1, 2] },
  { label: '(x\u2074+x\u00B3\u22122x+1) \u00F7 (x\u00B2\u22121)', dividend: [1, 1, 0, -2, 1], divisor: [1, 0, -1] },
];

function polyToStr(coeffs: number[]): string {
  if (coeffs.length === 0) return '0';
  const deg = coeffs.length - 1;
  const terms: string[] = [];
  for (let i = 0; i < coeffs.length; i++) {
    const c = coeffs[i];
    const d = deg - i;
    if (c === 0) continue;
    let term = '';
    const absC = Math.abs(c);
    const sign = c < 0 ? '\u2212' : (terms.length > 0 ? '+' : '');
    if (d === 0) term = `${sign}${absC}`;
    else if (d === 1) term = `${sign}${absC === 1 ? '' : absC}x`;
    else term = `${sign}${absC === 1 ? '' : absC}x${sup(d)}`;
    terms.push(term);
  }
  return terms.length === 0 ? '0' : terms.join('');
}

function sup(n: number): string {
  const s: Record<string, string> = {
    '0': '\u2070', '1': '\u00B9', '2': '\u00B2', '3': '\u00B3',
    '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077',
  };
  return String(n).split('').map(d => s[d] || d).join('');
}

interface DivStep {
  quotientTerm: number[];  // single-term coefficients (descending)
  subtracted: number[];     // what gets subtracted (padded)
  remainder: number[];      // new remainder after subtraction
}

function computeSteps(dividend: number[], divisor: number[]): DivStep[] {
  const steps: DivStep[] = [];
  let current = [...dividend];
  const dDeg = divisor.length - 1;

  while (current.length > 0 && current.length - 1 >= dDeg) {
    // Remove leading zeros
    while (current.length > 1 && current[0] === 0) current.shift();
    if (current.length - 1 < dDeg) break;

    const factor = current[0] / divisor[0];
    const termDeg = current.length - 1 - dDeg;

    // Build quotient term as full polynomial
    const qTerm = new Array(termDeg + 1).fill(0);
    qTerm[0] = factor;

    // Build subtracted polynomial (aligned)
    const sub = new Array(current.length).fill(0);
    for (let j = 0; j < divisor.length; j++) {
      sub[j] = factor * divisor[j];
    }

    // Subtract
    const newCurrent: number[] = [];
    for (let j = 0; j < current.length; j++) {
      newCurrent.push(Math.round((current[j] - sub[j]) * 1000) / 1000);
    }

    steps.push({
      quotientTerm: qTerm,
      subtracted: sub,
      remainder: [...newCurrent],
    });

    // Remove leading zero
    current = newCurrent.slice(1);
  }

  return steps;
}

export function PolynomialDivisionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const autoRef = useRef<number>(0);
  const preset = PRESETS[presetIdx];
  const W = 700;
  const H = 420;

  const steps = useMemo(() => computeSteps(preset.dividend, preset.divisor), [preset]);
  const maxStep = steps.length;
  const visibleStep = Math.min(step, maxStep);

  useEffect(() => {
    if (!autoPlay) return;
    if (step >= maxStep) { setAutoPlay(false); return; }
    autoRef.current = window.setTimeout(() => setStep(s => s + 1), 1200);
    return () => clearTimeout(autoRef.current);
  }, [autoPlay, step, maxStep]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fillRect(0, 0, W, H);

    const font = '13px ui-monospace, monospace';
    const boldFont = 'bold 13px ui-monospace, monospace';
    const labelFont = '11px ui-sans-serif, system-ui, sans-serif';

    // Title
    ctx.font = 'bold 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#a7f3d0' : '#065f46';
    ctx.textAlign = 'center';
    ctx.fillText('Polynomial Long Division over Q', W / 2, 22);

    const startX = 80;
    const startY = 60;
    const lineH = 32;

    // Draw divisor
    ctx.font = boldFont;
    ctx.fillStyle = isDark ? '#60a5fa' : '#2563eb';
    ctx.textAlign = 'right';
    ctx.fillText(polyToStr(preset.divisor), startX - 10, startY);

    // Division bracket
    ctx.strokeStyle = isDark ? '#6b7280' : '#374151';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX - 4, startY - 18);
    ctx.lineTo(startX - 4, startY + 6);
    ctx.lineTo(W - 40, startY + 6);
    ctx.stroke();

    // Draw dividend
    ctx.font = font;
    ctx.fillStyle = isDark ? '#e5e7eb' : '#1f2937';
    ctx.textAlign = 'left';
    ctx.fillText(polyToStr(preset.dividend), startX + 6, startY);

    // Build quotient up to current step
    const quotientTerms: string[] = [];
    for (let i = 0; i < visibleStep; i++) {
      quotientTerms.push(polyToStr(steps[i].quotientTerm));
    }

    // Draw quotient above the line
    if (quotientTerms.length > 0) {
      ctx.font = boldFont;
      ctx.fillStyle = isDark ? '#a7f3d0' : '#047857';
      ctx.textAlign = 'left';
      ctx.fillText(quotientTerms.join(' + '), startX + 6, startY - 22);
    }

    // Draw steps
    const stepColors = ['#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#3b82f6'];
    let y = startY + lineH;

    for (let i = 0; i < visibleStep; i++) {
      const color = stepColors[i % stepColors.length];
      const s = steps[i];

      // Subtracted line
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      const subStr = '\u2212(' + polyToStr(s.subtracted) + ')';
      ctx.fillText(subStr, startX + 6, y);

      // Horizontal line
      y += 6;
      ctx.strokeStyle = isDark ? '#4b5563' : '#9ca3af';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(W - 60, y);
      ctx.stroke();
      y += lineH - 6;

      // Remainder
      ctx.font = font;
      ctx.fillStyle = isDark ? '#e5e7eb' : '#1f2937';
      const remStr = polyToStr(s.remainder);
      ctx.fillText(remStr, startX + 6, y);
      y += lineH;
    }

    // Final result
    if (visibleStep === maxStep && maxStep > 0) {
      const finalRem = steps[maxStep - 1].remainder;
      // Strip leading zeros
      let remCoeffs = finalRem;
      while (remCoeffs.length > 1 && remCoeffs[0] === 0) remCoeffs = remCoeffs.slice(1);

      y += 10;
      ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = isDark ? '#a7f3d0' : '#047857';
      ctx.textAlign = 'left';
      ctx.fillText(`Quotient: ${quotientTerms.join(' + ')}`, startX, y);
      y += 20;
      ctx.fillText(`Remainder: ${polyToStr(remCoeffs)}`, startX, y);
    }

    // Step indicator
    ctx.font = labelFont;
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.textAlign = 'right';
    ctx.fillText(`Step ${visibleStep} / ${maxStep}`, W - 20, H - 10);
  }, [preset, steps, visibleStep, maxStep, W, H]);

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
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2 mb-2">
          {PRESETS.map((p, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => { setPresetIdx(i); setStep(0); setAutoPlay(false); }}
              key={p.label}
              className="font-mono"
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <ActionButton
            onClick={() => setStep(s => Math.min(s + 1, maxStep))}
            disabled={step >= maxStep}
          >
            Next Step
          </ActionButton>
          <ActionButton onClick={() => { setStep(0); setAutoPlay(true); }}>
            Auto Play
          </ActionButton>
          <ActionButton onClick={() => { setStep(0); setAutoPlay(false); }}>
            Reset
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
