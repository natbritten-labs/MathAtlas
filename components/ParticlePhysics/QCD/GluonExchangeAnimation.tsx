'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GLUON_TYPES } from '@/lib/particle-physics/qcd';
import { COLOR_CHARGE_COLORS } from '@/lib/particle-physics/constants';
import { ColorCharge } from '@/lib/particle-physics/types';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 460;

const QUARK_LEFT_X = 140;
const QUARK_RIGHT_X = WIDTH - 140;
const QUARK_Y = HEIGHT / 2;
const QUARK_R = 30;
const COIL_SEGMENTS = 18;
const COIL_AMPLITUDE = 14;

/**
 * GluonExchangeAnimation -- Two quarks exchange gluons that change their colours.
 * A coiled bi-coloured gluon travels from the emitting quark to the absorbing quark.
 * When it arrives the receiving quark's colour changes according to the gluon's
 * colour / anti-colour content. Step through all 8 gluon types manually or auto-play.
 */
export function GluonExchangeAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [gluonIdx, setGluonIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  // Mutable animation state
  const stateRef = useRef({
    progress: 0,           // 0..1: gluon transit
    phase: 'emit' as 'emit' | 'travel' | 'absorb' | 'pause',
    leftColor: 'red' as ColorCharge,
    rightColor: 'blue' as ColorCharge,
    pauseTimer: 0,
  });

  // Reset animation whenever gluonIdx changes
  useEffect(() => {
    const s = stateRef.current;
    s.progress = 0;
    s.phase = 'emit';
    s.pauseTimer = 0;
  }, [gluonIdx]);

  const nextGluon = useCallback(() => {
    setGluonIdx((i) => (i + 1) % GLUON_TYPES.length);
  }, []);

  const prevGluon = useCallback(() => {
    setGluonIdx((i) => (i - 1 + GLUON_TYPES.length) % GLUON_TYPES.length);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      const dt = 0.016;
      time += dt;
      const s = stateRef.current;
      const gluon = GLUON_TYPES[gluonIdx];

      // Phase machine
      if (s.phase === 'emit') {
        s.progress += dt * 0.8;
        if (s.progress >= 1) {
          s.progress = 1;
          s.phase = 'absorb';
          // Apply colour change: receiving quark absorbs gluon's colour
          s.rightColor = gluon.color;
          s.leftColor = gluon.antiColor.replace('anti-', '') as ColorCharge;
          // Quick validate: fallback to a valid colour
          if (!COLOR_CHARGE_COLORS[s.leftColor]) s.leftColor = 'red';
          if (!COLOR_CHARGE_COLORS[s.rightColor]) s.rightColor = 'blue';
        }
      } else if (s.phase === 'absorb') {
        s.pauseTimer += dt;
        if (s.pauseTimer > 0.5) {
          s.phase = 'pause';
          s.pauseTimer = 0;
        }
      } else if (s.phase === 'pause') {
        s.pauseTimer += dt;
        if (s.pauseTimer > 1.0 && autoPlay) {
          nextGluon();
        }
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // --- Title ---
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('Gluon Exchange Animation', 16, 28);

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Gluons carry colour + anti-colour, changing quark colours on exchange', 16, 48);

      // --- Draw connecting dashed line ---
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(QUARK_LEFT_X, QUARK_Y);
      ctx.lineTo(QUARK_RIGHT_X, QUARK_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      // --- Draw coiled gluon if traveling ---
      if (s.phase === 'emit' && s.progress > 0) {
        const startX = QUARK_LEFT_X + QUARK_R + 8;
        const endX = QUARK_RIGHT_X - QUARK_R - 8;
        const gluonX = startX + (endX - startX) * s.progress;

        // Draw coil trail
        const trailLen = 80;
        const trailStart = Math.max(startX, gluonX - trailLen);
        ctx.lineWidth = 3;

        for (let seg = 0; seg < COIL_SEGMENTS; seg++) {
          const t0 = seg / COIL_SEGMENTS;
          const t1 = (seg + 1) / COIL_SEGMENTS;
          const x0 = trailStart + (gluonX - trailStart) * t0;
          const x1 = trailStart + (gluonX - trailStart) * t1;
          const y0 = QUARK_Y + Math.sin(t0 * Math.PI * 6 + time * 8) * COIL_AMPLITUDE;
          const y1 = QUARK_Y + Math.sin(t1 * Math.PI * 6 + time * 8) * COIL_AMPLITUDE;

          // Alternate colours between colour and anti-colour
          ctx.strokeStyle = seg % 2 === 0
            ? COLOR_CHARGE_COLORS[gluon.color] + 'cc'
            : COLOR_CHARGE_COLORS[gluon.antiColor] + 'cc';
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }

        // Gluon head: bi-coloured circle
        const headY = QUARK_Y + Math.sin(time * 8) * COIL_AMPLITUDE * 0.3;
        ctx.beginPath();
        ctx.arc(gluonX, headY, 8, 0, Math.PI);
        ctx.fillStyle = COLOR_CHARGE_COLORS[gluon.color];
        ctx.fill();
        ctx.beginPath();
        ctx.arc(gluonX, headY, 8, Math.PI, Math.PI * 2);
        ctx.fillStyle = COLOR_CHARGE_COLORS[gluon.antiColor];
        ctx.fill();

        // Glow
        const gGlow = ctx.createRadialGradient(gluonX, headY, 0, gluonX, headY, 25);
        gGlow.addColorStop(0, COLOR_CHARGE_COLORS[gluon.color] + '30');
        gGlow.addColorStop(1, COLOR_CHARGE_COLORS[gluon.color] + '00');
        ctx.fillStyle = gGlow;
        ctx.beginPath();
        ctx.arc(gluonX, headY, 25, 0, Math.PI * 2);
        ctx.fill();
      }

      // --- Draw quarks ---
      const drawQuark = (x: number, y: number, color: ColorCharge, label: string) => {
        const hex = COLOR_CHARGE_COLORS[color] || '#9ca3af';

        // Glow
        const glow = ctx.createRadialGradient(x, y, 0, x, y, QUARK_R * 2);
        glow.addColorStop(0, hex + '44');
        glow.addColorStop(1, hex + '00');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, QUARK_R * 2, 0, Math.PI * 2);
        ctx.fill();

        // Sphere
        const sphereGrad = ctx.createRadialGradient(x - 8, y - 8, 2, x, y, QUARK_R);
        sphereGrad.addColorStop(0, '#ffffff');
        sphereGrad.addColorStop(0.3, hex);
        sphereGrad.addColorStop(1, '#111');
        ctx.fillStyle = sphereGrad;
        ctx.beginPath();
        ctx.arc(x, y, QUARK_R, 0, Math.PI * 2);
        ctx.fill();

        // Label inside
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x, y);

        // Colour name below
        ctx.fillStyle = hex;
        ctx.font = '12px sans-serif';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(color, x, y + QUARK_R + 18);
      };

      drawQuark(QUARK_LEFT_X, QUARK_Y, s.leftColor, 'q');
      drawQuark(QUARK_RIGHT_X, QUARK_Y, s.rightColor, 'q');

      // --- Gluon type info ---
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`Gluon ${gluonIdx + 1}/${GLUON_TYPES.length}: ${gluon.label}`, WIDTH / 2, HEIGHT - 60);

      // Colour / anti-colour labels
      ctx.font = '12px sans-serif';
      ctx.fillStyle = COLOR_CHARGE_COLORS[gluon.color];
      ctx.fillText(`carries ${gluon.color}`, WIDTH / 2 - 60, HEIGHT - 40);
      ctx.fillStyle = COLOR_CHARGE_COLORS[gluon.antiColor];
      ctx.fillText(`+ ${gluon.antiColor}`, WIDTH / 2 + 60, HEIGHT - 40);

      // Phase label
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '11px sans-serif';
      const phaseLabel = s.phase === 'emit' ? 'Gluon traveling...'
        : s.phase === 'absorb' ? 'Absorbed! Colours changed.'
        : autoPlay ? 'Next gluon...' : 'Press Next';
      ctx.fillText(phaseLabel, WIDTH / 2, HEIGHT - 20);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [gluonIdx, autoPlay, nextGluon]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
      />
      <div className="p-3 flex items-center gap-3">
        <ActionButton onClick={prevGluon}>
          Prev
        </ActionButton>
        <ActionButton onClick={nextGluon}>
          Next
        </ActionButton>
        <ToggleButton pressed={autoPlay} onPressedChange={() => setAutoPlay((a) => !a)}>
          {autoPlay ? 'Auto-play ON' : 'Auto-play OFF'}
        </ToggleButton>
        <div className="flex-1" />
        <span className="text-gray-500 text-xs">
          Gluon {gluonIdx + 1} of {GLUON_TYPES.length}
        </span>
      </div>
    </div>
  );
}
