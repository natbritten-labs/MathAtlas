'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

// ---------------------------------------------------------------------------
// LIGO Detector Simulation
// ---------------------------------------------------------------------------
// Draws an L-shaped Michelson interferometer. Laser beams travel along each arm.
// When a gravitational wave passes, one arm stretches while the other compresses,
// changing the interference pattern. Overlay the GW150914 signal.
// ---------------------------------------------------------------------------

// Simplified GW150914 waveform (chirp shape)
function gw150914Signal(t: number): number {
  // t in [0, 1] representing ~0.2 seconds around merger
  if (t < 0 || t > 1) return 0;

  // Inspiral phase: increasing frequency and amplitude
  const tMerger = 0.75;

  if (t < tMerger) {
    const tau = tMerger - t;
    const freq = 35 + 200 * Math.pow(1 - tau / tMerger, 3);
    const amp = 0.3 * Math.pow(1 - tau / tMerger, 1.5);
    return amp * Math.sin(2 * Math.PI * freq * t * 0.003);
  } else {
    // Ringdown: decaying sinusoid
    const tRing = t - tMerger;
    const freq = 250;
    const amp = 0.3 * Math.exp(-tRing * 12);
    return amp * Math.sin(2 * Math.PI * freq * tRing * 0.003);
  }
}

function drawLIGO(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  time: number,
  gwEnabled: boolean,
  gwPhase: number,
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);

  // Layout: interferometer centered in upper portion
  const iCx = W * 0.35;
  const iCy = H * 0.35;
  const armLength = Math.min(W, H) * 0.28;

  // GW strain effect
  const gwSignal = gwEnabled ? gw150914Signal(gwPhase) : 0;
  const strainX = 1 + gwSignal * 0.15; // x-arm stretches
  const strainY = 1 - gwSignal * 0.15; // y-arm compresses

  const xArmEnd = { x: iCx + armLength * strainX, y: iCy };
  const yArmEnd = { x: iCx, y: iCy - armLength * strainY };

  // ---------------------------------------------------------------------------
  // Draw arms (thick tubes)
  // ---------------------------------------------------------------------------
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';

  // X-arm
  ctx.beginPath();
  ctx.moveTo(iCx, iCy);
  ctx.lineTo(xArmEnd.x, xArmEnd.y);
  ctx.stroke();

  // Y-arm
  ctx.beginPath();
  ctx.moveTo(iCx, iCy);
  ctx.lineTo(yArmEnd.x, yArmEnd.y);
  ctx.stroke();

  // Arm outline
  ctx.strokeStyle = '#4b5563';
  ctx.lineWidth = 14;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.moveTo(iCx, iCy);
  ctx.lineTo(xArmEnd.x, xArmEnd.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(iCx, iCy);
  ctx.lineTo(yArmEnd.x, yArmEnd.y);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // ---------------------------------------------------------------------------
  // Laser beams (animated)
  // ---------------------------------------------------------------------------
  const laserPhase = time * 0.05;
  const beamSegments = 40;

  // X-arm laser
  for (let i = 0; i < beamSegments; i++) {
    const t = i / beamSegments;
    const tNext = (i + 1) / beamSegments;
    const alpha = 0.3 + 0.5 * Math.abs(Math.sin((t * 20 + laserPhase) * Math.PI));

    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(iCx + t * (xArmEnd.x - iCx), iCy + 1);
    ctx.lineTo(iCx + tNext * (xArmEnd.x - iCx), iCy + 1);
    ctx.stroke();

    // Return beam (slightly offset)
    const alphaR = 0.3 + 0.5 * Math.abs(Math.sin(((1 - t) * 20 + laserPhase) * Math.PI));
    ctx.strokeStyle = `rgba(239, 68, 68, ${alphaR * 0.6})`;
    ctx.beginPath();
    ctx.moveTo(iCx + t * (xArmEnd.x - iCx), iCy - 1);
    ctx.lineTo(iCx + tNext * (xArmEnd.x - iCx), iCy - 1);
    ctx.stroke();
  }

  // Y-arm laser
  for (let i = 0; i < beamSegments; i++) {
    const t = i / beamSegments;
    const tNext = (i + 1) / beamSegments;
    const alpha = 0.3 + 0.5 * Math.abs(Math.sin((t * 20 + laserPhase) * Math.PI));

    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(iCx + 1, iCy + t * (yArmEnd.y - iCy));
    ctx.lineTo(iCx + 1, iCy + tNext * (yArmEnd.y - iCy));
    ctx.stroke();

    const alphaR = 0.3 + 0.5 * Math.abs(Math.sin(((1 - t) * 20 + laserPhase) * Math.PI));
    ctx.strokeStyle = `rgba(239, 68, 68, ${alphaR * 0.6})`;
    ctx.beginPath();
    ctx.moveTo(iCx - 1, iCy + t * (yArmEnd.y - iCy));
    ctx.lineTo(iCx - 1, iCy + tNext * (yArmEnd.y - iCy));
    ctx.stroke();
  }

  // ---------------------------------------------------------------------------
  // Beam splitter (center)
  // ---------------------------------------------------------------------------
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.save();
  ctx.translate(iCx, iCy);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-8, -2, 16, 4);
  ctx.restore();

  // Label
  ctx.fillStyle = '#f59e0b';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('beam splitter', iCx + 12, iCy + 16);

  // ---------------------------------------------------------------------------
  // Mirrors at ends
  // ---------------------------------------------------------------------------
  ctx.fillStyle = '#60a5fa';
  // X-arm mirror
  ctx.fillRect(xArmEnd.x - 3, xArmEnd.y - 10, 6, 20);
  ctx.fillStyle = '#9ca3af';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('mirror', xArmEnd.x, xArmEnd.y + 24);

  // Y-arm mirror
  ctx.fillStyle = '#60a5fa';
  ctx.fillRect(yArmEnd.x - 10, yArmEnd.y - 3, 20, 6);
  ctx.fillStyle = '#9ca3af';
  ctx.fillText('mirror', yArmEnd.x, yArmEnd.y - 12);

  // ---------------------------------------------------------------------------
  // Laser source
  // ---------------------------------------------------------------------------
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(iCx - 30, iCy - 5, 18, 10);
  ctx.fillStyle = '#9ca3af';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('laser', iCx - 21, iCy + 18);

  // ---------------------------------------------------------------------------
  // Photodetector
  // ---------------------------------------------------------------------------
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(iCx - 5, iCy + 12, 10, 18);
  ctx.fillStyle = '#9ca3af';
  ctx.fillText('detector', iCx, iCy + 42);

  // Interference pattern at detector
  const intPhase = gwEnabled ? gwSignal * 40 : 0;
  const detX = iCx;
  const detY = iCy + 50;
  for (let dx = -20; dx <= 20; dx++) {
    const intensity = 0.5 + 0.5 * Math.cos(dx * 0.3 + intPhase);
    ctx.fillStyle = `rgba(34, 211, 238, ${intensity * 0.8})`;
    ctx.fillRect(detX + dx - 0.5, detY, 1.5, 4);
  }

  // Arm length labels
  ctx.fillStyle = '#6b7280';
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  const xLen = (armLength * strainX).toFixed(1);
  const yLen = (armLength * strainY).toFixed(1);
  fillMathText(ctx, `L_x = ${xLen}`, (iCx + xArmEnd.x) / 2, iCy + 28);
  fillMathText(ctx, `L_y = ${yLen}`, iCx - 30, (iCy + yArmEnd.y) / 2);

  // ---------------------------------------------------------------------------
  // GW150914 signal plot (bottom portion)
  // ---------------------------------------------------------------------------
  const plotTop = H * 0.62;
  const plotH = H * 0.32;
  const plotLeft = W * 0.08;
  const plotRight = W * 0.92;
  const plotW = plotRight - plotLeft;
  const plotMid = plotTop + plotH / 2;

  // Plot background
  ctx.fillStyle = '#0f0f23';
  ctx.fillRect(plotLeft - 5, plotTop - 10, plotW + 10, plotH + 20);
  ctx.strokeStyle = '#1e1e3a';
  ctx.lineWidth = 1;
  ctx.strokeRect(plotLeft - 5, plotTop - 10, plotW + 10, plotH + 20);

  // Grid
  ctx.strokeStyle = '#1e1e3a';
  ctx.beginPath();
  ctx.moveTo(plotLeft, plotMid);
  ctx.lineTo(plotRight, plotMid);
  ctx.stroke();

  // Waveform
  ctx.strokeStyle = gwEnabled ? '#f59e0b' : '#4b5563';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const nPts = 300;
  for (let i = 0; i <= nPts; i++) {
    const t = i / nPts;
    const px = plotLeft + t * plotW;
    const signal = gw150914Signal(t);
    const py = plotMid - signal * plotH * 1.2;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Current time marker
  if (gwEnabled) {
    const markerX = plotLeft + gwPhase * plotW;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(markerX, plotTop - 5);
    ctx.lineTo(markerX, plotTop + plotH + 5);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(markerX, plotMid - gw150914Signal(gwPhase) * plotH * 1.2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Plot labels
  ctx.fillStyle = '#9ca3af';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GW150914 Signal: h(t)', (plotLeft + plotRight) / 2, plotTop - 16);

  ctx.font = '10px monospace';
  ctx.fillText('time', (plotLeft + plotRight) / 2, plotTop + plotH + 16);
  ctx.textAlign = 'right';
  ctx.fillText('strain', plotLeft - 10, plotMid + 4);

  // Merger label
  ctx.fillStyle = '#ef4444';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('merger', plotLeft + 0.75 * plotW, plotTop - 2);

  // Status badge
  ctx.fillStyle = gwEnabled ? '#f59e0b' : '#6b7280';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(gwEnabled ? 'GW ACTIVE' : 'GW OFF', 14, 22);
}

export function LIGODetectorSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const gwPhaseRef = useRef(0);

  const [gwEnabled, setGwEnabled] = useState(false);
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 520;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    function draw() {
      animRef.current = requestAnimationFrame(draw);

      if (isRunning) {
        timeRef.current += 1;

        if (gwEnabled) {
          gwPhaseRef.current += 0.003;
          if (gwPhaseRef.current > 1) {
            gwPhaseRef.current = 0; // loop
          }
        }
      }

      drawLIGO(ctx!, w, h, timeRef.current, gwEnabled, gwPhaseRef.current);
    }

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, [gwEnabled, isRunning]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 520 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="flex gap-3">
          <ToggleButton
            pressed={gwEnabled}
            onPressedChange={() => {
              setGwEnabled((e) => !e);
              gwPhaseRef.current = 0;
            }}
            size="default"
          >
            {gwEnabled ? 'GW ON' : 'GW OFF'} -- Toggle Gravitational Wave
          </ToggleButton>

          <ToggleButton
            pressed={isRunning}
            onPressedChange={() => setIsRunning((r) => !r)}
            size="default"
          >
            {isRunning ? 'Pause' : 'Play'}
          </ToggleButton>
        </div>

        <p className="text-xs text-gray-500">
          LIGO uses laser interferometry to detect gravitational waves. A laser beam is split and
          sent down two 4-km perpendicular arms. When a gravitational wave passes, it stretches
          one arm and compresses the other, changing the interference pattern at the detector.
          The GW150914 signal shown is the first-ever direct detection of gravitational waves
          from a binary black hole merger.
        </p>
      </div>
    </div>
  );
}
