'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const STAGES: { step: number; title: string; description: string }[] = [
  { step: 0, title: 'Initial Manifold', description: 'Start with an arbitrary simply connected, closed 3-manifold M with some Riemannian metric.' },
  { step: 1, title: 'Ricci Flow Begins', description: 'Evolve the metric by dg/dt = -2 Ric(g). The geometry begins to smooth out and become more uniform.' },
  { step: 2, title: 'Neckpinch Forms', description: 'At time T\u2081, a singularity develops: a thin neck forms where curvature blows up. The manifold is about to pinch off.' },
  { step: 3, title: 'Surgery #1', description: 'Cut along the neck and cap off each piece with standard hemispherical caps. Two separate pieces now exist.' },
  { step: 4, title: 'Flow Continues', description: 'Restart Ricci flow on each piece independently. The left piece smooths toward round. The right piece develops another pinch.' },
  { step: 5, title: 'Surgery #2', description: 'The right piece undergoes another surgery. One fragment goes extinct (collapses), the other continues evolving.' },
  { step: 6, title: 'Convergence', description: 'All surviving pieces have become round \u2014 each is homeomorphic to S\u00b3. The original manifold was indeed S\u00b3!' },
];

export function RicciFlowSurgeryTimelineDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const canvasSizeRef = useRef({ width: 700, height: 420 });

  const [currentStep, setCurrentStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const autoPlayRef = useRef(false);

  autoPlayRef.current = autoPlay;

  // Handle resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.min(Math.floor(rect.width), 800);
        canvasSizeRef.current = { width: w, height: 420 };
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = w;
          canvas.height = 420;
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Auto-play timer
  useEffect(() => {
    if (!autoPlay) return;
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= STAGES.length - 1) {
          setAutoPlay(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2500);
    return () => clearInterval(interval);
  }, [autoPlay]);

  const nextStep = useCallback(() => {
    setCurrentStep((prev) => Math.min(prev + 1, STAGES.length - 1));
  }, []);

  const prevStep = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }, []);

  const reset = useCallback(() => {
    setCurrentStep(0);
    setAutoPlay(false);
  }, []);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    let time = 0;

    const draw = () => {
      const { width, height } = canvasSizeRef.current;
      time += 0.016;

      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, width, height);

      // Draw timeline bar at top
      const timelineY = 35;
      const timelineLeft = 40;
      const timelineRight = width - 40;
      const timelineWidth = timelineRight - timelineLeft;

      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(timelineLeft, timelineY);
      ctx.lineTo(timelineRight, timelineY);
      ctx.stroke();

      // Progress fill
      const progressWidth = (currentStep / (STAGES.length - 1)) * timelineWidth;
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(timelineLeft, timelineY);
      ctx.lineTo(timelineLeft + progressWidth, timelineY);
      ctx.stroke();

      // Step dots
      for (let i = 0; i < STAGES.length; i++) {
        const x = timelineLeft + (i / (STAGES.length - 1)) * timelineWidth;
        ctx.beginPath();
        ctx.arc(x, timelineY, i <= currentStep ? 8 : 5, 0, Math.PI * 2);
        ctx.fillStyle = i <= currentStep ? '#f97316' : '#374151';
        ctx.fill();
        if (i === currentStep) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Step numbers
        ctx.fillStyle = i <= currentStep ? '#fff' : '#6b7280';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${i}`, x, timelineY + 4);
      }

      // Title and description
      const stage = STAGES[currentStep];
      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(stage.title, width / 2, timelineY + 30);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      wrapText(ctx, stage.description, width / 2, timelineY + 48, width - 80, 16);

      // Draw the visualization below
      const vizTop = 110;
      const vizHeight = height - vizTop - 20;
      const vizCx = width / 2;
      const vizCy = vizTop + vizHeight / 2;

      drawStage(ctx, currentStep, vizCx, vizCy, time);

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [currentStep]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          width={700}
          height={420}
          className="w-full rounded"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-4">
        <ActionButton onClick={prevStep} size="default" disabled={currentStep === 0}>
          Previous
        </ActionButton>

        <ActionButton
          primary
          size="default"
          onClick={nextStep}
          disabled={currentStep >= STAGES.length - 1}
        >
          Next Step
        </ActionButton>

        <ActionButton primary tone="amber" size="default" onClick={() => setAutoPlay(!autoPlay)}>
          {autoPlay ? 'Pause Auto' : 'Auto-Play'}
        </ActionButton>

        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>

        <span className="text-sm text-muted-foreground ml-auto">
          Step {currentStep + 1} / {STAGES.length}
        </span>
      </div>
    </div>
  );
}

function drawStage(
  ctx: CanvasRenderingContext2D,
  step: number,
  cx: number,
  cy: number,
  time: number
) {
  switch (step) {
    case 0:
      drawBlob(ctx, cx, cy, 70, '#f97316', 0.3, time, 'M');
      break;

    case 1: {
      // Smoothing blob
      const smooth = 0.15 + Math.sin(time * 0.5) * 0.05;
      drawBlob(ctx, cx, cy, 65, '#fb923c', smooth, time, 'M');
      // Arrows showing smoothing
      drawFlowArrows(ctx, cx, cy, 65, time);
      break;
    }

    case 2: {
      // Neckpinch forming
      drawPinchingBlob(ctx, cx, cy, 60, time);
      break;
    }

    case 3: {
      // After surgery — two pieces
      const gap = 90;
      drawBlob(ctx, cx - gap, cy, 40, '#f97316', 0.15, time, 'M\u2081');
      drawBlob(ctx, cx + gap, cy, 45, '#fbbf24', 0.2, time, 'M\u2082');
      // Surgery cut indicators
      drawSurgeryCut(ctx, cx, cy);
      // Caps
      drawCap(ctx, cx - gap + 40, cy, 'right');
      drawCap(ctx, cx + gap - 45, cy, 'left');
      break;
    }

    case 4: {
      // Left piece smoothing, right piece pinching
      const gap = 100;
      const leftSmooth = 0.08 + Math.sin(time * 0.5) * 0.03;
      drawBlob(ctx, cx - gap, cy, 35, '#22c55e', leftSmooth, time, 'M\u2081');
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('smoothing...', cx - gap, cy + 55);

      drawPinchingBlob(ctx, cx + gap, cy, 40, time);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('pinching...', cx + gap, cy + 55);
      break;
    }

    case 5: {
      // Left piece round, right splits into extinct + continuing
      const leftX = cx - 140;
      const rightTopX = cx + 60;
      const rightBotX = cx + 140;

      // Left — nearly round
      drawSphereShape(ctx, leftX, cy, 30, '#22c55e', time);
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('\u2713 S\u00b3', leftX, cy + 50);

      // Right top — going extinct
      const extinctAlpha = 0.4 + Math.sin(time * 2) * 0.2;
      ctx.globalAlpha = extinctAlpha;
      drawBlob(ctx, rightTopX, cy - 40, 18, '#6b7280', 0.1, time, '');
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#6b7280';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('extinct', rightTopX, cy - 40 + 30);

      // Right bottom — still evolving
      drawBlob(ctx, rightBotX, cy + 30, 25, '#fbbf24', 0.12, time, 'M\u2083');

      // Surgery lines
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rightTopX + 20, cy - 40 + 18);
      ctx.lineTo(rightBotX - 25, cy + 30 - 18);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 6: {
      // All pieces round
      const positions = [
        { x: cx - 100, y: cy },
        { x: cx + 20, y: cy - 30 },
        { x: cx + 100, y: cy + 20 },
      ];

      for (let i = 0; i < positions.length; i++) {
        const p = positions[i];
        drawSphereShape(ctx, p.x, p.y, 25 + i * 3, '#22c55e', time + i);
        ctx.fillStyle = '#22c55e';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('\u2713 S\u00b3', p.x, p.y + 42);
      }

      // Victory text
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('All pieces are S\u00b3 \u2014 Conjecture proved!', cx, cy + 90);

      // Glow effect
      const glowAlpha = 0.1 + Math.sin(time * 2) * 0.05;
      ctx.beginPath();
      ctx.arc(cx, cy, 140, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251, 191, 36, ${glowAlpha})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
  }
}

function drawBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  bumpiness: number,
  time: number,
  label: string
) {
  const numPts = 64;
  ctx.beginPath();
  for (let i = 0; i <= numPts; i++) {
    const angle = (i / numPts) * Math.PI * 2;
    const bump = 1 + bumpiness * (
      Math.sin(angle * 3 + time * 0.8) * 0.4 +
      Math.sin(angle * 5 - time * 0.6) * 0.3 +
      Math.cos(angle * 2 + time * 1.1) * 0.3
    );
    const r = radius * bump;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(cx - radius * 0.2, cy - radius * 0.2, 0, cx, cy, radius * 1.3);
  grad.addColorStop(0, color + '40');
  grad.addColorStop(1, color + '10');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (label) {
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy);
    ctx.textBaseline = 'alphabetic';
  }
}

function drawPinchingBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  time: number
) {
  const pinch = 0.3 + Math.sin(time * 1.5) * 0.1;
  const numPts = 64;

  ctx.beginPath();
  for (let i = 0; i <= numPts; i++) {
    const angle = (i / numPts) * Math.PI * 2;
    // Create a dumbbell/pinch shape
    const xRaw = Math.cos(angle);
    const pinchFactor = 1 - (1 - pinch) * Math.exp(-xRaw * xRaw * 8);
    const r = radius * (Math.abs(xRaw) > 0.3 ? 1.1 : pinchFactor);
    const x = cx + Math.cos(angle) * radius * 1.3;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  ctx.fillStyle = 'rgba(249, 115, 22, 0.15)';
  ctx.fill();
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Highlight the neck
  ctx.beginPath();
  ctx.arc(cx, cy, radius * pinch + 2, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 3]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Arrow pointing to neck
  ctx.fillStyle = '#ef4444';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('\u2193 neckpinch', cx, cy - radius - 8);
}

function drawSphereShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  time: number
) {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, 0, cx, cy, radius);
  grad.addColorStop(0, color + '50');
  grad.addColorStop(1, color + '15');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glow pulse
  const glowR = radius + 5 + Math.sin(time * 2) * 3;
  ctx.beginPath();
  ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
  ctx.strokeStyle = color + '30';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawFlowArrows(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  time: number
) {
  ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
  ctx.lineWidth = 1.5;
  const numArrows = 8;
  for (let i = 0; i < numArrows; i++) {
    const angle = (i / numArrows) * Math.PI * 2;
    const outerR = radius + 25 + Math.sin(time * 2 + i) * 5;
    const innerR = radius + 8;
    const x1 = cx + Math.cos(angle) * outerR;
    const y1 = cy + Math.sin(angle) * outerR;
    const x2 = cx + Math.cos(angle) * innerR;
    const y2 = cy + Math.sin(angle) * innerR;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // Arrowhead
    const aLen = 5;
    const aAngle = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(aAngle - 0.4) * aLen, y2 - Math.sin(aAngle - 0.4) * aLen);
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(aAngle + 0.4) * aLen, y2 - Math.sin(aAngle + 0.4) * aLen);
    ctx.stroke();
  }
}

function drawSurgeryCut(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number
) {
  // Scissors / cut line
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, cy - 60);
  ctx.lineTo(cx, cy + 60);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#ef4444';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('surgery cut', cx, cy - 65);
}

function drawCap(
  ctx: CanvasRenderingContext2D,
  x: number,
  cy: number,
  side: 'left' | 'right'
) {
  ctx.strokeStyle = 'rgba(34, 197, 94, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  if (side === 'right') {
    ctx.arc(x, cy, 15, -Math.PI / 2, Math.PI / 2);
  } else {
    ctx.arc(x, cy, 15, Math.PI / 2, -Math.PI / 2);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;

  for (const word of words) {
    const testLine = line + word + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line.trim(), x, lineY);
      line = word + ' ';
      lineY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, lineY);
}
