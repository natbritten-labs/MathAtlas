'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function PerelmanEntropyDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const canvasSizeRef = useRef({ width: 600, height: 400 });

  const [isPlaying, setIsPlaying] = useState(false);
  const [flowTime, setFlowTime] = useState(0);
  const [speed, setSpeed] = useState(1);
  const flowTimeRef = useRef(0);
  const isPlayingRef = useRef(false);
  const speedRef = useRef(1);

  flowTimeRef.current = flowTime;
  isPlayingRef.current = isPlaying;
  speedRef.current = speed;

  // Handle resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.min(Math.floor(rect.width), 700);
        canvasSizeRef.current = { width: w, height: 400 };
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = w;
          canvas.height = 400;
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const reset = useCallback(() => {
    setFlowTime(0);
    setIsPlaying(false);
  }, []);

  // W-entropy function: monotonically non-decreasing, starts negative, approaches 0
  function wEntropy(t: number): number {
    // Starts at around -3, monotonically increases toward 0
    // With some interesting structure along the way
    const base = -3 * Math.exp(-t * 0.4);
    const detail = 0.15 * Math.sin(t * 1.2) * Math.exp(-t * 0.3);
    return base + detail + 0.02 * t;
  }

  // Energy landscape potential: a surface that the "ball" rolls through
  function landscape(x: number): number {
    // A potential with multiple bumps — Ricci flow navigates this
    return (
      0.3 * Math.sin(x * 1.5) +
      0.15 * Math.cos(x * 3.2) +
      0.1 * Math.sin(x * 5.1) +
      0.02 * x * x -
      0.5
    );
  }

  // Ball position on landscape evolves with flow time
  function ballPosition(t: number): number {
    // Moves from left to right through the landscape
    return -3.5 + t * 0.7;
  }

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const draw = () => {
      const { width, height } = canvasSizeRef.current;
      const t = flowTimeRef.current;

      // Update flow time
      if (isPlayingRef.current && t < 10) {
        const newT = Math.min(10, t + 0.012 * speedRef.current);
        flowTimeRef.current = newT;
        setFlowTime(newT);
      }

      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, width, height);

      const leftPanel = width * 0.48;
      const rightPanel = width - leftPanel;
      const panelGap = 20;

      // === LEFT PANEL: Energy Landscape ===
      drawLandscape(ctx, 0, 0, leftPanel - panelGap / 2, height, t);

      // === RIGHT PANEL: W-Entropy Graph ===
      drawEntropyGraph(ctx, leftPanel + panelGap / 2, 0, rightPanel - panelGap / 2, height, t);

      // Divider
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(leftPanel, 20);
      ctx.lineTo(leftPanel, height - 20);
      ctx.stroke();
      ctx.setLineDash([]);

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [isPlaying, flowTime, speed]);

  function drawLandscape(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    h: number,
    t: number
  ) {
    const margin = 30;
    const plotLeft = ox + margin;
    const plotRight = ox + w - 10;
    const plotTop = oy + 40;
    const plotBottom = oy + h - 40;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    // Title
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Energy Landscape', ox + w / 2, oy + 22);

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.fillText('Ricci flow as gradient descent', ox + w / 2, oy + 36);

    // Draw landscape curve
    const xMin = -4;
    const xMax = 4;
    const yMin = -1.5;
    const yMax = 1.5;

    const toScreenX = (x: number) => plotLeft + ((x - xMin) / (xMax - xMin)) * plotW;
    const toScreenY = (y: number) => plotBottom - ((y - yMin) / (yMax - yMin)) * plotH;

    // Fill landscape area
    ctx.beginPath();
    ctx.moveTo(toScreenX(xMin), plotBottom);
    const steps = 200;
    for (let i = 0; i <= steps; i++) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const y = landscape(x);
      ctx.lineTo(toScreenX(x), toScreenY(y));
    }
    ctx.lineTo(toScreenX(xMax), plotBottom);
    ctx.closePath();

    const landscapeGrad = ctx.createLinearGradient(0, plotTop, 0, plotBottom);
    landscapeGrad.addColorStop(0, 'rgba(249, 115, 22, 0.25)');
    landscapeGrad.addColorStop(1, 'rgba(249, 115, 22, 0.03)');
    ctx.fillStyle = landscapeGrad;
    ctx.fill();

    // Landscape curve line
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const y = landscape(x);
      if (i === 0) ctx.moveTo(toScreenX(x), toScreenY(y));
      else ctx.lineTo(toScreenX(x), toScreenY(y));
    }
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Ball position
    const ballX = ballPosition(t);
    if (ballX >= xMin && ballX <= xMax) {
      const ballY = landscape(ballX);
      const screenBallX = toScreenX(ballX);
      const screenBallY = toScreenY(ballY);

      // Trail
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
      ctx.lineWidth = 2;
      const trailStart = Math.max(xMin, ballPosition(0));
      const trailSteps = 100;
      for (let i = 0; i <= trailSteps; i++) {
        const tx = trailStart + (i / trailSteps) * (ballX - trailStart);
        const ty = landscape(tx);
        if (i === 0) ctx.moveTo(toScreenX(tx), toScreenY(ty));
        else ctx.lineTo(toScreenX(tx), toScreenY(ty));
      }
      ctx.stroke();

      // Ball glow
      const glowGrad = ctx.createRadialGradient(screenBallX, screenBallY - 8, 0, screenBallX, screenBallY - 8, 20);
      glowGrad.addColorStop(0, 'rgba(251, 191, 36, 0.4)');
      glowGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.beginPath();
      ctx.arc(screenBallX, screenBallY - 8, 20, 0, Math.PI * 2);
      ctx.fillStyle = glowGrad;
      ctx.fill();

      // Ball
      ctx.beginPath();
      ctx.arc(screenBallX, screenBallY - 8, 7, 0, Math.PI * 2);
      const ballGrad = ctx.createRadialGradient(screenBallX - 2, screenBallY - 10, 1, screenBallX, screenBallY - 8, 7);
      ballGrad.addColorStop(0, '#fde68a');
      ballGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = ballGrad;
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Velocity arrow
      if (t > 0.1) {
        const dx = 0.01;
        const slope = (landscape(ballX + dx) - landscape(ballX - dx)) / (2 * dx);
        const arrowLen = Math.min(30, Math.abs(slope) * 20);
        const arrowDir = -Math.sign(slope);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(screenBallX, screenBallY - 8);
        ctx.lineTo(screenBallX + arrowDir * arrowLen, screenBallY - 8);
        ctx.stroke();
        // Arrowhead
        ctx.beginPath();
        ctx.moveTo(screenBallX + arrowDir * arrowLen, screenBallY - 8);
        ctx.lineTo(screenBallX + arrowDir * (arrowLen - 5), screenBallY - 12);
        ctx.lineTo(screenBallX + arrowDir * (arrowLen - 5), screenBallY - 4);
        ctx.closePath();
        ctx.fillStyle = '#22c55e';
        ctx.fill();
      }
    }

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Configuration space', ox + w / 2, plotBottom + 20);

    ctx.save();
    ctx.translate(ox + 12, plotTop + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Potential', 0, 0);
    ctx.restore();
  }

  function drawEntropyGraph(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    h: number,
    t: number
  ) {
    const margin = 40;
    const plotLeft = ox + margin;
    const plotRight = ox + w - 15;
    const plotTop = oy + 40;
    const plotBottom = oy + h - 40;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    // Title
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Perelman\'s W-Entropy', ox + w / 2, oy + 22);

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.fillText('Monotonically non-decreasing', ox + w / 2, oy + 36);

    // Axes
    const tMax = 10;
    const wMin = -3.5;
    const wMax = 0.5;

    const toScreenX = (x: number) => plotLeft + (x / tMax) * plotW;
    const toScreenY = (y: number) => plotBottom - ((y - wMin) / (wMax - wMin)) * plotH;

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.5;
    for (let wVal = -3; wVal <= 0; wVal += 1) {
      const y = toScreenY(wVal);
      ctx.beginPath();
      ctx.moveTo(plotLeft, y);
      ctx.lineTo(plotRight, y);
      ctx.stroke();

      ctx.fillStyle = '#4b5563';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${wVal}`, plotLeft - 5, y + 3);
    }

    for (let tVal = 0; tVal <= tMax; tVal += 2) {
      const x = toScreenX(tVal);
      ctx.beginPath();
      ctx.moveTo(x, plotTop);
      ctx.lineTo(x, plotBottom);
      ctx.stroke();

      ctx.fillStyle = '#4b5563';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${tVal}`, x, plotBottom + 14);
    }

    // Axes
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotLeft, plotTop);
    ctx.lineTo(plotLeft, plotBottom);
    ctx.lineTo(plotRight, plotBottom);
    ctx.stroke();

    // Zero line
    const zeroY = toScreenY(0);
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(plotLeft, zeroY);
    ctx.lineTo(plotRight, zeroY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Full entropy curve (faded future)
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.15)';
    ctx.lineWidth = 1;
    const curveSteps = 200;
    for (let i = 0; i <= curveSteps; i++) {
      const ct = (i / curveSteps) * tMax;
      const w = wEntropy(ct);
      if (i === 0) ctx.moveTo(toScreenX(ct), toScreenY(w));
      else ctx.lineTo(toScreenX(ct), toScreenY(w));
    }
    ctx.stroke();

    // Entropy curve up to current time — with gradient fill
    if (t > 0) {
      // Fill under curve
      ctx.beginPath();
      ctx.moveTo(toScreenX(0), plotBottom);
      const activeSteps = Math.floor((t / tMax) * curveSteps);
      for (let i = 0; i <= activeSteps; i++) {
        const ct = (i / curveSteps) * tMax;
        const w = wEntropy(ct);
        ctx.lineTo(toScreenX(ct), toScreenY(w));
      }
      ctx.lineTo(toScreenX(t), plotBottom);
      ctx.closePath();

      const fillGrad = ctx.createLinearGradient(0, plotTop, 0, plotBottom);
      fillGrad.addColorStop(0, 'rgba(249, 115, 22, 0.2)');
      fillGrad.addColorStop(1, 'rgba(249, 115, 22, 0.02)');
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Active curve line
      ctx.beginPath();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 6;
      for (let i = 0; i <= activeSteps; i++) {
        const ct = (i / curveSteps) * tMax;
        const w = wEntropy(ct);
        if (i === 0) ctx.moveTo(toScreenX(ct), toScreenY(w));
        else ctx.lineTo(toScreenX(ct), toScreenY(w));
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Current point
      const currentW = wEntropy(t);
      const dotX = toScreenX(t);
      const dotY = toScreenY(currentW);

      // Glow
      const dotGlow = ctx.createRadialGradient(dotX, dotY, 0, dotX, dotY, 15);
      dotGlow.addColorStop(0, 'rgba(251, 191, 36, 0.5)');
      dotGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.beginPath();
      ctx.arc(dotX, dotY, 15, 0, Math.PI * 2);
      ctx.fillStyle = dotGlow;
      ctx.fill();

      // Dot
      ctx.beginPath();
      ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Value display
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`W = ${currentW.toFixed(3)}`, dotX + 10, dotY - 8);

      // Up arrow to show monotonicity
      if (t > 0.5) {
        ctx.fillStyle = '#22c55e';
        ctx.font = '14px sans-serif';
        ctx.fillText('\u2191', dotX + 10, dotY + 10);
      }
    }

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Flow time t', ox + w / 2, plotBottom + 28);

    ctx.save();
    ctx.translate(ox + 12, plotTop + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('W(g, f, \u03c4)', 0, 0);
    ctx.restore();

    // Key insight box
    const boxY = plotBottom - 60;
    const boxW = plotW * 0.7;
    const boxX = plotLeft + (plotW - boxW) / 2;

    ctx.fillStyle = 'rgba(249, 115, 22, 0.08)';
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.2)';
    ctx.lineWidth = 1;
    const boxH = 36;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#9ca3af';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('dW/dt \u2265 0 \u2014 entropy never decreases', boxX + boxW / 2, boxY + 14);
    ctx.fillText('Prevents local collapsing', boxX + boxW / 2, boxY + 26);
  }

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          className="w-full rounded"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-4">
        <ActionButton primary size="default" onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>

        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed:
          <RangeInput
            min={1}
            max={5}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-20"
          />
          <span className="w-4 text-right font-mono">{speed}</span>
        </label>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Time:
          <RangeInput
            min={0}
            max={100}
            value={Math.round(flowTime * 10)}
            onChange={(e) => {
              setFlowTime(Number(e.target.value) / 10);
              setIsPlaying(false);
            }}
            className="w-24"
          />
          <span className="w-10 text-right font-mono text-xs">{flowTime.toFixed(1)}</span>
        </label>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Left: a particle traverses an energy landscape under Ricci flow. Right: Perelman&apos;s
        W-entropy increases monotonically, providing the crucial analytic control that makes the
        proof work. The entropy prevents local collapsing near singularities.
      </p>
    </div>
  );
}
