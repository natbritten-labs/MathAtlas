'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { gamma } from '@/lib/relativity/constants';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Muon {
  x: number;
  y: number;
  speed: number;
  lifetime: number; // remaining lifetime in frames
  alive: boolean;
  decayY: number; // y-position at which it will decay
}

/**
 * Muon Decay Experiment -- Animate cosmic muons falling from atmosphere to ground.
 * Without time dilation: most decay before reaching ground.
 * With time dilation: many survive.
 * Toggle between "Classical" and "Relativistic" modes. Shows survival count.
 */
export function MuonDecayDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const muonsRef = useRef<Muon[]>([]);
  const frameRef = useRef<number>(0);
  const survivedRef = useRef<number>(0);
  const decayedRef = useRef<number>(0);
  const totalRef = useRef<number>(0);

  const [mode, setMode] = useState<'classical' | 'relativistic'>('classical');
  const [isRunning, setIsRunning] = useState(false);
  const [survived, setSurvived] = useState(0);
  const [decayed, setDecayed] = useState(0);
  const [total, setTotal] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 500;

  // Physical setup (in pixel/frame units, scaled for visual clarity)
  const ATMOSPHERE_TOP = 40;
  const ATMOSPHERE_BOTTOM = 120; // where atmosphere layer ends visually
  const GROUND_Y = HEIGHT - 60;
  const FALL_DISTANCE = GROUND_Y - ATMOSPHERE_TOP;

  // Muon parameters
  const MUON_SPEED = 0.998; // v/c for cosmic ray muons
  const GAMMA_VAL = gamma(MUON_SPEED); // ~15.8

  // In the rest frame, a muon at 0.998c has a mean lifetime of ~2.2 microseconds
  // It travels ~660m in that time, but the atmosphere is ~15km.
  // We scale this so: classical decay distance is ~1/5 of the fall distance
  // relativistic: gamma * that = ~3x the fall distance (most survive)
  const CLASSICAL_MEAN_FALL = FALL_DISTANCE * 0.22; // ~1/5 of total distance
  const RELATIVISTIC_MEAN_FALL = CLASSICAL_MEAN_FALL * GAMMA_VAL;

  const reset = useCallback(() => {
    setIsRunning(false);
    muonsRef.current = [];
    frameRef.current = 0;
    survivedRef.current = 0;
    decayedRef.current = 0;
    totalRef.current = 0;
    setSurvived(0);
    setDecayed(0);
    setTotal(0);
  }, []);

  const spawnMuon = useCallback(
    (currentMode: string) => {
      const meanFall =
        currentMode === 'relativistic'
          ? RELATIVISTIC_MEAN_FALL
          : CLASSICAL_MEAN_FALL;

      // Exponential decay distribution for lifetime
      const decayDistance = -meanFall * Math.log(Math.random());

      const muon: Muon = {
        x: 40 + Math.random() * (WIDTH - 80),
        y: ATMOSPHERE_TOP - 5,
        speed: 2.5 + Math.random() * 0.5, // pixels per frame
        lifetime: 0,
        alive: true,
        decayY: ATMOSPHERE_TOP + decayDistance,
      };

      return muon;
    },
    [CLASSICAL_MEAN_FALL, RELATIVISTIC_MEAN_FALL]
  );

  const drawStar = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    alpha: number
  ) => {
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawDecayFlash = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    age: number
  ) => {
    const alpha = Math.max(0, 1 - age / 20);
    const radius = 3 + age * 0.8;

    // Flash
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(251, 113, 133, ${alpha})`);
    gradient.addColorStop(0.6, `rgba(251, 113, 133, ${alpha * 0.3})`);
    gradient.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  // Use a stable seed for stars
  const starsRef = useRef<Array<{ x: number; y: number; size: number; alpha: number }>>([]);
  if (starsRef.current.length === 0) {
    for (let i = 0; i < 60; i++) {
      starsRef.current.push({
        x: Math.random() * WIDTH,
        y: Math.random() * (ATMOSPHERE_TOP + 20),
        size: 0.5 + Math.random() * 1.5,
        alpha: 0.3 + Math.random() * 0.7,
      });
    }
  }

  useEffect(() => {
    if (!isRunning) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Decay flash tracking
    const flashes: Array<{ x: number; y: number; age: number }> = [];

    const animate = () => {
      frameRef.current += 1;
      const frame = frameRef.current;

      // Spawn new muons periodically
      if (frame % 4 === 0) {
        const batch = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < batch; i++) {
          muonsRef.current.push(spawnMuon(mode));
          totalRef.current += 1;
        }
        setTotal(totalRef.current);
      }

      // Update muons
      for (const muon of muonsRef.current) {
        if (!muon.alive) continue;
        muon.y += muon.speed;

        // Check if muon decays
        if (muon.y >= muon.decayY && muon.y < GROUND_Y) {
          muon.alive = false;
          decayedRef.current += 1;
          setDecayed(decayedRef.current);
          flashes.push({ x: muon.x, y: muon.y, age: 0 });
        }

        // Check if muon reaches ground
        if (muon.y >= GROUND_Y && muon.alive) {
          muon.alive = false;
          survivedRef.current += 1;
          setSurvived(survivedRef.current);
        }
      }

      // Remove old muons
      muonsRef.current = muonsRef.current.filter(
        (m) => m.alive || m.y < GROUND_Y + 20
      );

      // Update flashes
      for (let i = flashes.length - 1; i >= 0; i--) {
        flashes[i].age += 1;
        if (flashes[i].age > 25) {
          flashes.splice(i, 1);
        }
      }

      // === DRAW ===
      // Dark space background
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Stars
      for (const star of starsRef.current) {
        const twinkle = star.alpha + Math.sin(frame * 0.02 + star.x) * 0.15;
        drawStar(ctx, star.x, star.y, star.size, Math.max(0.1, twinkle));
      }

      // Atmosphere layers
      // Upper atmosphere (ionosphere-ish)
      const atmoGrad = ctx.createLinearGradient(0, ATMOSPHERE_TOP, 0, ATMOSPHERE_BOTTOM + 60);
      atmoGrad.addColorStop(0, 'rgba(30, 58, 138, 0.0)');
      atmoGrad.addColorStop(0.3, 'rgba(30, 58, 138, 0.15)');
      atmoGrad.addColorStop(0.6, 'rgba(59, 130, 246, 0.1)');
      atmoGrad.addColorStop(1, 'rgba(96, 165, 250, 0.05)');
      ctx.fillStyle = atmoGrad;
      ctx.fillRect(0, ATMOSPHERE_TOP, WIDTH, ATMOSPHERE_BOTTOM - ATMOSPHERE_TOP + 60);

      // Atmosphere label
      ctx.fillStyle = 'rgba(96, 165, 250, 0.5)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Upper Atmosphere (~15 km)', 10, ATMOSPHERE_TOP + 15);

      // Mid-atmosphere hint
      const midY = (ATMOSPHERE_BOTTOM + GROUND_Y) / 2;
      ctx.fillStyle = 'rgba(96, 165, 250, 0.15)';
      ctx.font = '10px monospace';
      ctx.fillText('~10 km', 10, midY);

      // Ground
      const groundGrad = ctx.createLinearGradient(0, GROUND_Y - 10, 0, HEIGHT);
      groundGrad.addColorStop(0, '#1a3a1a');
      groundGrad.addColorStop(0.3, '#14532d');
      groundGrad.addColorStop(1, '#052e16');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);

      // Ground line
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(WIDTH, GROUND_Y);
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Ground (sea level)', 10, GROUND_Y + 18);

      // Detector
      ctx.fillStyle = '#374151';
      ctx.fillRect(WIDTH / 2 - 40, GROUND_Y + 5, 80, 25);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.strokeRect(WIDTH / 2 - 40, GROUND_Y + 5, 80, 25);
      ctx.fillStyle = '#f59e0b';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DETECTOR', WIDTH / 2, GROUND_Y + 22);

      // Draw muons
      for (const muon of muonsRef.current) {
        if (muon.alive) {
          // Alive muon: amber glow
          const glowGrad = ctx.createRadialGradient(
            muon.x, muon.y, 0,
            muon.x, muon.y, 8
          );
          glowGrad.addColorStop(0, 'rgba(245, 158, 11, 0.8)');
          glowGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.2)');
          glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(muon.x, muon.y, 8, 0, Math.PI * 2);
          ctx.fill();

          // Core
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(muon.x, muon.y, 2.5, 0, Math.PI * 2);
          ctx.fill();

          // Trail
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.15)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(muon.x, muon.y);
          ctx.lineTo(muon.x, Math.max(ATMOSPHERE_TOP, muon.y - 30));
          ctx.stroke();
        }
      }

      // Draw decay flashes
      for (const flash of flashes) {
        drawDecayFlash(ctx, flash.x, flash.y, flash.age);
      }

      // === HUD / Stats ===
      const hudX = WIDTH - 220;
      const hudY = 15;
      ctx.fillStyle = 'rgba(3, 7, 18, 0.85)';
      ctx.fillRect(hudX, hudY, 205, 110);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.strokeRect(hudX, hudY, 205, 110);

      ctx.textAlign = 'left';
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = mode === 'relativistic' ? '#f59e0b' : '#9ca3af';
      ctx.fillText(
        mode === 'relativistic' ? 'RELATIVISTIC' : 'CLASSICAL',
        hudX + 10,
        hudY + 20
      );

      ctx.font = '11px monospace';
      ctx.fillStyle = '#e5e7eb';
      ctx.fillText(`Total muons:  ${totalRef.current}`, hudX + 10, hudY + 42);

      ctx.fillStyle = '#22c55e';
      ctx.fillText(`Survived:     ${survivedRef.current}`, hudX + 10, hudY + 60);

      ctx.fillStyle = '#fb7185';
      ctx.fillText(`Decayed:      ${decayedRef.current}`, hudX + 10, hudY + 78);

      // Survival rate
      const rate = totalRef.current > 0
        ? ((survivedRef.current / totalRef.current) * 100).toFixed(1)
        : '0.0';
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`Survival:     ${rate}%`, hudX + 10, hudY + 100);

      // Mode label on canvas
      ctx.fillStyle = mode === 'relativistic' ? '#f59e0b' : '#9ca3af';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      if (mode === 'relativistic') {
        ctx.fillText(
          `Time Dilation Active (\u03B3 = ${GAMMA_VAL.toFixed(1)})`,
          WIDTH / 2,
          HEIGHT - 15
        );
      } else {
        ctx.fillText(
          'Classical: No Time Dilation',
          WIDTH / 2,
          HEIGHT - 15
        );
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [isRunning, mode, spawnMuon, GAMMA_VAL]);

  // Draw initial state
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dark space background
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Stars
    for (const star of starsRef.current) {
      drawStar(ctx, star.x, star.y, star.size, star.alpha);
    }

    // Atmosphere
    const atmoGrad = ctx.createLinearGradient(0, ATMOSPHERE_TOP, 0, ATMOSPHERE_BOTTOM + 60);
    atmoGrad.addColorStop(0, 'rgba(30, 58, 138, 0.0)');
    atmoGrad.addColorStop(0.3, 'rgba(30, 58, 138, 0.15)');
    atmoGrad.addColorStop(0.6, 'rgba(59, 130, 246, 0.1)');
    atmoGrad.addColorStop(1, 'rgba(96, 165, 250, 0.05)');
    ctx.fillStyle = atmoGrad;
    ctx.fillRect(0, ATMOSPHERE_TOP, WIDTH, ATMOSPHERE_BOTTOM - ATMOSPHERE_TOP + 60);

    ctx.fillStyle = 'rgba(96, 165, 250, 0.5)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Upper Atmosphere (~15 km)', 10, ATMOSPHERE_TOP + 15);

    // Ground
    const groundGrad = ctx.createLinearGradient(0, GROUND_Y - 10, 0, HEIGHT);
    groundGrad.addColorStop(0, '#1a3a1a');
    groundGrad.addColorStop(0.3, '#14532d');
    groundGrad.addColorStop(1, '#052e16');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(WIDTH, GROUND_Y);
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Ground (sea level)', 10, GROUND_Y + 18);

    // Instruction
    ctx.fillStyle = '#6b7280';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Select a mode and press Start to observe muon decay', WIDTH / 2, HEIGHT / 2);
  }, []);

  const survivalRate =
    total > 0 ? ((survived / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-gray-700 space-y-4">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isRunning}
            onPressedChange={() => setIsRunning(!isRunning)}
            tone="rose"
            size="default"
          >
            {isRunning ? 'Pause' : 'Start'}
          </ToggleButton>

          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>

          {/* Mode toggle */}
          <div className="flex items-center gap-2 ml-4">
            <ToggleButton
              pressed={mode === 'classical'}
              onPressedChange={() => {
                setMode('classical');
                reset();
              }}
              size="default"
            >
              Classical
            </ToggleButton>
            <ToggleButton
              pressed={mode === 'relativistic'}
              onPressedChange={() => {
                setMode('relativistic');
                reset();
              }}
              size="default"
            >
              Relativistic
            </ToggleButton>
          </div>

          {/* Stats in control bar */}
          <div className="flex items-center gap-4 ml-auto text-sm font-mono">
            <span className="text-gray-400">
              Total: {total}
            </span>
            <span className="text-green-400">
              Survived: {survived}
            </span>
            <span className="text-rose-400">
              Decayed: {decayed}
            </span>
            <span className="text-amber-400 font-bold">
              {survivalRate}%
            </span>
          </div>
        </div>

        {/* Info text */}
        <div className="text-xs text-gray-500 leading-relaxed">
          {mode === 'classical' ? (
            <p>
              <strong className="text-gray-400">Classical prediction:</strong> Muons
              have a mean lifetime of 2.2{'\u00B5'}s. At v = 0.998c they travel ~660m
              before decaying. The atmosphere is ~15 km thick, so very few muons should
              reach the ground.
            </p>
          ) : (
            <p>
              <strong className="text-amber-400">Relativistic prediction:</strong> Due
              to time dilation ({'\u03B3'} = {GAMMA_VAL.toFixed(1)}), the muon&apos;s
              internal clock runs slower. Its effective travel distance before decay
              increases by a factor of {'\u03B3'}, allowing many muons to reach sea level
              -- exactly matching experimental observation.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
