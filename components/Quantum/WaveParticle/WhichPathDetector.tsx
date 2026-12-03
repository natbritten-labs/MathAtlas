'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Hit {
  y: number;
  opacity: number;
}

/**
 * Which-path detector demo.
 * Toggle a detector on/off to see how observation destroys the interference pattern.
 * With detector OFF → interference fringes. With detector ON → classical two-bump pattern.
 */
export function WhichPathDetector() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitsRef = useRef<Hit[]>([]);
  const animRef = useRef<number>(0);

  const [detectorOn, setDetectorOn] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [hitCount, setHitCount] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 350;
  const HIST_WIDTH = 120;

  const slitSep = 0.08;
  const slitWidth = 0.02;
  const wavelength = 0.01;

  // Quantum interference pattern (detector OFF)
  const quantumProbability = useCallback(
    (yNorm: number) => {
      const alphaS = (Math.PI * slitWidth * yNorm) / wavelength;
      const singleSlit =
        Math.abs(alphaS) < 1e-10 ? 1 : Math.pow(Math.sin(alphaS) / alphaS, 2);
      const alphaD = (Math.PI * slitSep * yNorm) / wavelength;
      const doubleSlit = Math.pow(Math.cos(alphaD), 2);
      return singleSlit * doubleSlit;
    },
    []
  );

  // Classical pattern (detector ON) - just two Gaussian bumps
  const classicalProbability = useCallback(
    (yNorm: number) => {
      const sep = slitSep * 8;
      const sigma = slitWidth * 6;
      const g1 = Math.exp(-Math.pow(yNorm - sep / 2, 2) / (2 * sigma * sigma));
      const g2 = Math.exp(-Math.pow(yNorm + sep / 2, 2) / (2 * sigma * sigma));
      return (g1 + g2) / 2;
    },
    []
  );

  const sampleHit = useCallback(() => {
    const prob = detectorOn ? classicalProbability : quantumProbability;
    for (let i = 0; i < 1000; i++) {
      const y = Math.random() - 0.5;
      if (Math.random() < prob(y)) return y;
    }
    return 0;
  }, [detectorOn, quantumProbability, classicalProbability]);

  const reset = useCallback(() => {
    hitsRef.current = [];
    setHitCount(0);
    setIsRunning(false);
    cancelAnimationFrame(animRef.current);
  }, []);

  // Reset hits when detector toggles
  useEffect(() => {
    hitsRef.current = [];
    setHitCount(0);
  }, [detectorOn]);

  // Draw
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const screenX = WIDTH - HIST_WIDTH - 80;
    const barrierX = WIDTH * 0.3;
    const centerY = HEIGHT / 2;

    // Barrier
    ctx.fillStyle = '#334155';
    ctx.fillRect(barrierX - 3, 0, 6, HEIGHT);

    // Slit openings
    ctx.fillStyle = '#0a0a1a';
    const slitH = slitWidth * HEIGHT * 8;
    const sepPx = (slitSep * HEIGHT * 8) / 2;
    ctx.fillRect(barrierX - 3, centerY - sepPx - slitH / 2, 6, slitH);
    ctx.fillRect(barrierX - 3, centerY + sepPx - slitH / 2, 6, slitH);

    // Detector indicator
    if (detectorOn) {
      // Glowing detector near slits
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(barrierX + 15, centerY - sepPx, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(barrierX + 15, centerY + sepPx, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Detector cores
      ctx.fillStyle = '#f59e0b';
      for (const y of [centerY - sepPx, centerY + sepPx]) {
        ctx.beginPath();
        ctx.arc(barrierX + 15, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Detection screen
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(screenX - 1, 0, 2, HEIGHT);

    // Draw hits on screen
    for (const hit of hitsRef.current) {
      const yPx = centerY + hit.y * HEIGHT * 1.6;
      ctx.fillStyle = detectorOn
        ? `rgba(251, 191, 36, ${hit.opacity * 0.8})`
        : `rgba(34, 211, 238, ${hit.opacity * 0.8})`;
      ctx.fillRect(screenX - 0.5, yPx - 0.5, 1.5, 1.5);
    }

    // Histogram
    const bins = 80;
    const histogram = new Array(bins).fill(0);
    for (const hit of hitsRef.current) {
      const bin = Math.floor((hit.y + 0.5) * bins);
      if (bin >= 0 && bin < bins) {
        histogram[bin]++;
      }
    }
    const maxBin = Math.max(1, ...histogram);

    const histX = WIDTH - HIST_WIDTH - 10;
    const binH = HEIGHT / bins;

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(histX - 5, 0, HIST_WIDTH + 15, HEIGHT);

    for (let i = 0; i < bins; i++) {
      const barW = (histogram[i] / maxBin) * HIST_WIDTH;
      ctx.fillStyle = detectorOn
        ? `rgba(251, 191, 36, 0.7)`
        : `rgba(34, 211, 238, 0.7)`;
      ctx.fillRect(histX, i * binH, barW, binH - 1);
    }

    // Labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText('histogram', histX, HEIGHT - 5);

    // Source
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(30, centerY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText('source', 15, centerY + 20);
  }, [detectorOn]);

  // Animation
  useEffect(() => {
    if (!isRunning) {
      draw();
      return;
    }

    const animate = () => {
      // Add particles
      for (let i = 0; i < 8; i++) {
        hitsRef.current.push({
          y: sampleHit(),
          opacity: 0.6 + Math.random() * 0.4,
        });
      }
      setHitCount(hitsRef.current.length);
      draw();
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [isRunning, sampleHit, draw]);

  // Initial draw
  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isRunning}
            onPressedChange={() => setIsRunning(!isRunning)}
            tone="rose"
            size="default"
          >
            {isRunning ? 'Pause' : 'Run'}
          </ToggleButton>

          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>

          <ToggleButton
            pressed={detectorOn}
            onPressedChange={() => setDetectorOn(!detectorOn)}
            tone="amber"
            size="default"
          >
            Detector: {detectorOn ? 'ON' : 'OFF'}
          </ToggleButton>

          <span className="ml-auto text-sm font-mono text-muted-foreground">
            {hitCount.toLocaleString()} particles
          </span>
        </div>

        <p className="text-sm text-muted-foreground">
          {detectorOn ? (
            <span>
              <strong className="text-amber-500">Detector ON</strong> — We know which slit
              each particle went through. The interference pattern vanishes, replaced by a
              classical two-bump distribution.
            </span>
          ) : (
            <span>
              <strong className="text-cyan-500">Detector OFF</strong> — No which-path
              information. Each particle interferes <em>with itself</em>, building up the
              quantum interference pattern.
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
