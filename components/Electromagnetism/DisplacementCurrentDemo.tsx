'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const W = 700;
const H = 420;

export function DisplacementCurrentDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef(0);
  const [running, setRunning] = useState(true);
  const timeRef = useRef(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (running) timeRef.current += 0.016;
    const t = timeRef.current;

    // Charge accumulation cycles
    const charge = 0.5 + 0.5 * Math.sin(t * 1.8);
    const wireI = Math.cos(t * 1.8) * 1.8 * 0.5; // dQ/dt

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Displacement Current — Completing Ampere\'s Law', W / 2, 22);

    const plateL = 270;
    const plateR = 430;
    const plateTop = 100;
    const plateBot = 240;
    const plateW = 10;
    const midY = (plateTop + plateBot) / 2;

    // Wires
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    // Left wire
    ctx.beginPath();
    ctx.moveTo(60, midY);
    ctx.lineTo(plateL, midY);
    ctx.stroke();
    // Right wire
    ctx.beginPath();
    ctx.moveTo(plateR + plateW, midY);
    ctx.lineTo(W - 60, midY);
    ctx.stroke();

    // Current dots on wires (animated)
    const dotSpacing = 30;
    const dotSpeed = wireI > 0 ? 1 : -1;
    const dotPhase = t * 40 * dotSpeed;
    ctx.fillStyle = '#fbbf24';
    if (Math.abs(wireI) > 0.05) {
      // Left wire dots
      for (let x = 60; x < plateL; x += dotSpacing) {
        const px = ((x + dotPhase) % (plateL - 60 + dotSpacing));
        const dotX = 60 + ((px % (plateL - 60)) + (plateL - 60)) % (plateL - 60);
        ctx.beginPath();
        ctx.arc(dotX, midY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Right wire dots
      for (let x = plateR + plateW; x < W - 60; x += dotSpacing) {
        const px = ((x + dotPhase) % (W - 60 - plateR - plateW + dotSpacing));
        const dotX = plateR + plateW + ((px % (W - 60 - plateR - plateW)) + (W - 60 - plateR - plateW)) % (W - 60 - plateR - plateW);
        ctx.beginPath();
        ctx.arc(dotX, midY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Current direction arrow on wires
    if (Math.abs(wireI) > 0.05) {
      const dir = wireI > 0 ? 1 : -1;
      ctx.fillStyle = '#fbbf24';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(dir > 0 ? 'I \u2192' : '\u2190 I', 160, midY - 14);
      ctx.fillText(dir > 0 ? 'I \u2192' : '\u2190 I', W - 160, midY - 14);
    }

    // Capacitor plates
    // Left plate
    const leftCharge = charge;
    const chargeColor = `rgba(167, 139, 250, ${0.3 + leftCharge * 0.5})`;
    ctx.fillStyle = '#475569';
    ctx.fillRect(plateL, plateTop, plateW, plateBot - plateTop);
    ctx.fillStyle = chargeColor;
    ctx.fillRect(plateL, plateTop, plateW, plateBot - plateTop);

    // + signs on left plate
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    const chargeCount = Math.round(charge * 5);
    for (let i = 0; i < chargeCount; i++) {
      const cy = plateTop + 20 + i * ((plateBot - plateTop - 40) / 4);
      ctx.fillText('+', plateL + plateW + 12, cy + 4);
    }

    // Right plate
    ctx.fillStyle = '#475569';
    ctx.fillRect(plateR, plateTop, plateW, plateBot - plateTop);
    ctx.fillStyle = chargeColor;
    ctx.fillRect(plateR, plateTop, plateW, plateBot - plateTop);

    // - signs on right plate
    for (let i = 0; i < chargeCount; i++) {
      const cy = plateTop + 20 + i * ((plateBot - plateTop - 40) / 4);
      ctx.fillText('\u2013', plateR - 12, cy + 4);
    }

    // E field between plates (growing with charge)
    const eFieldStrength = charge;
    const numLines = 6;
    ctx.strokeStyle = `rgba(244, 114, 182, ${0.2 + eFieldStrength * 0.6})`;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < numLines; i++) {
      const y = plateTop + 15 + (i / (numLines - 1)) * (plateBot - plateTop - 30);
      ctx.beginPath();
      ctx.moveTo(plateL + plateW + 4, y);
      ctx.lineTo(plateR - 4, y);
      ctx.stroke();
      // Arrow
      ctx.fillStyle = `rgba(244, 114, 182, ${0.2 + eFieldStrength * 0.6})`;
      const arrowX = (plateL + plateW + plateR) / 2 + 20;
      ctx.beginPath();
      ctx.moveTo(arrowX + 5, y);
      ctx.lineTo(arrowX - 3, y - 3);
      ctx.lineTo(arrowX - 3, y + 3);
      ctx.closePath();
      ctx.fill();
    }

    // E-field label
    ctx.fillStyle = '#f472b6';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('E (growing)', (plateL + plateR) / 2 + 5, plateTop - 10);

    // Displacement current visualization (dashed circle in gap like Amperian loop)
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse((plateL + plateR + plateW) / 2, midY, 50, 60, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#a78bfa';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Amperian surface', (plateL + plateR + plateW) / 2, midY + 72);

    // Info panel
    const panelY = 270;
    ctx.fillStyle = 'rgba(15,10,40,0.85)';
    ctx.fillRect(40, panelY, 620, 130);
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 1;
    ctx.strokeRect(40, panelY, 620, 130);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Displacement Current', 56, panelY + 22);

    ctx.font = '12px monospace';
    ctx.fillStyle = '#a78bfa';
    fillMathText(ctx, `I_wire = ${wireI.toFixed(3)} A`, 56, panelY + 46);
    fillMathText(ctx, `\u03B5\u2080(\u2202\u03A6_E/\u2202t) = I_displacement = ${wireI.toFixed(3)} A`, 56, panelY + 66);

    ctx.fillStyle = '#22d3ee';
    ctx.font = '12px sans-serif';
    fillMathText(ctx, 'I_wire = I_displacement  (continuity preserved!)', 56, panelY + 90);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(
      'No real current crosses the gap, but the changing E field acts as an equivalent current.',
      56,
      panelY + 114
    );

    animRef.current = requestAnimationFrame(draw);
  }, [running]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    timeRef.current = 0;
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3">
          <ActionButton onClick={() => setRunning(!running)}>
            {running ? 'Pause' : 'Resume'}
          </ActionButton>
          <ActionButton onClick={() => { timeRef.current = 0; }}>
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Current flows in the wire but cannot cross the capacitor gap. Maxwell realized that the
          changing electric field between the plates acts as a &quot;displacement current,&quot;
          preserving current continuity and completing Ampere&apos;s law.
        </p>
      </div>
    </div>
  );
}
