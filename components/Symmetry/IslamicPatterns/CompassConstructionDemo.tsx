'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 500;

interface ConstructionStep {
  label: string;
  description: string;
  draw: (ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, progress: number) => void;
}

function buildSteps(cx: number, cy: number, R: number): ConstructionStep[] {
  // Precompute the 6 points on the main circle
  const pts = (r: number, offset: number = 0) => {
    const result: { x: number; y: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (2 * Math.PI * i) / 6 - Math.PI / 2 + offset;
      result.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
    return result;
  };

  const mainPts = pts(R);

  // Intersection points of adjacent arcs (inner hexagon vertices)
  const innerR = R * Math.cos(Math.PI / 6); // = R * sqrt(3)/2
  const innerPts = pts(innerR, Math.PI / 6);

  // Midpoints between main vertices (used for region shading)
  const midPts: { x: number; y: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (2 * Math.PI * (i + 0.5)) / 6 - Math.PI / 2;
    midPts.push({ x: cx + R * 0.5 * Math.cos(a), y: cy + R * 0.5 * Math.sin(a) });
  }

  return [
    {
      label: 'Step 1',
      description: 'Draw the main circle with center O and radius R.',
      draw: (ctx, _cx, _cy, _R, progress) => {
        const endAngle = Math.PI * 2 * progress;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, endAngle);
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Center dot
        if (progress > 0.1) {
          ctx.beginPath();
          ctx.arc(cx, cy, 3, 0, Math.PI * 2);
          ctx.fillStyle = '#22d3ee';
          ctx.fill();
        }
      },
    },
    {
      label: 'Step 2',
      description: 'Mark point A at the top of the circle.',
      draw: (ctx) => {
        drawDot(ctx, mainPts[0].x, mainPts[0].y, '#22d3ee', 'A');
      },
    },
    {
      label: 'Step 3',
      description: 'With compass at A (radius R), draw an arc intersecting the circle. Mark points B and F.',
      draw: (ctx, _cx, _cy, _R, progress) => {
        // Arc from point A
        const startAngle = Math.PI / 6;
        const endAngle = startAngle + (Math.PI * 2 / 3) * progress;
        drawConstructionArc(ctx, mainPts[0].x, mainPts[0].y, R, startAngle, endAngle);
        if (progress > 0.3) drawDot(ctx, mainPts[1].x, mainPts[1].y, '#22d3ee', 'B');
        if (progress > 0.7) drawDot(ctx, mainPts[5].x, mainPts[5].y, '#22d3ee', 'F');
      },
    },
    {
      label: 'Step 4',
      description: 'With compass at B, draw an arc. Mark point C.',
      draw: (ctx, _cx, _cy, _R, progress) => {
        const startAngle = Math.PI / 6 + Math.PI / 3;
        const endAngle = startAngle + (Math.PI * 2 / 3) * progress;
        drawConstructionArc(ctx, mainPts[1].x, mainPts[1].y, R, startAngle, endAngle);
        if (progress > 0.5) drawDot(ctx, mainPts[2].x, mainPts[2].y, '#22d3ee', 'C');
      },
    },
    {
      label: 'Step 5',
      description: 'Continue around the circle: arcs from C, D, E mark all six vertices.',
      draw: (ctx, _cx, _cy, _R, progress) => {
        // Arc from C
        if (progress > 0) {
          const p = Math.min(1, progress * 3);
          const sa = Math.PI / 6 + (2 * Math.PI / 3);
          drawConstructionArc(ctx, mainPts[2].x, mainPts[2].y, R, sa, sa + (Math.PI * 2 / 3) * p);
        }
        if (progress > 0.15) drawDot(ctx, mainPts[3].x, mainPts[3].y, '#22d3ee', 'D');

        if (progress > 0.33) {
          const p = Math.min(1, (progress - 0.33) * 3);
          const sa = Math.PI / 6 + Math.PI;
          drawConstructionArc(ctx, mainPts[3].x, mainPts[3].y, R, sa, sa + (Math.PI * 2 / 3) * p);
        }
        if (progress > 0.5) drawDot(ctx, mainPts[4].x, mainPts[4].y, '#22d3ee', 'E');

        if (progress > 0.66) {
          const p = Math.min(1, (progress - 0.66) * 3);
          const sa = Math.PI / 6 + (4 * Math.PI / 3);
          drawConstructionArc(ctx, mainPts[4].x, mainPts[4].y, R, sa, sa + (Math.PI * 2 / 3) * p);
        }
      },
    },
    {
      label: 'Step 6',
      description: 'Connect alternate vertices A-C-E to form the first equilateral triangle.',
      draw: (ctx, _cx, _cy, _R, progress) => {
        const triPts = [mainPts[0], mainPts[2], mainPts[4]];
        drawProgressTriangle(ctx, triPts, progress, '#22d3ee');
      },
    },
    {
      label: 'Step 7',
      description: 'Connect alternate vertices B-D-F to form the second equilateral triangle.',
      draw: (ctx, _cx, _cy, _R, progress) => {
        const triPts = [mainPts[1], mainPts[3], mainPts[5]];
        drawProgressTriangle(ctx, triPts, progress, '#a78bfa');
      },
    },
    {
      label: 'Step 8',
      description: 'The two triangles overlap to create a hexagram (Star of David).',
      draw: (ctx) => {
        // Fill the central hexagon
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          if (i === 0) ctx.moveTo(innerPts[i].x, innerPts[i].y);
          else ctx.lineTo(innerPts[i].x, innerPts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(34,211,238,0.1)';
        ctx.fill();

        // Fill the six small triangles
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.moveTo(mainPts[i].x, mainPts[i].y);
          ctx.lineTo(innerPts[i].x, innerPts[i].y);
          ctx.lineTo(innerPts[(i + 5) % 6].x, innerPts[(i + 5) % 6].y);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? 'rgba(34,211,238,0.06)' : 'rgba(167,139,250,0.06)';
          ctx.fill();
        }
      },
    },
    {
      label: 'Step 9',
      description: 'Draw the inner hexagon connecting the intersection points of the two triangles.',
      draw: (ctx, _cx, _cy, _R, progress) => {
        const count = Math.floor(progress * 6);
        const frac = (progress * 6) - count;

        ctx.beginPath();
        ctx.moveTo(innerPts[0].x, innerPts[0].y);
        for (let i = 1; i <= count && i < 6; i++) {
          ctx.lineTo(innerPts[i].x, innerPts[i].y);
        }
        if (count < 6) {
          const from = innerPts[count];
          const to = innerPts[(count + 1) % 6];
          ctx.lineTo(from.x + (to.x - from.x) * frac, from.y + (to.y - from.y) * frac);
        } else {
          ctx.closePath();
        }
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Dots at intersection points
        for (let i = 0; i <= count && i < 6; i++) {
          drawDot(ctx, innerPts[i].x, innerPts[i].y, '#fbbf24');
        }
      },
    },
    {
      label: 'Step 10',
      description: 'Connect each outer vertex to the two non-adjacent inner hexagon vertices to form the star points.',
      draw: (ctx, _cx, _cy, _R, progress) => {
        const count = Math.floor(progress * 6);
        for (let i = 0; i <= count && i < 6; i++) {
          const ip1 = innerPts[(i + 1) % 6];
          const ip2 = innerPts[(i + 5) % 6];
          ctx.beginPath();
          ctx.moveTo(mainPts[i].x, mainPts[i].y);
          ctx.lineTo(ip1.x, ip1.y);
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(mainPts[i].x, mainPts[i].y);
          ctx.lineTo(ip2.x, ip2.y);
          ctx.stroke();
        }
      },
    },
    {
      label: 'Step 11',
      description: 'Erase the construction lines. The classic 6-pointed Islamic star pattern emerges.',
      draw: (ctx, _cx, _cy, _R, progress) => {
        // Fade construction: draw only the final pattern with increasing opacity
        ctx.globalAlpha = 0.3 + 0.7 * progress;

        // Draw final star pattern with glow
        // Inner hexagon
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          if (i === 0) ctx.moveTo(innerPts[i].x, innerPts[i].y);
          else ctx.lineTo(innerPts[i].x, innerPts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(34,211,238,0.08)';
        ctx.fill();

        // Star points
        for (let i = 0; i < 6; i++) {
          const ip1 = innerPts[i];
          const ip2 = innerPts[(i + 5) % 6];
          ctx.beginPath();
          ctx.moveTo(ip1.x, ip1.y);
          ctx.lineTo(mainPts[i].x, mainPts[i].y);
          ctx.lineTo(ip2.x, ip2.y);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? 'rgba(34,211,238,0.06)' : 'rgba(167,139,250,0.06)';
          ctx.fill();
        }

        // Glow lines
        ctx.strokeStyle = '#22d3ee';
        ctx.globalAlpha = (0.3 + 0.7 * progress) * 0.2;
        ctx.lineWidth = 6;
        drawStarOutline(ctx, mainPts, innerPts);

        // Main lines
        ctx.globalAlpha = 0.3 + 0.7 * progress;
        ctx.lineWidth = 2;
        drawStarOutline(ctx, mainPts, innerPts);

        ctx.globalAlpha = 1;
      },
    },
    {
      label: 'Step 12',
      description: 'The completed pattern can tile the plane. This is the foundation of countless Islamic designs.',
      draw: (ctx) => {
        // Draw the star at full brightness
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          if (i === 0) ctx.moveTo(innerPts[i].x, innerPts[i].y);
          else ctx.lineTo(innerPts[i].x, innerPts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(34,211,238,0.08)';
        ctx.fill();

        for (let i = 0; i < 6; i++) {
          const ip1 = innerPts[i];
          const ip2 = innerPts[(i + 5) % 6];
          ctx.beginPath();
          ctx.moveTo(ip1.x, ip1.y);
          ctx.lineTo(mainPts[i].x, mainPts[i].y);
          ctx.lineTo(ip2.x, ip2.y);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? 'rgba(34,211,238,0.06)' : 'rgba(167,139,250,0.06)';
          ctx.fill();
        }

        // Glow
        ctx.strokeStyle = '#22d3ee';
        ctx.globalAlpha = 0.2;
        ctx.lineWidth = 6;
        drawStarOutline(ctx, mainPts, innerPts);

        ctx.globalAlpha = 1;
        ctx.lineWidth = 2;
        drawStarOutline(ctx, mainPts, innerPts);

        // Small tiled copies around
        const smallR = R * 0.28;
        const tileDist = R * 1.7;
        const tileAngles = [0, Math.PI / 3, 2 * Math.PI / 3, Math.PI, 4 * Math.PI / 3, 5 * Math.PI / 3];
        for (const ta of tileAngles) {
          const tx = cx + tileDist * Math.cos(ta);
          const ty = cy + tileDist * Math.sin(ta);
          drawMiniStar(ctx, tx, ty, smallR);
        }
      },
    },
  ];
}

function drawStarOutline(
  ctx: CanvasRenderingContext2D,
  mainPts: { x: number; y: number }[],
  innerPts: { x: number; y: number }[]
) {
  // Outer star path
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const ip = innerPts[i];
    const mp = mainPts[(i + 1) % 6];
    const ipNext = innerPts[(i + 1) % 6];
    if (i === 0) ctx.moveTo(ip.x, ip.y);
    ctx.lineTo(mp.x, mp.y);
    ctx.lineTo(ipNext.x, ipNext.y);
  }
  ctx.closePath();
  ctx.stroke();

  // Inner hexagon
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    if (i === 0) ctx.moveTo(innerPts[i].x, innerPts[i].y);
    else ctx.lineTo(innerPts[i].x, innerPts[i].y);
  }
  ctx.closePath();
  ctx.stroke();
}

function drawMiniStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number) {
  const innerR = R * Math.cos(Math.PI / 6);
  const mainPts: { x: number; y: number }[] = [];
  const innerPts: { x: number; y: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (2 * Math.PI * i) / 6 - Math.PI / 2;
    mainPts.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
    const ai = (2 * Math.PI * (i + 0.5)) / 6 - Math.PI / 2;
    innerPts.push({ x: cx + innerR * Math.cos(ai), y: cy + innerR * Math.sin(ai) });
  }

  ctx.strokeStyle = '#22d3ee';
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1;
  drawStarOutline(ctx, mainPts, innerPts);
  ctx.globalAlpha = 1;
}

function drawDot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, label?: string) {
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  if (label) {
    ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y - 10);
  }
}

function drawConstructionArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, startAngle, endAngle);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawProgressTriangle(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  progress: number,
  color: string
) {
  const segments = [
    { from: pts[0], to: pts[1] },
    { from: pts[1], to: pts[2] },
    { from: pts[2], to: pts[0] },
  ];

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  const totalProgress = progress * 3;
  for (let i = 0; i < 3; i++) {
    const segProgress = Math.max(0, Math.min(1, totalProgress - i));
    if (segProgress <= 0) break;

    const { from, to } = segments[i];
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(
      from.x + (to.x - from.x) * segProgress,
      from.y + (to.y - from.y) * segProgress
    );
    ctx.stroke();
  }
}

/**
 * Compass & Straightedge Construction
 * Step-by-step animated construction of a classic 6-pointed Islamic star pattern
 * using only compass and straightedge, the traditional tools of Islamic geometric art.
 */
export function CompassConstructionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const progressRef = useRef(0);

  const [currentStep, setCurrentStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState(1);

  const cx = WIDTH / 2;
  const cy = HEIGHT / 2 + 15;
  const R = 160;

  const steps = buildSteps(cx, cy, R);
  const totalSteps = steps.length;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Title
    ctx.font = 'bold 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#e0f7fa';
    ctx.textAlign = 'center';
    ctx.fillText('Compass & Straightedge Construction', WIDTH / 2, 30);

    // Draw all completed steps (full)
    for (let i = 0; i < currentStep; i++) {
      ctx.save();
      // Older steps become construction lines (faint)
      if (i < currentStep - 1 && currentStep >= totalSteps - 1) {
        ctx.globalAlpha = 0.15;
      } else if (i < currentStep) {
        ctx.globalAlpha = 0.5;
      }
      steps[i].draw(ctx, cx, cy, R, 1);
      ctx.restore();
    }

    // Draw current step with progress animation
    if (currentStep < totalSteps) {
      ctx.save();
      steps[currentStep].draw(ctx, cx, cy, R, progressRef.current);
      ctx.restore();
    }

    // Step info
    if (currentStep < totalSteps) {
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillStyle = '#22d3ee';
      ctx.textAlign = 'left';
      ctx.fillText(steps[currentStep].label, 16, HEIGHT - 30);

      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText(steps[currentStep].description, 16, HEIGHT - 12);
    }

    // Step counter
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.textAlign = 'right';
    ctx.fillText(`${currentStep + 1} / ${totalSteps}`, WIDTH - 16, HEIGHT - 12);

    ctx.restore();
  }, [currentStep, steps, totalSteps, cx, cy, R]);

  // DPR scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  // Animation loop
  useEffect(() => {
    let running = true;

    const animate = () => {
      if (!running) return;

      if (autoPlay && currentStep < totalSteps) {
        progressRef.current += 0.008 * speed;
        if (progressRef.current >= 1) {
          progressRef.current = 0;
          if (currentStep < totalSteps - 1) {
            setCurrentStep((prev) => prev + 1);
          } else {
            setAutoPlay(false);
          }
        }
      } else if (!autoPlay) {
        // When not auto-playing, animate current step to full
        if (progressRef.current < 1) {
          progressRef.current = Math.min(1, progressRef.current + 0.02 * speed);
        }
      }

      draw();
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    return () => {
      running = false;
      cancelAnimationFrame(animRef.current);
    };
  }, [draw, autoPlay, currentStep, totalSteps, speed]);

  const handlePrev = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
      progressRef.current = 1;
    }
  }, [currentStep]);

  const handleNext = useCallback(() => {
    if (currentStep < totalSteps - 1) {
      progressRef.current = 0;
      setCurrentStep((prev) => prev + 1);
    }
  }, [currentStep, totalSteps]);

  const handleReset = useCallback(() => {
    setCurrentStep(0);
    progressRef.current = 0;
    setAutoPlay(false);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Compass &amp; Straightedge Construction
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Watch a classic 6-pointed Islamic star pattern emerge step by step, constructed with
          only a compass and straightedge -- the traditional tools of Islamic geometric artisans.
        </p>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg border border-gray-700"
            style={{ width: WIDTH, height: HEIGHT, maxWidth: '100%' }}
          />
        </div>
      </div>

      <div className="border-t border-border bg-muted/50 p-4 rounded-b-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <ActionButton primary size="default" onClick={handlePrev} disabled={currentStep === 0}>
              Prev
            </ActionButton>
            <ActionButton
              primary
              size="default"
              onClick={handleNext}
              disabled={currentStep >= totalSteps - 1}
            >
              Next
            </ActionButton>
          </div>

          <ActionButton
            primary
            tone={autoPlay ? 'amber' : undefined}
            size="default"
            onClick={() => {
              if (!autoPlay) {
                progressRef.current = 0;
              }
              setAutoPlay(!autoPlay);
            }}
          >
            {autoPlay ? 'Pause' : 'Auto-play'}
          </ActionButton>

          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Speed:
            </label>
            <RangeInput
              min={0.5}
              max={3}
              step={0.25}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm font-mono text-muted-foreground w-8 text-center">
              {speed}x
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
