'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 450;

interface Scenario {
  name: string;
  description: string;
  v1Label: string;
  v2Label: string;
  v1Dim: number;
  v2Dim: number;
  isIsomorphic: boolean;
  mapType: 'zero' | 'scalar' | 'isomorphism';
  explanation: string;
}

const SCENARIOS: Scenario[] = [
  {
    name: 'Different Irreps',
    description: 'Intertwiner between non-isomorphic irreducibles',
    v1Label: 'trivial (dim 1)',
    v2Label: 'standard (dim 2)',
    v1Dim: 1,
    v2Dim: 2,
    isIsomorphic: false,
    mapType: 'zero',
    explanation: 'Any G-equivariant map between non-isomorphic irreducible representations must be the zero map.',
  },
  {
    name: 'Same Irrep (over C)',
    description: 'Endomorphism of an irreducible over algebraically closed field',
    v1Label: 'standard (dim 2)',
    v2Label: 'standard (dim 2)',
    v1Dim: 2,
    v2Dim: 2,
    isIsomorphic: true,
    mapType: 'scalar',
    explanation: 'Any G-equivariant endomorphism of an irreducible representation (over C) is a scalar multiple of the identity.',
  },
  {
    name: 'Isomorphic Irreps',
    description: 'Intertwiner between isomorphic copies',
    v1Label: 'V (dim 2)',
    v2Label: 'V\' (dim 2)',
    v1Dim: 2,
    v2Dim: 2,
    isIsomorphic: true,
    mapType: 'isomorphism',
    explanation: 'Any nonzero G-equivariant map between isomorphic irreducible representations is an isomorphism.',
  },
];

export function SchurLemmaDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [animProgress, setAnimProgress] = useState(0);
  const animRef = useRef<number>(0);
  const startTimeRef = useRef(0);

  const easeInOut = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const scenario = SCENARIOS[scenarioIdx];
    const t = easeInOut(animProgress);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Schur's Lemma: ${scenario.name}`, W / 2, 28);

    // Draw two vector spaces as circles
    const v1x = 200, v1y = 200;
    const v2x = 500, v2y = 200;
    // V1
    const r1 = scenario.v1Dim * 30 + 20;
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(v1x, v1y, r1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(244, 114, 182, 0.05)';
    ctx.fill();

    ctx.fillStyle = '#f472b6';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(scenario.v1Label, v1x, v1y - r1 - 12);
    ctx.fillText('V', v1x, v1y + 5);

    // Basis vectors in V1
    for (let i = 0; i < scenario.v1Dim; i++) {
      const angle = (i / scenario.v1Dim) * Math.PI * 2 - Math.PI / 2;
      const bx = v1x + Math.cos(angle) * (r1 * 0.6);
      const by = v1y + Math.sin(angle) * (r1 * 0.6);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // V2
    const r2 = scenario.v2Dim * 30 + 20;
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(v2x, v2y, r2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(167, 139, 250, 0.05)';
    ctx.fill();

    ctx.fillStyle = '#a78bfa';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(scenario.v2Label, v2x, v2y - r2 - 12);
    ctx.fillText('W', v2x, v2y + 5);

    // Basis vectors in V2
    for (let i = 0; i < scenario.v2Dim; i++) {
      const angle = (i / scenario.v2Dim) * Math.PI * 2 - Math.PI / 2;
      const bx = v2x + Math.cos(angle) * (r2 * 0.6);
      const by = v2y + Math.sin(angle) * (r2 * 0.6);
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Arrow between spaces
    const arrowStartX = v1x + r1 + 15;
    const arrowEndX = v2x - r2 - 15;
    const arrowY = v1y;

    if (scenario.mapType === 'zero') {
      // Fading to nothing
      const alpha = 1 - t;
      ctx.strokeStyle = `rgba(148, 163, 184, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(arrowStartX, arrowY);
      ctx.lineTo(arrowEndX, arrowY);
      ctx.stroke();

      // Arrow head
      ctx.fillStyle = `rgba(148, 163, 184, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(arrowEndX, arrowY);
      ctx.lineTo(arrowEndX - 8, arrowY - 5);
      ctx.lineTo(arrowEndX - 8, arrowY + 5);
      ctx.closePath();
      ctx.fill();

      // X mark (fading in)
      if (t > 0.5) {
        const xAlpha = (t - 0.5) / 0.5;
        const midX = (arrowStartX + arrowEndX) / 2;
        ctx.strokeStyle = `rgba(248, 113, 113, ${xAlpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(midX - 12, arrowY - 12);
        ctx.lineTo(midX + 12, arrowY + 12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(midX + 12, arrowY - 12);
        ctx.lineTo(midX - 12, arrowY + 12);
        ctx.stroke();

        ctx.fillStyle = `rgba(248, 113, 113, ${xAlpha})`;
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('\u03C6 = 0', midX, arrowY - 24);
      }

    } else if (scenario.mapType === 'scalar') {
      // Arrow with lambda label
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(arrowStartX, arrowY);
      ctx.lineTo(arrowEndX, arrowY);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(arrowEndX, arrowY);
      ctx.lineTo(arrowEndX - 8, arrowY - 5);
      ctx.lineTo(arrowEndX - 8, arrowY + 5);
      ctx.closePath();
      ctx.fill();

      // Curved arrow back to self (endomorphism)
      const selfArrowR = 30;
      ctx.strokeStyle = `rgba(244, 114, 182, ${t})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(v1x, v1y - r1 - selfArrowR, selfArrowR, Math.PI * 0.7, Math.PI * 0.3, true);
      ctx.stroke();

      ctx.fillStyle = `rgba(52, 211, 153, ${t})`;
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u03C6 = \u03BBId', (arrowStartX + arrowEndX) / 2, arrowY - 20);

      ctx.fillStyle = `rgba(148, 163, 184, ${t})`;
      ctx.font = '12px sans-serif';
      ctx.fillText('\u03BB \u2208 C', (arrowStartX + arrowEndX) / 2, arrowY + 24);

    } else {
      // Isomorphism arrows
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;

      // Forward arrow
      ctx.beginPath();
      ctx.moveTo(arrowStartX, arrowY - 8);
      ctx.lineTo(arrowEndX, arrowY - 8);
      ctx.stroke();
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(arrowEndX, arrowY - 8);
      ctx.lineTo(arrowEndX - 8, arrowY - 13);
      ctx.lineTo(arrowEndX - 8, arrowY - 3);
      ctx.closePath();
      ctx.fill();

      // Backward arrow (fading in)
      ctx.strokeStyle = `rgba(52, 211, 153, ${t})`;
      ctx.beginPath();
      ctx.moveTo(arrowEndX, arrowY + 8);
      ctx.lineTo(arrowStartX, arrowY + 8);
      ctx.stroke();
      ctx.fillStyle = `rgba(52, 211, 153, ${t})`;
      ctx.beginPath();
      ctx.moveTo(arrowStartX, arrowY + 8);
      ctx.lineTo(arrowStartX + 8, arrowY + 3);
      ctx.lineTo(arrowStartX + 8, arrowY + 13);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u2245 isomorphism', (arrowStartX + arrowEndX) / 2, arrowY - 28);
    }

    // Explanation box
    ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
    const boxY = 330;
    const boxH = 80;
    ctx.fillRect(40, boxY, W - 80, boxH);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(40, boxY, W - 80, boxH);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    // Word wrap
    const words = scenario.explanation.split(' ');
    let line = '';
    let lineY = boxY + 22;
    for (const word of words) {
      const test = line + word + ' ';
      if (ctx.measureText(test).width > W - 120) {
        ctx.fillText(line.trim(), W / 2, lineY);
        line = word + ' ';
        lineY += 18;
      } else {
        line = test;
      }
    }
    ctx.fillText(line.trim(), W / 2, lineY);

  }, [scenarioIdx, animProgress]);

  const triggerAnim = useCallback((idx: number) => {
    setScenarioIdx(idx);
    setAnimProgress(0);
    startTimeRef.current = performance.now();
    cancelAnimationFrame(animRef.current);
    const step = () => {
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      const progress = Math.min(elapsed / 1.2, 1);
      setAnimProgress(progress);
      if (progress < 1) animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
  }, []);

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

  useEffect(() => () => cancelAnimationFrame(animRef.current), []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50">
        <div className="flex items-center gap-2 flex-wrap">
          {SCENARIOS.map((s, idx) => (
            <ToggleButton
              pressed={scenarioIdx === idx}
              onPressedChange={() => triggerAnim(idx)}
              key={s.name}
            >
              {s.name}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Schur&apos;s Lemma constrains all possible G-equivariant maps between irreducible representations.
        </p>
      </div>
    </div>
  );
}
