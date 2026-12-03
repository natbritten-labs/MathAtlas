'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Einstein's Elevator thought experiment.
 * Two side-by-side panels show identical physics in a gravitational field
 * vs. an accelerating rocket — demonstrating the equivalence principle.
 */
export function EinsteinsElevator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);

  const [mode, setMode] = useState<'ball' | 'light'>('ball');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 400;
  const DURATION = 2000; // ms for full animation

  const drawElevator = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      label: string,
      arrowDir: 'down' | 'up',
      arrowLabel: string,
      t: number // 0..1
    ) => {
      // Elevator box
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);

      // Floor line
      ctx.beginPath();
      ctx.moveTo(x, y + h - 2);
      ctx.lineTo(x + w, y + h - 2);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label above elevator
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y - 10);

      // Draw arrows outside the elevator
      const arrowX = arrowDir === 'down' ? x - 25 : x + w + 25;
      ctx.strokeStyle = 'rgba(251,191,36,0.4)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const ay = y + 20 + i * ((h - 40) / 3);
        const arrowLen = 30;
        ctx.beginPath();
        if (arrowDir === 'down') {
          ctx.moveTo(arrowX, ay);
          ctx.lineTo(arrowX, ay + arrowLen);
          // arrowhead
          ctx.moveTo(arrowX - 4, ay + arrowLen - 6);
          ctx.lineTo(arrowX, ay + arrowLen);
          ctx.lineTo(arrowX + 4, ay + arrowLen - 6);
        } else {
          ctx.moveTo(arrowX, ay + arrowLen);
          ctx.lineTo(arrowX, ay);
          // arrowhead
          ctx.moveTo(arrowX - 4, ay + 6);
          ctx.lineTo(arrowX, ay);
          ctx.lineTo(arrowX + 4, ay + 6);
        }
        ctx.stroke();
      }

      // Arrow label
      ctx.fillStyle = 'rgba(251,191,36,0.5)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(arrowLabel, arrowX, y + h + 15);

      // Stick figure inside elevator
      const personX = x + w * 0.35;
      const personFootY = y + h - 8;
      const personHeadY = personFootY - 60;

      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 1.5;

      // Head
      ctx.beginPath();
      ctx.arc(personX, personHeadY, 7, 0, Math.PI * 2);
      ctx.stroke();

      // Body
      ctx.beginPath();
      ctx.moveTo(personX, personHeadY + 7);
      ctx.lineTo(personX, personFootY - 20);
      ctx.stroke();

      // Legs
      ctx.beginPath();
      ctx.moveTo(personX, personFootY - 20);
      ctx.lineTo(personX - 8, personFootY);
      ctx.moveTo(personX, personFootY - 20);
      ctx.lineTo(personX + 8, personFootY);
      ctx.stroke();

      // Arms
      ctx.beginPath();
      ctx.moveTo(personX, personHeadY + 15);
      ctx.lineTo(personX - 12, personHeadY + 30);
      ctx.moveTo(personX, personHeadY + 15);
      ctx.lineTo(personX + 15, personHeadY + 10);
      ctx.stroke();

      // Hand position (where ball/light starts)
      const handX = personX + 15;
      const handY = personHeadY + 10;

      if (mode === 'ball') {
        // Ball dropping animation
        const ballStartY = handY;
        const floorY = y + h - 12;
        const totalDrop = floorY - ballStartY;

        if (t <= 0) {
          // Ball in hand
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(handX + 2, handY, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Ball falling with parabolic trajectory
          const currT = Math.min(t, 1);
          const ballCurrY = ballStartY + totalDrop * currT * currT;
          // slight horizontal drift
          const ballCurrX = handX + 2 + 15 * currT;

          if (ballCurrY <= floorY) {
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(ballCurrX, ballCurrY, 5, 0, Math.PI * 2);
            ctx.fill();

            // Trail
            ctx.strokeStyle = 'rgba(251,191,36,0.25)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let s = 0; s <= currT; s += 0.02) {
              const ty = ballStartY + totalDrop * s * s;
              const tx = handX + 2 + 15 * s;
              if (s === 0) ctx.moveTo(tx, ty);
              else ctx.lineTo(tx, ty);
            }
            ctx.stroke();
          } else {
            // Ball on floor
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(handX + 2 + 15, floorY, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Light beam bending
        const beamStartX = x + 8;
        const beamEndX = x + w - 8;
        const beamY = y + h * 0.4;
        const beamLen = beamEndX - beamStartX;

        // How far the beam has traveled
        const beamProgress = Math.min(t, 1);
        const beamCurrEndX = beamStartX + beamLen * beamProgress;

        // Draw the curved light beam
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();

        const curvature = 40; // pixels of downward bend at the end
        for (let px = beamStartX; px <= beamCurrEndX; px += 1) {
          const frac = (px - beamStartX) / beamLen;
          const py = beamY + curvature * frac * frac;
          if (px === beamStartX) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Glow effect
        ctx.strokeStyle = 'rgba(251,191,36,0.2)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        for (let px = beamStartX; px <= beamCurrEndX; px += 2) {
          const frac = (px - beamStartX) / beamLen;
          const py = beamY + curvature * frac * frac;
          if (px === beamStartX) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Dashed straight line for reference
        if (beamProgress > 0.3) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(156,163,175,0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(beamStartX, beamY);
          ctx.lineTo(beamCurrEndX, beamY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Label
        if (beamProgress > 0.5) {
          ctx.fillStyle = 'rgba(156,163,175,0.5)';
          ctx.font = '9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('straight path', x + w / 2, beamY - 8);
        }
      }
    },
    [mode]
  );

  const draw = useCallback(
    (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText("Einstein's Elevator Thought Experiment", WIDTH / 2, 22);

      // Subtitle
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.fillText(
        mode === 'ball'
          ? 'A dropped ball follows the same path in both frames'
          : 'A light beam curves identically in both frames',
        WIDTH / 2,
        38
      );

      const elevW = 140;
      const elevH = 200;
      const elevY = 70;

      // Left panel: Gravitational Field
      const leftX = 80;

      // Earth surface beneath left elevator
      ctx.fillStyle = '#1e3a1e';
      ctx.fillRect(leftX - 30, elevY + elevH, elevW + 60, 40);
      ctx.fillStyle = '#2d5a2d';
      ctx.fillRect(leftX - 30, elevY + elevH, elevW + 60, 4);

      // Stars in right panel background
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      for (let i = 0; i < 30; i++) {
        const sx = 400 + ((i * 137) % 250);
        const sy = 50 + ((i * 89) % 300);
        ctx.fillRect(sx, sy, 1, 1);
      }

      drawElevator(ctx, leftX, elevY, elevW, elevH, 'Gravitational Field', 'down', 'g', t);

      // Right panel: Accelerating Rocket
      const rightX = 460;

      // Rocket flame effect beneath right elevator
      if (true) {
        const flameX = rightX + elevW / 2;
        const flameY = elevY + elevH;
        const flicker = Math.sin(Date.now() * 0.01) * 3;

        // Outer flame
        ctx.fillStyle = 'rgba(251,146,60,0.3)';
        ctx.beginPath();
        ctx.moveTo(flameX - 25, flameY);
        ctx.lineTo(flameX, flameY + 50 + flicker);
        ctx.lineTo(flameX + 25, flameY);
        ctx.fill();

        // Inner flame
        ctx.fillStyle = 'rgba(251,191,36,0.5)';
        ctx.beginPath();
        ctx.moveTo(flameX - 12, flameY);
        ctx.lineTo(flameX, flameY + 35 + flicker);
        ctx.lineTo(flameX + 12, flameY);
        ctx.fill();
      }

      drawElevator(ctx, rightX, elevY, elevW, elevH, 'Accelerating Rocket', 'up', 'a', t);

      // Equals sign between panels
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 28px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('=', WIDTH / 2, elevY + elevH / 2);

      // Bottom note
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        'The equivalence principle: no local experiment can distinguish gravity from acceleration',
        WIDTH / 2,
        HEIGHT - 12
      );
    },
    [drawElevator, mode]
  );

  // Animation loop
  useEffect(() => {
    if (isPlaying) {
      startTimeRef.current = performance.now();
      const animate = (now: number) => {
        const elapsed = now - startTimeRef.current;
        const t = Math.min(elapsed / DURATION, 1);
        setProgress(t);
        draw(t);
        if (t < 1) {
          animRef.current = requestAnimationFrame(animate);
        } else {
          setIsPlaying(false);
        }
      };
      animRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isPlaying, draw]);

  // Draw initial state
  useEffect(() => {
    if (!isPlaying) {
      draw(progress);
    }
  }, [mode, isPlaying, draw, progress]);

  const handlePlay = () => {
    setProgress(0);
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setProgress(0);
    draw(0);
  };

  return (
    <div className="w-full bg-gray-900 rounded-lg p-4">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full rounded-md"
        style={{ maxWidth: WIDTH }}
      />

      <div className="flex flex-wrap items-center gap-3 mt-3">
        {/* Mode toggle */}
        <div className="flex rounded-md overflow-hidden border border-gray-700">
          <ToggleButton
            pressed={mode === 'ball'}
            onPressedChange={() => { setMode('ball'); handleReset(); }}
            className="font-mono"
          >
            Drop Ball
          </ToggleButton>
          <ToggleButton
            pressed={mode === 'light'}
            onPressedChange={() => { setMode('light'); handleReset(); }}
            className="font-mono"
          >
            Shine Light
          </ToggleButton>
        </div>

        <ActionButton primary onClick={handlePlay} disabled={isPlaying} className="font-mono">
          Play
        </ActionButton>
        <ActionButton onClick={handleReset} className="font-mono">
          Reset
        </ActionButton>

        {/* Progress bar */}
        <div className="flex-1 min-w-[100px]">
          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-all duration-100"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
