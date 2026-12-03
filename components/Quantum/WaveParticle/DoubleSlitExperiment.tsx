'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Particle {
  x: number;
  y: number;
  opacity: number;
}

/**
 * Interactive double-slit experiment simulation.
 * Particles fire one-at-a-time and gradually build up an interference pattern
 * on the detection screen — just like the real experiment.
 */
export function DoubleSlitExperiment() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number>(0);

  const [isRunning, setIsRunning] = useState(false);
  const [slitCount, setSlitCount] = useState<1 | 2>(2);
  const [slitWidth, setSlitWidth] = useState(0.02);
  const [slitSeparation, setSlitSeparation] = useState(0.08);
  const [particleCount, setParticleCount] = useState(0);
  const [speed, setSpeed] = useState(10);

  const WIDTH = 700;
  const HEIGHT = 400;
  const SCREEN_X = WIDTH - 60; // Detection screen x position
  const BARRIER_X = WIDTH * 0.4; // Barrier with slits

  // Compute interference/diffraction pattern probability at a given y
  const getHitProbability = useCallback(
    (yNorm: number) => {
      // yNorm in [-0.5, 0.5] relative to center
      const wavelength = 0.01;
      const a = slitWidth; // slit width
      const d = slitSeparation; // slit separation

      // Single-slit diffraction envelope
      const alphaS = (Math.PI * a * yNorm) / wavelength;
      const singleSlit =
        Math.abs(alphaS) < 1e-10 ? 1 : Math.pow(Math.sin(alphaS) / alphaS, 2);

      if (slitCount === 1) {
        return singleSlit;
      }

      // Double-slit interference
      const alphaD = (Math.PI * d * yNorm) / wavelength;
      const doubleSlit = Math.pow(Math.cos(alphaD), 2);

      return singleSlit * doubleSlit;
    },
    [slitCount, slitWidth, slitSeparation]
  );

  // Sample a y-position from the probability distribution using rejection sampling
  const sampleHitPosition = useCallback(() => {
    // Rejection sampling
    for (let attempt = 0; attempt < 1000; attempt++) {
      const y = Math.random() - 0.5; // [-0.5, 0.5]
      const p = getHitProbability(y);
      if (Math.random() < p) {
        return y;
      }
    }
    return 0; // fallback
  }, [getHitProbability]);

  const reset = useCallback(() => {
    particlesRef.current = [];
    setParticleCount(0);
    setIsRunning(false);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear and redraw static elements
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw barrier
    ctx.fillStyle = '#334155';
    ctx.fillRect(BARRIER_X - 3, 0, 6, HEIGHT);

    // Draw slit openings
    ctx.fillStyle = '#0a0a1a';
    const centerY = HEIGHT / 2;
    const slitH = slitWidth * HEIGHT * 8;

    if (slitCount === 2) {
      const sepPx = (slitSeparation * HEIGHT * 8) / 2;
      ctx.fillRect(BARRIER_X - 3, centerY - sepPx - slitH / 2, 6, slitH);
      ctx.fillRect(BARRIER_X - 3, centerY + sepPx - slitH / 2, 6, slitH);
    } else {
      ctx.fillRect(BARRIER_X - 3, centerY - slitH / 2, 6, slitH);
    }

    // Draw detection screen
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(SCREEN_X - 2, 0, 4, HEIGHT);

    // Source label
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText('source', 10, HEIGHT - 10);
    ctx.fillText('screen', SCREEN_X + 8, HEIGHT - 10);
  }, [slitCount, slitWidth, slitSeparation, BARRIER_X, SCREEN_X]);

  // Initialize canvas
  useEffect(() => {
    reset();
  }, [reset]);

  // Animation loop
  useEffect(() => {
    if (!isRunning) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameCount = 0;

    const animate = () => {
      frameCount++;

      // Add particles based on speed
      if (frameCount % Math.max(1, Math.floor(6 - speed / 2)) === 0) {
        const batchSize = Math.ceil(speed / 3);
        for (let i = 0; i < batchSize; i++) {
          const yNorm = sampleHitPosition();
          const yPx = HEIGHT / 2 + yNorm * HEIGHT * 1.6;

          // Small random spread to look natural
          const spread = (Math.random() - 0.5) * 2;

          particlesRef.current.push({
            x: SCREEN_X,
            y: yPx + spread,
            opacity: 0.7 + Math.random() * 0.3,
          });
        }

        setParticleCount(particlesRef.current.length);
      }

      // Redraw scene
      // Fade existing content slightly for glow accumulation effect
      ctx.fillStyle = 'rgba(10, 10, 26, 0.02)';
      ctx.fillRect(SCREEN_X + 2, 0, WIDTH - SCREEN_X - 2, HEIGHT);

      // Draw barrier
      ctx.fillStyle = '#334155';
      ctx.fillRect(BARRIER_X - 3, 0, 6, HEIGHT);

      // Draw slit openings
      ctx.fillStyle = '#0a0a1a';
      const centerY = HEIGHT / 2;
      const slitH = slitWidth * HEIGHT * 8;

      if (slitCount === 2) {
        const sepPx = (slitSeparation * HEIGHT * 8) / 2;
        ctx.fillRect(BARRIER_X - 3, centerY - sepPx - slitH / 2, 6, slitH);
        ctx.fillRect(BARRIER_X - 3, centerY + sepPx - slitH / 2, 6, slitH);
      } else {
        ctx.fillRect(BARRIER_X - 3, centerY - slitH / 2, 6, slitH);
      }

      // Draw all accumulated hits
      for (const p of particlesRef.current) {
        ctx.fillStyle = `rgba(34, 211, 238, ${p.opacity * 0.8})`;
        ctx.fillRect(p.x - 0.5, p.y - 0.5, 1.5, 1.5);
      }

      // Draw a flying particle for visual effect
      if (frameCount % 3 === 0) {
        const flyY = HEIGHT / 2 + (Math.random() - 0.5) * 40;
        const flyProgress = (frameCount % 20) / 20;
        const flyX = 30 + flyProgress * (BARRIER_X - 40);

        ctx.fillStyle = 'rgba(34, 211, 238, 0.9)';
        ctx.beginPath();
        ctx.arc(flyX, flyY, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Detection screen line
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(SCREEN_X - 1, 0, 2, HEIGHT);

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [isRunning, speed, slitCount, slitWidth, slitSeparation, sampleHitPosition, BARRIER_X, SCREEN_X]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Controls row */}
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isRunning}
            onPressedChange={() => setIsRunning(!isRunning)}
            tone="rose"
            size="default"
          >
            {isRunning ? 'Pause' : 'Fire Particles'}
          </ToggleButton>

          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>

          <div className="flex items-center gap-2 ml-auto">
            <ToggleButton
              pressed={slitCount === 1}
              onPressedChange={() => setSlitCount(1)}
              size="default"
            >
              1 Slit
            </ToggleButton>
            <ToggleButton
              pressed={slitCount === 2}
              onPressedChange={() => setSlitCount(2)}
              size="default"
            >
              2 Slits
            </ToggleButton>
          </div>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Speed: {speed}
            </label>
            <RangeInput
              min={1}
              max={20}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Slit Width
            </label>
            <RangeInput
              min={0.005}
              max={0.05}
              step={0.005}
              value={slitWidth}
              onChange={(e) => {
                setSlitWidth(Number(e.target.value));
                reset();
              }}
              className="w-full"
            />
          </div>
          {slitCount === 2 && (
            <div>
              <label className="block text-sm font-medium text-foreground/80 mb-1">
                Slit Separation
              </label>
              <RangeInput
                min={0.03}
                max={0.15}
                step={0.01}
                value={slitSeparation}
                onChange={(e) => {
                  setSlitSeparation(Number(e.target.value));
                  reset();
                }}
                className="w-full"
              />
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm font-mono text-muted-foreground">
          <span>Particles detected: {particleCount.toLocaleString()}</span>
          <span>
            {slitCount === 2
              ? 'Interference pattern (quantum!)'
              : 'Diffraction pattern (single slit)'}
          </span>
        </div>
      </div>
    </div>
  );
}
