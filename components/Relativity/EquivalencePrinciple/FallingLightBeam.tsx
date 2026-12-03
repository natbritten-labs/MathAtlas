'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Falling Light Beam visualization.
 * Shows a light beam entering an accelerating elevator from the side.
 * Toggle between inertial frame (straight beam, elevator moves up)
 * and elevator frame (beam curves downward in a parabola).
 */
export function FallingLightBeam() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);

  const [frame, setFrame] = useState<'inertial' | 'elevator'>('inertial');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 460;
  const DURATION = 3000; // ms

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
      ctx.fillText('Falling Light Beam in an Accelerating Elevator', WIDTH / 2, 24);

      const isInertial = frame === 'inertial';
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.fillText(
        isInertial
          ? 'Inertial Frame: beam is straight, elevator accelerates upward'
          : 'Elevator Frame: beam curves downward (equivalent to gravity)',
        WIDTH / 2,
        42
      );

      // ── Elevator dimensions ──
      const elevW = 220;
      const elevH = 240;
      const elevCX = WIDTH / 2; // center X

      // In inertial frame the elevator moves UP over time
      const maxRise = 100;
      const elevBaseY = 160; // starting Y of elevator top-left
      const elevYShift = isInertial ? -maxRise * t * t : 0;
      const elevX = elevCX - elevW / 2;
      const elevY = elevBaseY + elevYShift;

      // ── Draw space background (stars) ──
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      for (let i = 0; i < 40; i++) {
        const sx = (i * 173 + 50) % WIDTH;
        const sy = (i * 97 + 20) % HEIGHT;
        ctx.fillRect(sx, sy, 1, 1);
      }

      // ── Rocket flames beneath elevator ──
      if (isInertial && t < 1) {
        const flameX = elevX + elevW / 2;
        const flameY = elevY + elevH;
        const flicker = Math.sin(Date.now() * 0.015) * 4;

        ctx.fillStyle = 'rgba(251,146,60,0.3)';
        ctx.beginPath();
        ctx.moveTo(flameX - 35, flameY);
        ctx.lineTo(flameX, flameY + 60 + flicker);
        ctx.lineTo(flameX + 35, flameY);
        ctx.fill();

        ctx.fillStyle = 'rgba(251,191,36,0.5)';
        ctx.beginPath();
        ctx.moveTo(flameX - 18, flameY);
        ctx.lineTo(flameX, flameY + 40 + flicker);
        ctx.lineTo(flameX + 18, flameY);
        ctx.fill();
      }

      // Upward acceleration arrows (inertial frame)
      if (isInertial) {
        ctx.strokeStyle = 'rgba(251,191,36,0.35)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          const ax = elevX + elevW + 20;
          const ay = elevY + 30 + i * 80;
          ctx.beginPath();
          ctx.moveTo(ax, ay + 25);
          ctx.lineTo(ax, ay);
          ctx.moveTo(ax - 5, ay + 7);
          ctx.lineTo(ax, ay);
          ctx.lineTo(ax + 5, ay + 7);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(251,191,36,0.4)';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('a', elevX + elevW + 20, elevY + elevH + 15);
      }

      // Gravity arrows (elevator frame)
      if (!isInertial) {
        ctx.strokeStyle = 'rgba(251,191,36,0.35)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          const ax = elevX - 20;
          const ay = elevY + 30 + i * 80;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax, ay + 25);
          ctx.moveTo(ax - 5, ay + 18);
          ctx.lineTo(ax, ay + 25);
          ctx.lineTo(ax + 5, ay + 18);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(251,191,36,0.4)';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('g', elevX - 20, elevY + elevH + 15);
      }

      // ── Elevator box ──
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(elevX, elevY, elevW, elevH);

      // Floor
      ctx.beginPath();
      ctx.moveTo(elevX, elevY + elevH - 2);
      ctx.lineTo(elevX + elevW, elevY + elevH - 2);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Slit / opening on left wall where light enters
      const slitY = elevY + elevH * 0.35;
      const slitH = 14;
      // Draw wall with gap
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      // Redraw left wall with gap
      ctx.beginPath();
      ctx.moveTo(elevX, elevY);
      ctx.lineTo(elevX, slitY - slitH / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(elevX, slitY + slitH / 2);
      ctx.lineTo(elevX, elevY + elevH);
      ctx.stroke();

      // Slit glow
      ctx.fillStyle = 'rgba(251,191,36,0.3)';
      ctx.fillRect(elevX - 3, slitY - slitH / 2, 6, slitH);

      // ── Light beam ──
      // Beam enters from the left wall at slitY, travels to right wall
      // In inertial frame: beam is straight but elevator moves up → beam hits lower on right wall
      // In elevator frame: beam curves downward (parabolic)

      const beamStartX = elevX;
      const beamEndX = elevX + elevW;
      const beamLen = elevW;
      const beamEntryY = slitY; // entry point on left wall

      // How far beam has traveled (0..1)
      const beamProgress = Math.min(t, 1);
      const beamCurrEndX = beamStartX + beamLen * beamProgress;

      // The amount of vertical displacement at right wall
      // In inertial frame, the elevator moved up, so the beam appears to hit lower
      // In elevator frame, "gravity" pulls the beam down
      const maxDrop = 80; // pixels of drop at full travel
      const dropAmount = maxDrop;

      // Draw the beam
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fbbf24';
      ctx.beginPath();

      for (let px = beamStartX; px <= beamCurrEndX; px += 1) {
        const frac = (px - beamStartX) / beamLen;
        let py: number;

        if (isInertial) {
          // In inertial frame, beam is straight in absolute coordinates
          // But elevator has moved up, so relative to the canvas the beam stays straight
          // The beam entry point moves with the elevator
          // Beam travels at constant Y in *absolute* frame
          // We need to show: beam starts at the slit, goes straight across
          // at the Y position where slit was when beam entered (time-dependent)

          // When beam fraction = frac, the time of that part was t*frac
          // The slit Y at that moment was: slitY_at_entry = elevBaseY + elevH*0.35
          // But the elevator has moved since. The beam is straight in lab frame.
          const beamAbsY = elevBaseY + elevH * 0.35; // slit position at t=0
          // Actually, let's show the beam traveling at the slit height at the time it entered
          // But the slit moves up. So the beam enters at different Y as the elevator moves.
          // Simplification: beam enters at time 0, travels at speed c across
          // At fraction frac, time was t_beam = t * frac (approximately)
          // The slit was at elevBaseY + elevH*0.35 - maxRise*(t*frac)^2... no wait
          // Let's keep it clean: in inertial frame, beam enters at beamEntryY at time 0
          // and travels straight to the right, while the elevator rises.
          // So the beam is a horizontal line at beamAbsY.
          py = beamAbsY;
        } else {
          // In elevator frame, beam curves downward parabolically
          py = beamEntryY + dropAmount * frac * frac;
        }

        if (px === beamStartX) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Beam glow
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(251,191,36,0.15)';
      ctx.beginPath();
      for (let px = beamStartX; px <= beamCurrEndX; px += 2) {
        const frac = (px - beamStartX) / beamLen;
        let py: number;
        if (isInertial) {
          py = elevBaseY + elevH * 0.35;
        } else {
          py = beamEntryY + dropAmount * frac * frac;
        }
        if (px === beamStartX) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Photon dot at the leading edge
      if (beamProgress > 0 && beamProgress <= 1) {
        const leadFrac = beamProgress;
        let leadY: number;
        if (isInertial) {
          leadY = elevBaseY + elevH * 0.35;
        } else {
          leadY = beamEntryY + dropAmount * leadFrac * leadFrac;
        }
        ctx.fillStyle = '#fbbf24';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(beamCurrEndX, leadY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // In inertial frame, show dashed line where the beam "should be" relative to elevator
      if (isInertial && beamProgress > 0.3) {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(156,163,175,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const refY = elevBaseY + elevH * 0.35;
        // Show where beam hits the right wall relative to the (moved) elevator
        ctx.moveTo(beamStartX + beamLen * 0.3 + elevYShift * 0, refY);
        ctx.lineTo(beamCurrEndX, refY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Label
        ctx.fillStyle = 'rgba(156,163,175,0.5)';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('beam path (lab frame)', elevCX, refY - 10);
      }

      // Show where the beam hits the right wall
      if (beamProgress >= 0.95) {
        let hitY: number;
        if (isInertial) {
          hitY = elevBaseY + elevH * 0.35;
        } else {
          hitY = beamEntryY + dropAmount;
        }
        // Impact marker
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(beamEndX, hitY, 3, 0, Math.PI * 2);
        ctx.fill();

        // Show the vertical drop measurement
        const entryY = isInertial ? elevBaseY + elevH * 0.35 : beamEntryY;
        if (Math.abs(hitY - entryY) > 5 || !isInertial) {
          const dropDisplay = isInertial
            ? Math.abs(elevY + elevH * 0.35 - (elevBaseY + elevH * 0.35))
            : dropAmount;
          if (dropDisplay > 2) {
            ctx.setLineDash([2, 2]);
            ctx.strokeStyle = 'rgba(251,191,36,0.5)';
            ctx.lineWidth = 1;
            const measX = beamEndX + 15;
            const measTopY = isInertial
              ? Math.min(hitY, elevY + elevH * 0.35)
              : beamEntryY;
            const measBotY = isInertial
              ? Math.max(hitY, elevY + elevH * 0.35)
              : hitY;
            ctx.beginPath();
            ctx.moveTo(measX, measTopY);
            ctx.lineTo(measX, measBotY);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = '#fbbf24';
            ctx.font = '10px monospace';
            ctx.textAlign = 'left';
            ctx.fillText(
              '\u0394y',
              measX + 4,
              (measTopY + measBotY) / 2 + 4
            );
          }
        }
      }

      // ── Stick figure inside elevator ──
      const personX = elevX + elevW * 0.75;
      const personFootY = elevY + elevH - 8;
      const personHeadY = personFootY - 50;

      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 1.5;
      // Head
      ctx.beginPath();
      ctx.arc(personX, personHeadY, 6, 0, Math.PI * 2);
      ctx.stroke();
      // Body
      ctx.beginPath();
      ctx.moveTo(personX, personHeadY + 6);
      ctx.lineTo(personX, personFootY - 16);
      ctx.stroke();
      // Legs
      ctx.beginPath();
      ctx.moveTo(personX, personFootY - 16);
      ctx.lineTo(personX - 7, personFootY);
      ctx.moveTo(personX, personFootY - 16);
      ctx.lineTo(personX + 7, personFootY);
      ctx.stroke();
      // Arms
      ctx.beginPath();
      ctx.moveTo(personX, personHeadY + 14);
      ctx.lineTo(personX - 10, personHeadY + 26);
      ctx.moveTo(personX, personHeadY + 14);
      ctx.lineTo(personX + 10, personHeadY + 26);
      ctx.stroke();

      // ── Frame label ──
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        isInertial ? 'Inertial (Lab) Frame' : 'Elevator (Non-Inertial) Frame',
        elevCX,
        elevY - 14
      );

      // ── Info panel ──
      const infoX = 20;
      const infoY = 380;
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(infoX, infoY, WIDTH - 40, 56, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#d1d5db';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      if (isInertial) {
        ctx.fillText(
          'In the lab frame, the light travels in a straight line.',
          WIDTH / 2,
          infoY + 20
        );
        ctx.fillText(
          'But the elevator accelerates upward, so the beam hits lower on the far wall.',
          WIDTH / 2,
          infoY + 38
        );
      } else {
        ctx.fillText(
          'In the elevator frame, the beam curves downward \u2014 as if pulled by gravity.',
          WIDTH / 2,
          infoY + 20
        );
        ctx.fillText(
          'By the equivalence principle, acceleration = gravity. Light "falls" in both.',
          WIDTH / 2,
          infoY + 38
        );
      }

      // ── Bottom note ──
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Equivalence Principle: light bends in a gravitational field',
        WIDTH / 2,
        HEIGHT - 8
      );
    },
    [frame]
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

  // Draw initial / static state
  useEffect(() => {
    if (!isPlaying) {
      draw(progress);
    }
  }, [frame, isPlaying, draw, progress]);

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
        {/* Frame toggle */}
        <div className="flex rounded-md overflow-hidden border border-gray-700">
          <ToggleButton
            pressed={frame === 'inertial'}
            onPressedChange={() => {
              setFrame('inertial');
              handleReset();
            }}
            className="font-mono"
          >
            Inertial Frame
          </ToggleButton>
          <ToggleButton
            pressed={frame === 'elevator'}
            onPressedChange={() => {
              setFrame('elevator');
              handleReset();
            }}
            className="font-mono"
          >
            Elevator Frame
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
