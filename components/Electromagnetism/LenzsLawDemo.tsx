'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 420;
const LOOP_CX = 420;
const LOOP_CY = 180;
const LOOP_RX = 30;
const LOOP_RY = 55;

type Mode = 'approaching' | 'retreating';

export function LenzsLawDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef(0);
  const [mode, setMode] = useState<Mode>('approaching');
  const timeRef = useRef(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    timeRef.current += 0.018;
    const t = timeRef.current;

    // Magnet position based on mode
    const approaching = mode === 'approaching';
    const magnetX = approaching
      ? 120 + 140 * (0.5 + 0.5 * Math.sin(t * 1.5 - Math.PI / 2))
      : 380 - 140 * (0.5 + 0.5 * Math.sin(t * 1.5 - Math.PI / 2));
    const magnetY = LOOP_CY;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("Lenz's Law — Induced Field Direction", W / 2, 22);

    ctx.strokeStyle = 'rgba(168,130,255,0.2)';
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(magnetX + 45, magnetY + i * 16);
      ctx.lineTo(LOOP_CX + 60, magnetY + i * 16);
      ctx.stroke();
    }

    // Draw arrow on field lines
    const arrowX = (magnetX + 45 + LOOP_CX) / 2;
    ctx.fillStyle = 'rgba(168,130,255,0.4)';
    for (let i = -2; i <= 2; i += 2) {
      const ay = magnetY + i * 16;
      ctx.beginPath();
      ctx.moveTo(arrowX + 6, ay);
      ctx.lineTo(arrowX - 4, ay - 4);
      ctx.lineTo(arrowX - 4, ay + 4);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('B (external)', arrowX, magnetY - 50);

    // Draw bar magnet
    const magW = 80;
    const magH = 34;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(magnetX - magW / 2, magnetY - magH / 2, magW / 2, magH);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(magnetX, magnetY - magH / 2, magW / 2, magH);
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1;
    ctx.strokeRect(magnetX - magW / 2, magnetY - magH / 2, magW, magH);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('S', magnetX - magW / 4, magnetY + 5);
    ctx.fillText('N', magnetX + magW / 4, magnetY + 5);

    // Motion arrow
    const motionDir = approaching ? 1 : -1;
    const motionX = magnetX + motionDir * 55;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(magnetX, magnetY + magH / 2 + 16);
    ctx.lineTo(motionX, magnetY + magH / 2 + 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(motionX, magnetY + magH / 2 + 16);
    ctx.lineTo(motionX - motionDir * 7, magnetY + magH / 2 + 11);
    ctx.lineTo(motionX - motionDir * 7, magnetY + magH / 2 + 21);
    ctx.closePath();
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(approaching ? 'motion \u2192' : '\u2190 motion', magnetX + motionDir * 25, magnetY + magH / 2 + 32);

    // Draw conducting loop
    ctx.beginPath();
    ctx.ellipse(LOOP_CX, LOOP_CY, LOOP_RX, LOOP_RY, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Induced current dots
    const currentDir = approaching ? -1 : 1;
    const dotCount = 10;
    const dotSpeed = 2;
    for (let i = 0; i < dotCount; i++) {
      const angle = ((i / dotCount) * Math.PI * 2 + t * dotSpeed * currentDir) % (Math.PI * 2);
      const dx = LOOP_CX + LOOP_RX * Math.cos(angle);
      const dy = LOOP_CY + LOOP_RY * Math.sin(angle);
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#f472b6';
      ctx.fill();
    }

    // Induced B-field arrows inside loop
    const inducedColor = approaching ? '#22d3ee' : '#fb923c';
    const inducedDir = approaching ? -1 : 1; // opposing or supporting
    ctx.strokeStyle = inducedColor;
    ctx.fillStyle = inducedColor;
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      const ay = LOOP_CY + i * 22;
      const startX = LOOP_CX - 12;
      const endX = LOOP_CX + inducedDir * -20 - 12;
      ctx.beginPath();
      ctx.moveTo(startX, ay);
      ctx.lineTo(endX, ay);
      ctx.stroke();
      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(endX, ay);
      ctx.lineTo(endX + inducedDir * 6, ay - 3);
      ctx.lineTo(endX + inducedDir * 6, ay + 3);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = inducedColor;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('B (induced)', LOOP_CX, LOOP_CY - LOOP_RY - 12);

    const forceLabel = approaching
      ? 'Induced field OPPOSES approaching magnet (repels)'
      : 'Induced field ATTRACTS retreating magnet (tries to maintain flux)';
    const forceColor = approaching ? '#22d3ee' : '#fb923c';
    const panelY = 280;
    ctx.fillStyle = 'rgba(15,10,40,0.85)';
    ctx.fillRect(40, panelY, 620, 110);
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 1;
    ctx.strokeRect(40, panelY, 620, 110);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText("Lenz's Law: Induced current opposes the change in flux", 56, panelY + 24);

    ctx.fillStyle = forceColor;
    ctx.font = '12px sans-serif';
    ctx.fillText(forceLabel, 56, panelY + 50);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(
      approaching
        ? '\u03A6 increasing \u2192 Induced B opposes increase \u2192 Points away from magnet'
        : '\u03A6 decreasing \u2192 Induced B opposes decrease \u2192 Points toward magnet',
      56,
      panelY + 74
    );

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.fillText('The induced current always acts to conserve magnetic flux through the loop.', 56, panelY + 96);

    animRef.current = requestAnimationFrame(draw);
  }, [mode]);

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
          <span className="text-sm font-medium text-foreground/80">Mode:</span>
          <ToggleButton
            pressed={mode === 'approaching'}
            onPressedChange={() => { setMode('approaching'); timeRef.current = 0; }}
          >
            Magnet Approaching
          </ToggleButton>
          <ToggleButton
            pressed={mode === 'retreating'}
            onPressedChange={() => { setMode('retreating'); timeRef.current = 0; }}
          >
            Magnet Retreating
          </ToggleButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Lenz&apos;s Law: the induced current creates a magnetic field that opposes the change
          causing it. Approaching magnet is repelled; retreating magnet is attracted.
        </p>
      </div>
    </div>
  );
}
