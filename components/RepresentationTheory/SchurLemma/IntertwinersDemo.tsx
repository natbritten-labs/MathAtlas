'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 400;

// Demonstrate that phi rho(g) = rho'(g) phi  (intertwining condition)
// Using S3 trivial -> trivial and standard -> standard

// Steps of the commutative diagram
const STEPS = [
  { label: 'Start in V', desc: 'Pick a vector v in the representation space V' },
  { label: 'Apply \u03C1(g)', desc: 'Act by the group element g in V' },
  { label: 'Apply \u03C6', desc: 'Map to W with the intertwiner \u03C6' },
  { label: 'Or: \u03C6 first, then \u03C1\'(g)', desc: 'Both paths give the same result: \u03C6(\u03C1(g)v) = \u03C1\'(g)\u03C6(v)' },
];

export function IntertwinersDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);
  const [animProgress, setAnimProgress] = useState(1);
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

    const t = easeInOut(animProgress);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Intertwining Condition: \u03C6 \u2218 \u03C1(g) = \u03C1\'(g) \u2218 \u03C6', W / 2, 28);

    // Draw commutative diagram
    const positions = {
      V:  { x: 180, y: 120 },
      W:  { x: 520, y: 120 },
      V2: { x: 180, y: 300 },
      W2: { x: 520, y: 300 },
    };

    // Nodes
    const drawNode = (label: string, x: number, y: number, color: string, active: boolean) => {
      ctx.strokeStyle = active ? color : color + '60';
      ctx.lineWidth = active ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.stroke();
      if (active) {
        ctx.fillStyle = color + '15';
        ctx.fill();
      }
      ctx.fillStyle = active ? color : color + '80';
      ctx.font = active ? 'bold 16px monospace' : '16px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y);
      ctx.textBaseline = 'alphabetic';
    };

    const activeNodes = [
      step >= 0, // V
      step >= 2, // W
      step >= 1, // V' (rho(g)V)
      step >= 3, // W' (rho'(g)W)
    ];

    drawNode('V', positions.V.x, positions.V.y, '#f472b6', activeNodes[0]);
    drawNode('W', positions.W.x, positions.W.y, '#a78bfa', activeNodes[1]);
    drawNode('V', positions.V2.x, positions.V2.y, '#f472b6', activeNodes[2]);
    drawNode('W', positions.W2.x, positions.W2.y, '#a78bfa', activeNodes[3]);

    // Arrows
    const drawLabeledArrow = (x1: number, y1: number, x2: number, y2: number, label: string, color: string, active: boolean) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.sqrt(dx * dx + dy * dy);
      const ux = dx / len;
      const uy = dy / len;
      const sx = x1 + ux * 35;
      const sy = y1 + uy * 35;
      const ex = x2 - ux * 35;
      const ey = y2 - uy * 35;

      ctx.strokeStyle = active ? color : color + '30';
      ctx.lineWidth = active ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = active ? color : color + '30';
      const headLen = 8;
      const angle = Math.atan2(ey - sy, ex - sx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - headLen * Math.cos(angle - 0.4), ey - headLen * Math.sin(angle - 0.4));
      ctx.lineTo(ex - headLen * Math.cos(angle + 0.4), ey - headLen * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();

      // Label
      ctx.fillStyle = active ? '#e2e8f0' : '#4b5563';
      ctx.font = active ? 'bold 13px monospace' : '12px monospace';
      ctx.textAlign = 'center';
      const mx = (sx + ex) / 2 - uy * 16;
      const my = (sy + ey) / 2 + ux * 16;
      ctx.fillText(label, mx, my);
    };

    // Top arrow: V -> W (phi)
    drawLabeledArrow(positions.V.x, positions.V.y, positions.W.x, positions.W.y, '\u03C6', '#22d3ee', step >= 2 || step === 0);
    // Left arrow: V -> V (rho(g))
    drawLabeledArrow(positions.V.x, positions.V.y, positions.V2.x, positions.V2.y, '\u03C1(g)', '#f472b6', step >= 1);
    // Right arrow: W -> W (rho'(g))
    drawLabeledArrow(positions.W.x, positions.W.y, positions.W2.x, positions.W2.y, "\u03C1'(g)", '#a78bfa', step >= 3);
    // Bottom arrow: V -> W (phi)
    drawLabeledArrow(positions.V2.x, positions.V2.y, positions.W2.x, positions.W2.y, '\u03C6', '#22d3ee', step >= 3);

    // Animated dot traveling along the path
    if (step > 0 && step < 4) {
      let dotX = positions.V.x, dotY = positions.V.y;

      if (step === 1) {
        // Going down: V -> V (rho(g))
        dotX = positions.V.x;
        dotY = positions.V.y + (positions.V2.y - positions.V.y) * t;
      } else if (step === 2) {
        // Going right from V to W (phi on top)
        dotX = positions.V.x + (positions.W.x - positions.V.x) * t;
        dotY = positions.V.y;
      } else if (step === 3) {
        // Both paths meet at W2
        dotX = positions.W2.x;
        dotY = positions.W2.y;
      }

      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // "Commutes!" check mark
    if (step === 3 && t > 0.8) {
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Diagram commutes! \u2713', W / 2, positions.V.y + (positions.V2.y - positions.V.y) / 2);
    }

    // Step description
    if (step < STEPS.length) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(STEPS[step].desc, W / 2, H - 30);
    }

  }, [step, animProgress]);

  const advanceStep = useCallback(() => {
    setStep((prev) => {
      if (prev >= STEPS.length - 1) return 0;
      return prev + 1;
    });
    setAnimProgress(0);
    startTimeRef.current = performance.now();
    cancelAnimationFrame(animRef.current);
    const animate = () => {
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      const progress = Math.min(elapsed / 0.6, 1);
      setAnimProgress(progress);
      if (progress < 1) animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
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
        <ActionButton primary size="default" onClick={advanceStep}>
          {step === 0 ? 'Start' : step >= STEPS.length - 1 ? 'Reset' : 'Next Step'}
        </ActionButton>
        <p className="text-xs text-muted-foreground mt-2">
          Step through the commutative diagram. An intertwiner φ makes both paths
          (down then right, or right then down) give the same result.
        </p>
      </div>
    </div>
  );
}
